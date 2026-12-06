import { useEffect, useState } from 'react';
import { Loader2, Trash2, Inbox, FolderOpen } from 'lucide-react';
import { supabase, type ListingWithOwner } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface MyListingsPageProps {
  onOpen: (id: string) => void;
}

export default function MyListingsPage({ onOpen }: MyListingsPageProps) {
  const { session } = useAuth();
  const [listings, setListings] = useState<ListingWithOwner[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    (async () => {
      const { data } = await supabase
        .from('listings')
        .select('*, categories(id, name, icon)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });
      if (!cancelled) {
        setListings((data ?? []) as ListingWithOwner[]);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session]);

  async function handleDelete(id: string) {
    setDeleting(id);
    const { error } = await supabase.from('listings').delete().eq('id', id);
    setDeleting(null);
    if (!error) setListings((prev) => prev.filter((l) => l.id !== id));
  }

  if (!session) {
    return (
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <FolderOpen className="mb-4 h-14 w-14 text-emerald-700" />
        <h1 className="text-2xl font-extrabold text-stone-900">سجّل الدخول لعرض إعلاناتك</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-extrabold text-stone-900">إعلاناتي</h1>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-stone-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          جارٍ التحميل…
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-stone-300" />
          <p className="font-bold text-stone-700">لم تنشر أي إعلان بعد</p>
          <p className="mt-1 text-sm text-stone-500">انشر إعلانك الأول ليصل إلى آلاف الباحثين عن خدماتك.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((l) => (
            <div
              key={l.id}
              className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
            >
              {l.images.length > 0 ? (
                <img src={l.images[0]} alt="" className="h-16 w-20 shrink-0 rounded-xl object-cover" />
              ) : (
                <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xs font-bold text-emerald-700">
                  {l.categories?.name ?? 'خدمة'}
                </div>
              )}
              <button onClick={() => onOpen(l.id)} className="min-w-0 flex-1 text-right">
                <p className="truncate font-bold text-stone-900">{l.title}</p>
                <p className="mt-0.5 text-xs text-stone-500">
                  {l.city} · {new Date(l.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'long' })}
                </p>
              </button>
              <button
                onClick={() => handleDelete(l.id)}
                disabled={deleting === l.id}
                className="shrink-0 rounded-lg border border-red-200 p-2.5 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                aria-label="حذف الإعلان"
              >
                {deleting === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
