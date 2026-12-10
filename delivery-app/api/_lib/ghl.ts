import { GHL_BASE, GHL_VERSION, FIELD_MAP, TAGS } from './config';
import type { Shipment } from '../../src/types';

interface GhlContact {
  id: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address1?: string;
  customFields?: { id: string; value: string }[];
}

function headers(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Version: GHL_VERSION,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

function cf(contact: GhlContact, id: string): string | undefined {
  return contact.customFields?.find((f) => f.id === id)?.value;
}

export function mapContactToShipment(contact: GhlContact): Shipment {
  const name = [contact.firstName, contact.lastName].filter(Boolean).join(' ').trim();
  const amountRaw = cf(contact, FIELD_MAP.amount);
  const orderId = cf(contact, FIELD_MAP.orderId);
  const address =
    (FIELD_MAP.address === 'address1' ? contact.address1 : cf(contact, FIELD_MAP.address)) ?? '';
  return {
    contactId: contact.id,
    contactName: name || 'Sin nombre',
    address,
    phone: contact.phone ?? '',
    ...(amountRaw != null && amountRaw !== '' && Number.isFinite(Number(amountRaw))
      ? { amount: Number(amountRaw) }
      : {}),
    ...(orderId ? { orderId } : {}),
  };
}

// Busca contactos que tengan TODOS los tags dados.
export async function searchShipments(
  token: string,
  locationId: string,
  tags: string[],
): Promise<Shipment[]> {
  const res = await fetch(`${GHL_BASE}/contacts/search`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({
      locationId,
      pageLimit: 100,
      filters: tags.map((value) => ({ field: 'tags', operator: 'contains', value })),
    }),
  });
  if (!res.ok) {
    throw new Error(`GHL search ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { contacts?: GhlContact[] };
  return (data.contacts ?? []).map(mapContactToShipment);
}

// Agrega y quita tags de un contacto según la confirmación.
export async function applyConfirmationTags(
  token: string,
  contactId: string,
  status: 'entregado' | 'no_entregado',
): Promise<void> {
  const addTag = status === 'entregado' ? TAGS.entregado : TAGS.noEntregado;
  const id = encodeURIComponent(contactId);

  const add = await fetch(`${GHL_BASE}/contacts/${id}/tags`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ tags: [addTag] }),
  });
  if (!add.ok) throw new Error(`GHL add tag ${add.status}: ${await add.text()}`);

  const remove = await fetch(`${GHL_BASE}/contacts/${id}/tags`, {
    method: 'DELETE',
    headers: headers(token),
    body: JSON.stringify({ tags: [TAGS.enCamino] }),
  });
  if (!remove.ok) throw new Error(`GHL remove tag ${remove.status}: ${await remove.text()}`);
}
