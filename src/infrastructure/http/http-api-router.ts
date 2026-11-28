import { Router } from 'express';
import { z } from 'zod';
import type { MessageEnvelope, NewMessage } from '../../shared/contracts/message.js';
import type { ApplicationAdmission } from '../../shared/contracts/application-admission.js';
import { runAdmittedHttpOperation } from './http-middleware.js';

export interface HttpMessageSender {
  execute(message: NewMessage): Promise<MessageEnvelope>;
}

export interface HttpApiCapabilities {
  sender: HttpMessageSender;
  admission?: ApplicationAdmission;
}

const messageBody = z.object({ channel: z.enum(['session', 'worker']), event: z.string().min(1).max(100), payload: z.unknown(), correlationId: z.string().max(200).optional() });

/** Registers the existing API routes and keeps validation at the HTTP boundary. */
export function createHttpApiRouter(deps: HttpApiCapabilities): Router {
  const router = Router();
  router.post('/messages', async (req, res, next) => {
    const parsed = messageBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
    await runAdmittedHttpOperation(deps.admission, res, next, async () => res.status(202).json(await deps.sender.execute(parsed.data)));
  });
  return router;
}
