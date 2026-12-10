import { get, set, del, createStore } from 'idb-keyval';

const store = createStore('delivery-confirm', 'kv');

export const dbGet = <T>(key: string) => get<T>(key, store);
export const dbSet = (key: string, val: unknown) => set(key, val, store);
export const dbDel = (key: string) => del(key, store);
