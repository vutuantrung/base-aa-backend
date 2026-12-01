import { isIP } from 'node:net';
import type { CdcConnectionConfig, VmInfo } from '../modules/cdc/contracts.js';

export type Environment = Readonly<Record<string, string | undefined>>;

type ConfiguredPeerApiKeys = Partial<Record<'bca' | 'eserver' | 'spa' | 'aa', string>>;
type ConfiguredProductionPeer = 'bca' | 'eserver' | 'spa' | 'aa';

const productionPeerIds = ['bca', 'eserver', 'spa', 'aa'] as const;

const peerApiKeyEnvironment = [
  ['PEER_API_KEY_BCA', 'bca'],
  ['PEER_API_KEY_ESERVER', 'eserver'],
  ['PEER_API_KEY_SPA', 'spa'],
  ['PEER_API_KEY_AA', 'aa']
] as const;

export type ResolvedConfiguration = {
  port: number;
  host: string | undefined;
  application: {
    corsOrigin: string;
    apiKey: string | undefined;
    peerApiKeys?: ConfiguredPeerApiKeys;
    enableProductionPeers?: boolean;
    productionPeers?: readonly ConfiguredProductionPeer[];
    enableTestPeers: boolean;
    cdc: Omit<CdcConnectionConfig, 'apiKey'> | undefined;
    shutdownTimeoutMs: number;
  };
  enableTestPeers: boolean;
};

