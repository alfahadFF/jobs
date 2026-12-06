import * as LucideIcons from 'lucide-react';

interface CategoryCardProps {
  name: string;
  icon: string;
  count?: number;
  active?: boolean;
  onClick: () => void;
}

export default function CategoryCard({ name, icon, count, active, onClick }: CategoryCardProps) {
  const IconComp =
    (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[icon] ||
    LucideIcons.Briefcase;

  return (
    <button
      onClick={onClick}
      className={`group flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition active:scale-95 ${
        active
          ? 'border-emerald-700 bg-emerald-50 shadow-sm'
          : 'border-stone-200 bg-white hover:border-emerald-300 hover:shadow-md'
      }`}
    >
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${
          active
            ? 'bg-emerald-700 text-white'
            : 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100'
        }`}
      >
        <IconComp className="h-6 w-6" />
      </span>
      <span className="text-sm font-bold leading-snug text-stone-800">{name}</span>
      {typeof count === 'number' && (
        <span className="text-xs text-stone-500">{count} إعلان</span>
      )}
    </button>
  );
}
