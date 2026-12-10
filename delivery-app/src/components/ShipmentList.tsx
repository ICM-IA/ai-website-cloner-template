import { useApp } from '../context/AppContext';
import { ShipmentCard } from './ShipmentCard';
import { SlotBadge } from './SlotBadge';

export function ShipmentList() {
  const { session, shipments, confirmed, loading, error, refresh, logout, confirm } = useApp();
  if (!session) return null;

  return (
    <div className="mx-auto max-w-md p-4">
      <header className="mb-4 flex items-center justify-between">
        <SlotBadge slotLabel={session.slotLabel} localName={session.localName} />
        <button onClick={() => void logout()} className="text-sm text-slate-500 underline">
          Salir
        </button>
      </header>

      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Mis envíos</h1>
        <button onClick={() => void refresh()} className="text-sm text-blue-600">
          Actualizar
        </button>
      </div>

      {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Cargando…</p>}
      {!loading && shipments.length === 0 && (
        <p className="text-slate-500">No hay envíos en camino.</p>
      )}

      <div className="space-y-3">
        {shipments.map((s) => (
          <ShipmentCard
            key={s.contactId}
            shipment={s}
            status={confirmed[s.contactId]}
            onConfirm={(status) => void confirm(s, status)}
          />
        ))}
      </div>
    </div>
  );
}
