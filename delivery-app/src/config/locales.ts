import type { LocalConfig, LocalKey } from '../types';

// Los tags deben coincidir con los tags reales en GoHighLevel.
export const LOCALES: LocalConfig[] = [
  {
    key: 'entre_rios',
    name: 'Entre Ríos',
    localTag: 'local entre rios',
    slots: [{ tag: 'dely 1', label: 'Dely 1' }],
  },
  {
    key: 'edison',
    name: 'Edison',
    localTag: 'local edison',
    slots: [
      { tag: 'dely 1', label: 'Dely 1' },
      { tag: 'dely 2', label: 'Dely 2' },
    ],
  },
];

export function getLocal(key: LocalKey): LocalConfig {
  const found = LOCALES.find((l) => l.key === key);
  if (!found) throw new Error(`Local desconocido: ${key}`);
  return found;
}
