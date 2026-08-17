import type { VercelRequest, VercelResponse } from '@vercel/node';
import { searchShipments } from './_lib/ghl';
import { TAGS, requireEnv } from './_lib/config';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido' });

  const deliveryTag = String(req.query.deliveryTag ?? '');
  const localTag = String(req.query.localTag ?? '');
  if (!deliveryTag || !localTag) {
    return res.status(400).json({ error: 'Faltan deliveryTag/localTag' });
  }

  try {
    const token = requireEnv('GHL_TOKEN');
    const locationId = requireEnv('GHL_LOCATION_ID');
    const shipments = await searchShipments(token, locationId, [
      TAGS.enCamino,
      deliveryTag,
      localTag,
    ]);
    return res.status(200).json({ shipments });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error';
    return res.status(500).json({ error: msg });
  }
}