export function resolveConfiguration(environment: Environment): ResolvedConfiguration {
  const port = Number(environment.PORT ?? 3000);
  if (!Number.isSafeInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
  const host = resolveHost(environment.HOST);
  const peerApiKeys = resolvePeerApiKeys(environment);
  validatePeerApiKeys(environment.API_KEY, peerApiKeys);
  const enableProductionPeers = environment.ENABLE_PRODUCTION_PEERS === '1';
  const productionPeers = resolveProductionPeers(environment.PRODUCTION_PEERS);
  validateProductionPeerConfiguration(enableProductionPeers, productionPeers, peerApiKeys);

  const enableTestPeers = environment.ENABLE_TEST_PEERS === '1';
  const shutdownTimeoutMs = Number(environment.SHUTDOWN_TIMEOUT_MS ?? 15_000);
  if (!Number.isSafeInteger(shutdownTimeoutMs) || shutdownTimeoutMs < 1 || shutdownTimeoutMs > 120_000)
    throw new Error('Invalid SHUTDOWN_TIMEOUT_MS (expected an integer from 1 to 120000)');
  const vmInfo: VmInfo = {
    udid: environment.VM_UDID ?? 'as-demo-vm',
    sdk: environment.VM_SDK ?? '',
    model: environment.VM_MODEL ?? '',
    abi: environment.VM_ABI ?? '',
    forSearch: environment.VM_FOR_SEARCH === 'true',
    platforms: (environment.VM_PLATFORMS ?? '').split(',').map(value => value.trim()).filter(Boolean)
  };
  const cdcEnabled = enableTestPeers || (enableProductionPeers && environment.CDC_URL !== undefined);
  if (enableProductionPeers && !enableTestPeers && environment.CDC_URL !== undefined)
    validateProductionCdcUrl(environment.CDC_URL);
  return {
    port,
    host,
    enableTestPeers,
    application: {
      corsOrigin: environment.SOCKET_CORS_ORIGIN ?? 'http://localhost:5173',
      apiKey: environment.API_KEY,
      peerApiKeys,
      enableProductionPeers,
      productionPeers,
      enableTestPeers,
      cdc: cdcEnabled ? {
        url: environment.CDC_URL ?? 'http://127.0.0.1:3001',
        path: environment.CDC_SOCKET_PATH ?? '/ws',
        vmInfo
      } : undefined,
      shutdownTimeoutMs
    }
  };
}

function resolveProductionPeers(value: string | undefined): ConfiguredProductionPeer[] | undefined {
  if (value === undefined) return undefined;
  if (value.trim().length === 0) throw new Error('Invalid PRODUCTION_PEERS: must include at least one peer');
  const peers = value.split(',').map(peer => peer.trim());
  const configuredPeers: ConfiguredProductionPeer[] = [];
  for (const peer of peers) {
    if (!isConfiguredProductionPeer(peer))
      throw new Error('Invalid PRODUCTION_PEERS: expected bca, eserver, spa or aa');
    if (configuredPeers.includes(peer))
      throw new Error('Invalid PRODUCTION_PEERS: duplicate peer identity');
    configuredPeers.push(peer);
  }
  return configuredPeers;
}

function isConfiguredProductionPeer(value: string): value is ConfiguredProductionPeer {
  return productionPeerIds.some(peerId => peerId === value);
}

export function validateProductionPeerConfiguration(enableProductionPeers: boolean | undefined,
  productionPeers: readonly ConfiguredProductionPeer[] | undefined, peerApiKeys: ConfiguredPeerApiKeys | undefined): void {
  if (enableProductionPeers && !productionPeers?.length)
    throw new Error('ENABLE_PRODUCTION_PEERS requires a non-empty PRODUCTION_PEERS allowlist');
  if (productionPeers?.length === 0)
    throw new Error('Invalid PRODUCTION_PEERS: must include at least one peer');
  if (!productionPeers) return;
  const seen = new Set<ConfiguredProductionPeer>();
  for (const peerId of productionPeers) {
    if (!productionPeerIds.includes(peerId))
      throw new Error('Invalid PRODUCTION_PEERS: expected bca, eserver, spa or aa');
    if (seen.has(peerId)) throw new Error('Invalid PRODUCTION_PEERS: duplicate peer identity');
    seen.add(peerId);
    if (peerApiKeys?.[peerId] === undefined)
      throw new Error(`PRODUCTION_PEERS includes ${peerId}; PEER_API_KEY_${peerId.toUpperCase()} is required`);
  }
}

function validateProductionCdcUrl(value: string): void {
  let url: URL;
  try { url = new URL(value); }
  catch { throw new Error('Invalid CDC_URL'); }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error('Invalid CDC_URL');
}

function resolvePeerApiKeys(environment: Environment): ConfiguredPeerApiKeys | undefined {
  const peerApiKeys: ConfiguredPeerApiKeys = {};
  for (const [environmentName, peerId] of peerApiKeyEnvironment) {
    const credential = environment[environmentName];
    if (credential !== undefined) peerApiKeys[peerId] = credential;
  }
  return Object.keys(peerApiKeys).length > 0 ? peerApiKeys : undefined;
}

export function validatePeerApiKeys(apiKey: string | undefined, peerApiKeys: ConfiguredPeerApiKeys | undefined): void {
  const configured = [
    ['BCA', peerApiKeys?.bca],
    ['ESERVER', peerApiKeys?.eserver],
    ['SPA', peerApiKeys?.spa],
    ['AA', peerApiKeys?.aa]
  ] as const;
  const seenCredentials = new Map<string, string>();
  for (const [peerName, credential] of configured) {
    if (credential === undefined) continue;
    const environmentName = `PEER_API_KEY_${peerName}`;
    if (credential.trim().length === 0) throw new Error(`Invalid ${environmentName}: must not be empty`);
    if (apiKey !== undefined && credential === apiKey)
      throw new Error(`Invalid ${environmentName}: must differ from API_KEY`);
    const previousPeer = seenCredentials.get(credential);
    if (previousPeer)
      throw new Error(`Invalid peer credential configuration: ${previousPeer} and ${peerName.toLowerCase()} credentials must differ`);
    seenCredentials.set(credential, peerName.toLowerCase());
  }
}

function resolveHost(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const host = value.trim();
  if (!host || host !== value || !isIpAddress(host)) throw new Error('Invalid HOST');
  return host;
}

function isIpAddress(value: string): boolean {
  // Avoid DNS lookups during configuration resolution. Node accepts IPv4 and
  // IPv6 literals (including IPv6 zone identifiers on supported platforms).
  const withoutZone = value.includes('%') ? value.slice(0, value.indexOf('%')) : value;
  return isIP(withoutZone) !== 0;
}
