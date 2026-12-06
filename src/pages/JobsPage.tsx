import { useEffect, useMemo, useState } from 'react';
import { Building2, Plus, Loader2, Inbox, Search, MapPin, Briefcase, UserRoundSearch, Phone, FilterX } from 'lucide-react';
import { supabase, SYRIAN_CITIES, type Job } from '@/lib/supabase';
import PriceRangeFilter, { priceRangeMatches } from '@/components/PriceRangeFilter';

interface JobsPageProps {
  onAddClick: () => void;
}

export default function JobsPage({ onAddClick }: JobsPageProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'hiring' | 'seeking'>('hiring');
  const [city, setCity] = useState('');
  const [query, setQuery] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data, error: err } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (cancelled) return;
      if (err) {
        setError('تعذر تحميل الإعلانات الوظيفية.');
        setJobs([]);
      } else {
        setJobs(data ?? []);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim();
    const fMin = Number(salaryMin);
    const fMax = Number(salaryMax);
    return jobs.filter((j) => {
      if (j.job_type !== tab) return false;
      if (city && j.city !== city) return false;
      if (fMin > 0 && fMax > 0 && !priceRangeMatches(j.salary_min, j.salary_max, fMin, fMax)) return false;
      if (!q) return true;
      return `${j.title} ${j.description} ${j.profession}`.includes(q);
    });
  }, [jobs, tab, city, query, salaryMin, salaryMax]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Building2 className="h-7 w-7" />
        </span>
        <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">وظائف ومواهب</h1>
        <p className="mt-2 text-sm text-stone-600">
          ابحث عن موظف مناسب لعملك، أو أعلن عن مهاراتك وابحث عن فرصة عمل.
        </p>
        <button
          onClick={onAddClick}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-bold text-stone-900 transition hover:bg-amber-400 active:scale-95"
        >
          <Plus className="h-5 w-5" />
          {tab === 'hiring' ? 'أعلن عن وظيفة شاغرة' : 'انشر طلب وظيفة'}
        </button>
      </div>

      {/* Tabs */}
      <div className="mx-auto mb-5 grid max-w-md grid-cols-2 rounded-xl bg-stone-100 p-1">
        <button
          onClick={() => setTab('hiring')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition ${
            tab === 'hiring' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-500'
          }`}
        >
          <Briefcase className="h-4 w-4" />
          طلب موظفين
        </button>
        <button
          onClick={() => setTab('seeking')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition ${
            tab === 'seeking' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-500'
          }`}
        >
          <UserRoundSearch className="h-4 w-4" />
          البحث عن عمل
        </button>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث… نظافة، محاسب، مهندس"
            className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-4 pr-10 text-stone-800 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <PriceRangeFilter
          min={salaryMin}
          max={salaryMax}
          onMinChange={setSalaryMin}
          onMaxChange={setSalaryMax}
          labels={{ min: 'من', max: 'إلى', button: 'الراتب' }}
        />
        <div className="relative">
          <MapPin className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full appearance-none rounded-xl border border-stone-300 bg-white py-2.5 pl-8 pr-9 text-sm font-medium text-stone-700 focus:border-emerald-600 focus:outline-none sm:w-48"
          >
            <option value="">كل المحافظات</option>
            {SYRIAN_CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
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
          <p className="font-bold text-stone-700">
            {tab === 'hiring' ? 'لا توجد إعلانات وظائف مطابقة' : 'لا توجد طلبات عمل مطابقة'}
          </p>
          <p className="mt-1 text-sm text-stone-500">كن أول من ينشر في هذا القسم.</p>
          {(city || query || salaryMin || salaryMax) && (
            <button
              onClick={() => {
                setCity('');
                setQuery('');
                setSalaryMin('');
                setSalaryMax('');
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-4 py-2 text-sm font-bold text-stone-700 transition hover:bg-stone-100"
            >
              <FilterX className="h-4 w-4" />
              إزالة التصفية
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((j) => (
            <article
              key={j.id}
              className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold leading-snug text-stone-900">{j.title}</h3>
                  <p className="text-sm font-medium text-emerald-700">{j.profession}</p>
                </div>
                {j.salary_note && (
                  <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    {j.salary_note}
                  </span>
                )}
              </div>
              <p className="line-clamp-3 text-sm leading-relaxed text-stone-600">{j.description}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {j.city}
                </span>
                <span className="flex items-center gap-1">
                  {new Date(j.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'long' })}
                </span>
              </div>
              <a
                href={`tel:${j.contact_phone}`}
                className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 active:scale-[0.98]"
              >
                <Phone className="h-4 w-4" />
                <span dir="ltr">{j.contact_phone}</span>
              </a>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
