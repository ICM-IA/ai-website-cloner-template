import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { Confirmation, ConfirmStatus, LocalKey, Session, Shipment } from '../types';
import { claimSession, fetchShipments, sendConfirmation, releaseSession } from '../lib/api';
import {
  getDeviceId, saveSession, loadSession, clearSession,
  cacheShipments, loadCachedShipments, saveConfirmed, loadConfirmed,
} from '../lib/storage';
import { enqueue, listOutbox, markSynced, markError, pendingCount } from '../lib/outbox';
import { getLocal } from '../config/locales';

interface AppState {
  session: Session | null;
  shipments: Shipment[];
  confirmed: Record<string, ConfirmStatus>; // contactId -> status
  pending: number;
  offline: boolean;
  error: string | null;
  loading: boolean;
  login: (local: LocalKey, accessCode: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  confirm: (s: Shipment, status: ConfirmStatus) => Promise<void>;
  syncOutbox: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [shipments, setShipments] = useState<Shipment[]>(() => loadCachedShipments());
  const [confirmed, setConfirmed] = useState<Record<string, ConfirmStatus>>(() => loadConfirmed());
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshPending = useCallback(async () => setPending(await pendingCount()), []);

  const syncOutbox = useCallback(async () => {
    const items = await listOutbox();
    for (const item of items) {
      if (item.syncState === 'synced') continue;
      try {
        await sendConfirmation(item);
        await markSynced(item.localId);
      } catch {
        await markError(item.localId);
      }
    }
    await refreshPending();
  }, [refreshPending]);

  const refresh = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchShipments(session.deliveryTag, session.localTag);
      setShipments(list);
      cacheShipments(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }, [session]);

  const login = useCallback(async (local: LocalKey, accessCode: string) => {
    setLoading(true);
    setError(null);
    try {
      const deviceId = getDeviceId();
      const r = await claimSession(local, accessCode, deviceId);
      const s: Session = {
        local,
        localName: r.localName,
        localTag: r.localTag,
        deliveryTag: r.deliveryTag,
        slotLabel: r.slotLabel,
        deviceId,
        date: r.date,
      };
      saveSession(s);
      setSession(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de login');
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (session) {
      const local = getLocal(session.local);
      try {
        await releaseSession(local.key, '', session.deviceId);
      } catch {
        /* liberar es best-effort */
      }
    }
    clearSession();
    setSession(null);
    setShipments([]);
    setConfirmed({});
  }, [session]);

  const confirm = useCallback(
    async (s: Shipment, status: ConfirmStatus) => {
      if (!session) return;
      const conf: Confirmation = {
        contactId: s.contactId,
        orderId: s.orderId,
        deliveryId: session.deliveryTag,
        status,
        timestamp: new Date().toISOString(),
      };
      setConfirmed((c) => ({ ...c, [s.contactId]: status })); // optimista
      const item = await enqueue(conf);
      await refreshPending();
      try {
        await sendConfirmation(conf);
        await markSynced(item.localId); // evita reenvíos al reconectar
        await refreshPending();
      } catch {
        /* queda en cola; se reintenta al reconectar */
      }
    },
    [session, refreshPending],
  );

  // Persistir confirmaciones para que sobrevivan a un reload offline.
  useEffect(() => {
    saveConfirmed(confirmed);
  }, [confirmed]);

  // Cargar envíos al iniciar sesión.
  useEffect(() => {
    if (session) void refresh();
  }, [session, refresh]);

  // Sincronizar al reconectar.
  useEffect(() => {
    const onOnline = () => {
      setOffline(false);
      void syncOutbox();
      void refresh();
    };
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    void refreshPending();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncOutbox, refresh, refreshPending]);

  return (
    <Ctx.Provider
      value={{ session, shipments, confirmed, pending, offline, error, loading, login, logout, refresh, confirm, syncOutbox }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp fuera de AppProvider');
  return ctx;
}
