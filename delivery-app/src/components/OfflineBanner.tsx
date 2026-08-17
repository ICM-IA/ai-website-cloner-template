export function OfflineBanner({ pending }: { pending: number }) {
  return (
    <div className="bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white">
      Sin conexión{pending > 0 ? ` · ${pending} por sincronizar` : ''}
    </div>
  );
}
