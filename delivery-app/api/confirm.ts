import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyConfirmationTags } from './_lib/ghl';
import { requireEnv } from './_lib/config';
import type { Confirmation } from '../src/types';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  const body = req.body as Partial<Confirmation>;
  if (!body?.contactId || !body?.status) {
    return res.status(400).json({ error: 'Faltan contactId/status' });
  }
  if (body.status !== 'entregado' && body.status !== 'no_entregado') {
    return res.status(400).json({ error: 'status inválido' });
  }

  try {
    const token = requireEnv('GHL_TOKEN');
    await applyConfirmationTags(token, body.contactId, body.status);
    return res.status(200).json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error';
    return res.status(500).json({ error: msg });
  }
}
