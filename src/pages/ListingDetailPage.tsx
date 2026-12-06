import { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Phone, Loader2, Star, MessageCircle, Tag, Images, User } from 'lucide-react';
import { supabase, type ListingWithOwner, type Review } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface ListingDetailPageProps {
  listingId: string | null;
  onBack: () => void;
  onOpenChats: () => void;
  onOpenProfile: (userId: string) => void;
}

function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" dir="ltr">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i <= value ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`}
        />
      ))}
    </span>
  );
}

export default function ListingDetailPage({ listingId, onBack, onOpenChats, onOpenProfile }: ListingDetailPageProps) {
  const { session, user } = useAuth();
  const [listing, setListing] = useState<ListingWithOwner | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  const [myRating, setMyRating] = useState(0);
  const [myComment, setMyComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const [messaging, setMessaging] = useState(false);
  const [messageSent, setMessageSent] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      const [listingRes, reviewsRes] = await Promise.all([
        supabase
          .from('listings')
          .select('*, categories(id, name, icon)')
          .eq('id', listingId)
          .maybeSingle(),
        supabase
          .from('reviews')
          .select('*, profiles(display_name)')
          .eq('listing_id', listingId)
          .order('created_at', { ascending: false }),
      ]);
      if (cancelled) return;

      if (listingRes.error || !listingRes.data) {
        setError('تعذر تحميل الإعلان.');
        setListing(null);
      } else {
        setListing(listingRes.data as ListingWithOwner);
        setReviews((reviewsRes.data ?? []) as Review[]);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  const isOwner = !!listing && !!user && listing.user_id === user.id;
  const alreadyReviewed = !!user && reviews.some((r) => r.user_id === user.id);
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!listing || !session || myRating === 0) return;
    setSubmittingReview(true);
    setReviewMsg(null);

    const { error } = await supabase.from('reviews').insert({
      listing_id: listing.id,
      rating: myRating,
      comment: myComment.trim() || null,
    });

    setSubmittingReview(false);
    if (error) {
      setReviewMsg('تعذر إرسال التقييم، حاول مرة أخرى.');
      return;
    }
    const { data: fresh } = await supabase
      .from('reviews')
      .select('*, profiles(display_name)')
      .eq('listing_id', listing.id)
      .order('created_at', { ascending: false });
    setReviews((fresh ?? []) as Review[]);
    setMyRating(0);
    setMyComment('');
    setReviewMsg('شكراً! تم نشر تقييمك.');
  }

  async function startChat() {
    if (!listing || !session) return;
    setMessaging(true);
    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listing.id)
      .eq('sender_id', session.user.id)
      .maybeSingle();

    if (existing) {
      setMessaging(false);
      onOpenChats();
      return;
    }
    const { error } = await supabase.from('conversations').insert({
      listing_id: listing.id,
      sender_id: session.user.id,
    });
    setMessaging(false);
    if (!error) onOpenChats();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-stone-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        جارٍ التحميل…
      </div>
    );
  }

  if (error || !listing) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="mb-4 font-bold text-red-700">{error ?? 'الإعلان غير موجود.'}</p>
        <button
          onClick={onBack}
          className="rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white transition hover:bg-emerald-800"
        >
          رجوع للرئيسية
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <button
        onClick={onBack}
        className="mb-4 flex items-center gap-1.5 text-sm font-bold text-stone-600 transition hover:text-emerald-800"
      >
        <ArrowRight className="h-4 w-4" />
        رجوع
      </button>

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {/* Images */}
        {listing.images.length > 0 && (
          <div>
            <div className="relative h-64 bg-stone-100 sm:h-80">
              <img
                src={listing.images[activeImage]}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
              {listing.images.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImage((activeImage + 1) % listing.images.length)}
                    className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white"
                    dir="ltr"
                  >
                    التالي ›
                  </button>
                  <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-xs text-white">
                    <Images className="h-3 w-3" />
                    {activeImage + 1} / {listing.images.length}
                  </span>
                </>
              )}
            </div>
            {listing.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {listing.images.map((url, i) => (
                  <button
                    key={url}
                    onClick={() => setActiveImage(i)}
                    className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      i === activeImage ? 'border-emerald-600' : 'border-transparent opacity-60'
                    }`}
                  >
                    <img src={url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-stone-900">{listing.title}</h1>
              <p className="mt-1 text-sm font-bold text-emerald-700">{listing.categories?.name ?? 'خدمة عامة'}</p>
            </div>
            {listing.price_note && (
              <span className="rounded-full bg-amber-50 px-4 py-1.5 text-sm font-bold text-amber-700">
                {listing.price_note}
              </span>
            )}
          </div>

          {avgRating && (
            <div className="mt-3 flex items-center gap-2">
              <Stars value={Math.round(Number(avgRating))} />
              <span className="text-sm font-bold text-stone-700">{avgRating}</span>
              <span className="text-sm text-stone-500">({reviews.length} تقييم)</span>
            </div>
          )}

          <p className="mt-4 leading-relaxed text-stone-700">{listing.description}</p>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600">
            <button
              onClick={() => onOpenProfile(listing.user_id)}
              className="flex items-center gap-1.5 rounded-lg px-2 py-1 -mx-2 font-bold text-emerald-800 transition hover:bg-emerald-50"
            >
              <Tag className="h-4 w-4 text-emerald-700" />
              {listing.name}
              <span className="text-xs font-medium text-stone-500">· الملف الشخصي</span>
            </button>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-700" />
              {listing.city}
            </span>
          </div>

          {isOwner ? (
            <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
              هذا إعلانك — سيظهر للباحثين مع أزرار الاتصال والتواصل.
            </p>
          ) : (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={`tel:${listing.phone}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 font-bold text-white transition hover:bg-emerald-800"
                dir="ltr"
              >
                <Phone className="h-5 w-5" />
                {listing.phone}
              </a>
              <button
                onClick={session ? startChat : undefined}
                disabled={messaging}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-emerald-700 py-3 font-bold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60"
              >
                {messaging ? <Loader2 className="h-5 w-5 animate-spin" /> : <MessageCircle className="h-5 w-5" />}
                {session ? 'محادثة داخل التطبيق' : 'سجّل الدخول للمحادثة'}
              </button>
              <button
                onClick={() => onOpenProfile(listing.user_id)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-stone-300 py-3 font-bold text-stone-700 transition hover:bg-stone-50"
              >
                <User className="h-5 w-5" />
                الملف الشخصي
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-extrabold text-stone-900">التقييمات</h2>

        {session && !isOwner && !alreadyReviewed && (
          <form onSubmit={submitReview} className="mb-6 rounded-2xl border border-stone-200 bg-white p-5">
            <p className="mb-3 text-sm font-bold text-stone-700">قيّم هذه الخدمة:</p>
            <div className="flex gap-1" dir="ltr">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setMyRating(i)}
                  className="transition hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      i <= myRating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              value={myComment}
              onChange={(e) => setMyComment(e.target.value)}
              rows={3}
              placeholder="اكتب رأيك في الخدمة (اختياري)…"
              className="mt-3 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-stone-800 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
            />
            {reviewMsg && <p className="mt-2 text-sm font-medium text-emerald-700">{reviewMsg}</p>}
            <button
              type="submit"
              disabled={submittingReview || myRating === 0}
              className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              {submittingReview && <Loader2 className="h-4 w-4 animate-spin" />}
              إرسال التقييم
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
            لا توجد تقييمات بعد — كن أول من يقيّم هذه الخدمة.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-stone-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-stone-800">
                    {r.profiles?.display_name ?? 'مستخدم'}
                  </span>
                  <Stars value={r.rating} />
                </div>
                {r.comment && <p className="mt-2 text-sm text-stone-600">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
