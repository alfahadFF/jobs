import { useEffect, useMemo, useState } from 'react';
import { Search, Wrench, MapPin, ChevronDown, Loader2, Inbox, FilterX } from 'lucide-react';
import { supabase, SYRIAN_CITIES, type Category, type ListingWithOwner } from '@/lib/supabase';
import CategoryCard from '@/components/CategoryCard';
import ListingCard from '@/components/ListingCard';
import PriceRangeFilter, { priceRangeMatches } from '@/components/PriceRangeFilter';

interface HomePageProps {
  onAddClick: () => void;
  onOpenListing: (id: string) => void;
  onOpenProfile: (userId: string) => void;
}

export default function HomePage({ onAddClick, onOpenListing, onOpenProfile }: HomePageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<ListingWithOwner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [city, setCity] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      const [categoriesRes, listingsRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase
          .from('listings')
          .select('*, categories(id, name, icon)')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      if (cancelled) return;

      if (categoriesRes.error || listingsRes.error) {
        setError('تعذر تحميل البيانات، حاول تحديث الصفحة.');
        setCategories([]);
        setListings([]);
      } else {
        setCategories(categoriesRes.data ?? []);
        setListings((listingsRes.data ?? []) as ListingWithOwner[]);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim();
    const fMin = Number(priceMin);
    const fMax = Number(priceMax);
    return listings.filter((l) => {
      if (activeCategory && l.category_id !== activeCategory) return false;
      if (city && l.city !== city) return false;
      if (fMin > 0 && fMax > 0 && !priceRangeMatches(l.price_min, l.price_max, fMin, fMax)) return false;
      if (!q) return true;
      const haystack = `${l.title} ${l.description} ${l.name} ${l.categories?.name ?? ''}`;
      return haystack.includes(q);
    });
  }, [listings, query, activeCategory, city, priceMin, priceMax]);

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    listings.forEach((l) => {
      if (l.category_id) map.set(l.category_id, (map.get(l.category_id) ?? 0) + 1);
    });
    return map;
  }, [listings]);

  const resetFilters = () => {
    setActiveCategory(null);
    setCity('');
    setQuery('');
    setPriceMin('');
    setPriceMax('');
  };

  return (
    <main>
      {/* Hero + search */}
      <section className="bg-gradient-to-b from-emerald-900 to-emerald-800 px-4 py-12 text-center text-white sm:py-16">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
          <Wrench className="h-7 w-7" />
        </span>
        <h1 className="mx-auto max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
          كل الخدمات والمهن والوظائف في سوريا
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-emerald-100 sm:text-base">
          سباكة، كهرباء، نظافة، نقل أثاث وأكثر — ابحث عن الحرفي المناسب أو أعلن عن خدمتك مجاناً.
        </p>

        <div className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن خدمة… سباكة، نظافة، نقل"
              className="w-full rounded-xl border border-transparent bg-white py-3 pl-4 pr-10 text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <button
            onClick={onAddClick}
            className="rounded-xl bg-amber-500 px-6 py-3 font-bold text-stone-900 transition hover:bg-amber-400 active:scale-95"
          >
            أعلن عن خدمتك
          </button>
        </div>
      </section>

      {/* Categories */}
      <section id="browse" className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-5 text-xl font-extrabold text-stone-900">تصفح حسب التخصص</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categories.map((c) => (
            <CategoryCard
              key={c.id}
              name={c.name}
              icon={c.icon}
              count={countByCategory.get(c.id)}
              active={activeCategory === c.id}
              onClick={() => setActiveCategory(activeCategory === c.id ? null : c.id)}
            />
          ))}
        </div>
      </section>

      {/* Listings */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-stone-900">
            {activeCategory
              ? categories.find((c) => c.id === activeCategory)?.name
              : 'أحدث الإعلانات'}
            <span className="mr-2 text-sm font-medium text-stone-500">({filtered.length})</span>
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <PriceRangeFilter
              min={priceMin}
              max={priceMax}
              onMinChange={setPriceMin}
              onMaxChange={setPriceMax}
              labels={{ min: 'من', max: 'إلى', button: 'السعر' }}
            />
            <div className="relative">
            <MapPin className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="appearance-none rounded-xl border border-stone-300 bg-white py-2.5 pl-8 pr-9 text-sm font-medium text-stone-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="">كل المحافظات</option>
              {SYRIAN_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-stone-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            جارٍ التحميل…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center font-medium text-red-700">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <Inbox className="mx-auto mb-3 h-10 w-10 text-stone-300" />
            <p className="font-bold text-stone-700">لا توجد إعلانات مطابقة</p>
            <p className="mt-1 text-sm text-stone-500">جرّب تغيير البحث أو التصفية، أو كن أول من يعلن هنا.</p>
            {(activeCategory || city || query || priceMin || priceMax) && (
              <button
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-4 py-2 text-sm font-bold text-stone-700 transition hover:bg-stone-100"
              >
                <FilterX className="h-4 w-4" />
                إزالة التصفية
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((l) => (
              <ListingCard key={l.id} listing={l} onClick={() => onOpenListing(l.id)} onOpenProfile={onOpenProfile} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
