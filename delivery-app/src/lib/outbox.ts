import { nanoid } from 'nanoid';
import { dbGet, dbSet } from './db';
import type { Confirmation, OutboxItem } from '../types';

const KEY = 'outbox';

async function readAll(): Promise<OutboxItem[]> {
  return (await dbGet<OutboxItem[]>(KEY)) ?? [];
}

async function writeAll(items: OutboxItem[]): Promise<void> {
  await dbSet(KEY, items);
}

export async function enqueue(conf: Confirmation): Promise<OutboxItem> {
  const item: OutboxItem = {
    ...conf,
    localId: nanoid(),
    syncState: 'pending',
    attempts: 0,
  };
  const items = await readAll();
  items.push(item);
  await writeAll(items);
  return item;
}

export async function listOutbox(): Promise<OutboxItem[]> {
  return readAll();
}

async function update(localId: string, patch: Partial<OutboxItem>): Promise<void> {
  const items = await readAll();
  const next = items.map((i) => (i.localId === localId ? { ...i, ...patch } : i));
  await writeAll(next);
}

export async function markSynced(localId: string): Promise<void> {
  await update(localId, { syncState: 'synced' });
}

export async function markError(localId: string): Promise<void> {
  const items = await readAll();
  const item = items.find((i) => i.localId === localId);
  await update(localId, {
    syncState: 'error',
    attempts: (item?.attempts ?? 0) + 1,
  });
}

export async function pendingCount(): Promise<number> {
  const items = await readAll();
  return items.filter((i) => i.syncState !== 'synced').length;
}
