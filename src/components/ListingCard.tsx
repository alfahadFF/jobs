import { MapPin, Phone, Tag, Clock, Star, Images } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import type { ListingWithOwner } from '@/lib/supabase';

interface ListingCardProps {
  listing: ListingWithOwner;
  onClick: () => void;
  onOpenProfile?: (userId: string) => void;
}

export default function ListingCard({ listing, onClick, onOpenProfile }: ListingCardProps) {
  const icon = listing.categories?.icon ?? 'Briefcase';
  const IconComp =
    (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[icon] ||
    LucideIcons.Briefcase;

  const date = new Date(listing.created_at);
  const formatted = Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('ar', { day: 'numeric', month: 'long' });

  return (
    <article
      onClick={onClick}
      className="flex cursor-pointer flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:shadow-md"
    >
      {listing.images.length > 0 && (
        <div className="relative -m-5 mb-0 h-40 overflow-hidden rounded-t-2xl">
          <img
            src={listing.images[0]}
            alt={listing.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          {listing.images.length > 1 && (
            <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
              <Images className="h-3 w-3" />
              {listing.images.length}
            </span>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <IconComp className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-bold leading-snug text-stone-900">{listing.title}</h3>
            <p className="text-sm font-medium text-emerald-700">{listing.categories?.name ?? 'خدمة عامة'}</p>
          </div>
        </div>
        {listing.price_note && (
          <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
            {listing.price_note}
          </span>
        )}
      </div>

      <p className="line-clamp-2 text-sm leading-relaxed text-stone-600">{listing.description}</p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
        <span
          className="flex cursor-pointer items-center gap-1 transition hover:text-emerald-800"
          onClick={(e) => {
            e.stopPropagation();
            onOpenProfile?.(listing.user_id);
          }}
          title="عرض الملف الشخصي"
        >
          <Tag className="h-3.5 w-3.5" />
          {listing.name}
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" />
          {listing.city}
        </span>
        {formatted && (
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {formatted}
          </span>
        )}
      </div>

      <div className="mt-auto flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-700 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50"
        >
          <Star className="h-4 w-4" />
          التفاصيل والتقييم
        </button>
        <a
          href={`tel:${listing.phone}`}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
          dir="ltr"
        >
          <Phone className="h-4 w-4" />
          {listing.phone}
        </a>
      </div>
    </article>
  );
}
