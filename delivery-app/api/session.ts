import type { VercelRequest, VercelResponse } from '@vercel/node';
import { assignSlot, releaseSlot } from './_lib/slots';
import { ACCESS_CODES, APP_TIMEZONE } from './_lib/config';
import { localDate } from './_lib/date';
import { LOCALES } from '../src/config/locales';
import type { LocalKey } from '../src/types';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const body = (req.body ?? {}) as { local?: LocalKey; accessCode?: string; deviceId?: string };
  const local = LOCALES.find((l) => l.key === body.local);
  if (!local || !body.deviceId) {
    return res.status(400).json({ error: 'Parámetros inválidos' });
  }

  const date = localDate(new Date(), APP_TIMEZONE);

  try {
    // DELETE (liberar slot) solo necesita local + deviceId.
    if (req.method === 'DELETE') {
      await releaseSlot(local, body.deviceId, date);
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'POST') {
      // El código de acceso solo se exige para reclamar slot.
      const expected = ACCESS_CODES[local.key];
      if (!expected || body.accessCode !== expected) {
        return res.status(401).json({ error: 'Código de acceso inválido' });
      }
      const slot = await assignSlot(local, body.deviceId, date);
      return res.status(200).json({
        deliveryTag: slot.deliveryTag,
        slotLabel: slot.slotLabel,
        localTag: local.localTag,
        localName: local.name,
        date,
      });
    }
    return res.status(405).json({ error: 'Método no permitido' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error';
    if (/sin slots/i.test(msg)) return res.status(409).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}
