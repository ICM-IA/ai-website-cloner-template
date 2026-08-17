// Config del servidor. Lee env; valores por defecto para desarrollo.
export const GHL_BASE = 'https://services.leadconnectorhq.com';
export const GHL_VERSION = '2021-07-28';

export const TAGS = {
  enCamino: process.env.TAG_EN_CAMINO ?? 'en camino',
  entregado: process.env.TAG_ENTREGADO ?? 'entregado',
  noEntregado: process.env.TAG_NO_ENTREGADO ?? 'no entregado',
};

// Nombres de custom fields en GHL para mapear el envío.
export const FIELD_MAP = {
  address: process.env.GHL_FIELD_ADDRESS ?? 'address1',
  amount: process.env.GHL_FIELD_AMOUNT ?? 'monto',
  orderId: process.env.GHL_FIELD_ORDER ?? 'order_id',
};

// Códigos de acceso por local (login).
export const ACCESS_CODES: Record<string, string> = {
  entre_rios: process.env.CODE_ENTRE_RIOS ?? '',
  edison: process.env.CODE_EDISON ?? '',
};

export const APP_TIMEZONE = process.env.APP_TIMEZONE ?? 'America/Argentina/Buenos_Aires';

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Falta env ${name}`);
  return v;
}
