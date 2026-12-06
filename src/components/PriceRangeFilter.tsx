import { ChevronDown } from 'lucide-react';

interface PriceRangeFilterProps {
  min: string;
  max: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  labels?: { min: string; max: string; button: string };
}

export default function PriceRangeFilter({
  min,
  max,
  onMinChange,
  onMaxChange,
  labels = { min: 'أقل سعر', max: 'أعلى سعر', button: 'السعر' },
}: PriceRangeFilterProps) {
  const inputClass =
    'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none';

  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-sm font-bold text-stone-600">{labels.button}</span>
      <input
        value={min}
        onChange={(e) => onMinChange(e.target.value.replace(/[^0-9]/g, ''))}
        placeholder={labels.min}
        inputMode="numeric"
        className={`${inputClass} w-24 sm:w-28`}
      />
      <span className="text-stone-400">—</span>
      <input
        value={max}
        onChange={(e) => onMaxChange(e.target.value.replace(/[^0-9]/g, ''))}
        placeholder={labels.max}
        inputMode="numeric"
        className={`${inputClass} w-24 sm:w-28`}
      />
    </div>
  );
}

export function priceRangeMatches(
  itemMin: number | null,
  itemMax: number | null,
  filterMin: number,
  filterMax: number
): boolean {
  const lo = itemMin ?? itemMax ?? null;
  const hi = itemMax ?? itemMin ?? null;

  // No structured price on the item: treat as unknown, keep it visible
  if (lo === null && hi === null) return true;

  const itemLo = lo ?? hi ?? 0;
  const itemHi = hi ?? lo ?? 0;

  // Overlap check: [itemLo, itemHi] intersects [filterMin, filterMax]
  return itemHi >= filterMin && itemLo <= filterMax;
}

export function formatPrice(n: number): string {
  return n.toLocaleString('ar-SY');
}

export { ChevronDown };
