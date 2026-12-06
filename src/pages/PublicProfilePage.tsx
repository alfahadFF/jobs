import { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Phone, Star, Loader2, Briefcase, BadgeCheck, Inbox, Building2 } from 'lucide-react';
import { supabase, type Profile, type ProfileStats, type ListingWithOwner, type Job } from '@/lib/supabase';
import ListingCard from '@/components/ListingCard';

interface PublicProfilePageProps {
  userId: string;
  onBack: () => void;
  onOpenListing: (id: string) => void;
}

export default function PublicProfilePage({ userId, onBack, onOpenListing }: PublicProfilePageProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [listings, setListings] = useState<ListingWithOwner[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      const [profileRes, statsRes, listingsRes, jobsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('profile_stats').select('*').eq('user_id', userId).maybeSingle(),
        supabase
          .from('listings')
          .select('*, categories(id, name, icon)')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('jobs')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
      ]);

      if (cancelled) return;

      if (profileRes.error || !profileRes.data) {
        setError('هذا الملف الشخصي غير موجود.');
        setProfile(null);
      } else {
        setProfile(profileRes.data as Profile);
        setStats((statsRes.data ?? null) as ProfileStats | null);
        setListings((listingsRes.data ?? []) as ListingWithOwner[]);
        setJobs((jobsRes.data ?? []) as Job[]);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-stone-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        جارٍ التحميل…
      </div>
    );
  }

  if (error || !profile) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="mb-4 font-bold text-red-700">{error ?? 'الملف الشخصي غير موجود.'}</p>
        <button
          onClick={onBack}
          className="rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white transition hover:bg-emerald-800"
        >
          رجوع
        </button>
      </main>
    );
  }

  const avg = stats?.avg_rating ? Number(stats.avg_rating) : 0;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <button
        onClick={onBack}
        className="mb-4 flex items-center gap-1.5 text-sm font-bold text-stone-600 transition hover:text-emerald-800"
      >
        <ArrowRight className="h-4 w-4" />
        رجوع
      </button>

      {/* Header card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-700 text-white">
            {profile.account_type === 'provider' ? <Briefcase className="h-8 w-8" /> : <Building2 className="h-8 w-8" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-extrabold text-stone-900">{profile.display_name}</h1>
              <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-600" />
            </div>
            <p className="text-sm font-bold text-emerald-700">
              {profile.account_type === 'provider' ? 'مقدّم خدمة' : 'باحث عن خدمة'}
            </p>
          </div>
          {stats && stats.review_count > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <div>
                <p className="text-sm font-extrabold text-stone-900">{avg}</p>
                <p className="text-xs text-stone-500">{stats.review_count} تقييم</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {profile.city && (
            <div className="flex items-center gap-2 rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-700">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-700" />
              {profile.city}
            </div>
          )}
          {profile.phone && (
            <a
              href={`tel:${profile.phone}`}
              dir="ltr"
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
            >
              <Phone className="h-4 w-4" />
              {profile.phone}
            </a>
          )}
          <div className="flex items-center gap-2 rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-700">
            <Briefcase className="h-4 w-4 shrink-0 text-emerald-700" />
            {stats?.listing_count ?? listings.length} إعلان خدمة
          </div>
        </div>
      </div>

      {/* Active listings */}
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-extrabold text-stone-900">
          إعلاناته الخدمية
          <span className="mr-2 text-sm font-medium text-stone-500">({listings.length})</span>
        </h2>
        {listings.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
            لا توجد إعلانات خدمة منشورة.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} onClick={() => onOpenListing(l.id)} />
            ))}
          </div>
        )}
      </section>

      {/* Job ads */}
      {jobs.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-extrabold text-stone-900">
            إعلاناته الوظيفية
            <span className="mr-2 text-sm font-medium text-stone-500">({jobs.length})</span>
          </h2>
          <div className="space-y-3">
            {jobs.map((j) => (
              <div key={j.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-stone-900">{j.title}</h3>
                    <p className="text-sm font-medium text-emerald-700">{j.profession}</p>
                  </div>
                  {j.salary_note && (
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                      {j.salary_note}
                    </span>
                  )}
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-stone-600">{j.description}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-stone-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {j.city}
                  </span>
                  {j.job_type === 'hiring' ? (
                    <span className="flex items-center gap-1 text-emerald-700">
                      <Inbox className="h-3.5 w-3.5" />
                      طلب موظفين
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-emerald-700">
                      <Briefcase className="h-3.5 w-3.5" />
                      بحث عن عمل
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
