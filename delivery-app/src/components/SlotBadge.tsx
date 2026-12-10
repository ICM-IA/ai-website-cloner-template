export function SlotBadge({ slotLabel, localName }: { slotLabel: string; localName: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-sm font-medium text-white">
      {slotLabel} · {localName}
    </span>
  );
}
