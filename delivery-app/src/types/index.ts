export type LocalKey = 'entre_rios' | 'edison';

export interface LocalConfig {
  key: LocalKey;
  name: string;
  localTag: string;
  slots: { tag: string; label: string }[];
}

export interface Session {
  local: LocalKey;
  localName: string;
  localTag: string;
  deliveryTag: string;
  slotLabel: string;
  deviceId: string;
  date: string; // YYYY-MM-DD
}

export interface Shipment {
  contactId: string;
  contactName: string;
  address: string;
  phone: string;
  amount?: number;
  orderId?: string;
}

export type ConfirmStatus = 'entregado' | 'no_entregado';

export interface Confirmation {
  contactId: string;
  orderId?: string;
  deliveryId: string;
  status: ConfirmStatus;
  timestamp: string; // ISO 8601
}

export interface OutboxItem extends Confirmation {
  localId: string;
  syncState: 'pending' | 'synced' | 'error';
  attempts: number;
}
