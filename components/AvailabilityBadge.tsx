export default function AvailabilityBadge({
  beds,
  unit = 'beds',
}: {
  beds: number;
  unit?: 'beds' | 'spaces';
}) {
  if (beds > 0) {
    const word = unit === 'spaces' ? 'space' : 'bed';
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-800">
        <span className="h-1.5 w-1.5 rounded-full bg-green-700" />
        {beds} {word}{beds === 1 ? '' : 's'} available
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800">
      <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
      Full
    </span>
  );
}
