import type { ConfirmStatus, Shipment } from '../types';

interface Props {
  shipment: Shipment;
  status: ConfirmStatus | undefined;
  onConfirm: (status: ConfirmStatus) => void;
}

export function ShipmentCard({ shipment, status, onConfirm }: Props) {
  const done = status !== undefined;
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shipment.address)}`;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900">{shipment.contactName}</h2>
        {typeof shipment.amount === 'number' && (
          <span className="rounded-md bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700">
            ${shipment.amount}
          </span>
        )}
      </div>
      <a href={mapsHref} target="_blank" rel="noreferrer" className="mt-1 block text-slate-600 underline-offset-2 hover:underline">
        {shipment.address}
      </a>
      <a href={`tel:${shipment.phone}`} className="mt-1 block text-slate-500">
        {shipment.phone}
      </a>

      {done ? (
        <p className={`mt-3 text-center text-sm font-semibold ${status === 'entregado' ? 'text-emerald-600' : 'text-red-600'}`}>
          {status === 'entregado' ? '✓ Entregado' : '✕ No entregado'}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => onConfirm('entregado')}
            disabled={done}
            className="rounded-lg bg-emerald-600 py-3 font-semibold text-white active:scale-95 disabled:opacity-50"
          >
            Entregado
          </button>
          <button
            onClick={() => onConfirm('no_entregado')}
            disabled={done}
            className="rounded-lg bg-red-600 py-3 font-semibold text-white active:scale-95 disabled:opacity-50"
          >
            No entregado
          </button>
        </div>
      )}
    </div>
  );
}
