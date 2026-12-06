import { useEffect, useState } from 'react';
import { Megaphone, Loader2, CheckCircle2, ImagePlus, X, LogIn } from 'lucide-react';
import { supabase, SYRIAN_CITIES, type Category } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

const MAX_IMAGES = 4;
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export default function AddListingPage({ onAdded }: { onAdded: () => void }) {
  const { session, profile } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [images, setImages] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    category_id: '',
    title: '',
    description: '',
    price_note: '',
    price_min: '',
    price_max: '',
  });

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .order('sort_order')
      .then(({ data, error }) => {
        if (!error) setCategories(data ?? []);
      });
  }, []);

  useEffect(() => {
    if (profile) {
      setForm((f) => ({
        ...f,
        name: f.name || profile.display_name || '',
        phone: f.phone || profile.phone || '',
        city: f.city || profile.city || '',
      }));
    }
  }, [profile]);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length || !session) return;
    if (images.length + files.length > MAX_IMAGES) {
      setFormError(`يمكنك رفع ${MAX_IMAGES} صور كحد أقصى.`);
      return;
    }

    setUploading(true);
    setFormError(null);
    const urls: string[] = [];

    for (const file of files) {
      if (file.size > MAX_SIZE) {
        setFormError('حجم الصورة يتجاوز 5 ميغابايت.');
        continue;
      }
      const ext = file.name.split('.').pop() ?? 'jpg';
      const path = `${session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('listing-images')
        .upload(path, file, { contentType: file.type });
      if (upErr) {
        setFormError('تعذر رفع إحدى الصور، حاول مجدداً.');
        continue;
      }
      const { data: urlData } = supabase.storage.from('listing-images').getPublicUrl(path);
      urls.push(urlData.publicUrl);
    }

    if (urls.length) setImages((prev) => [...prev, ...urls]);
    setUploading(false);
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((u) => u !== url));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim() || !form.phone.trim() || !form.city || !form.category_id ||
        !form.title.trim() || !form.description.trim()) {
      setFormError('يرجى تعبئة جميع الحقول المطلوبة.');
      return;
    }
    if (!/^[0-9+\s-]{8,15}$/.test(form.phone.trim())) {
      setFormError('يرجى إدخال رقم هاتف صحيح.');
      return;
    }

    const priceMinNum = form.price_min ? Number(form.price_min) : null;
    const priceMaxNum = form.price_max ? Number(form.price_max) : null;

    setSubmitting(true);
    const { error } = await supabase.from('listings').insert({
      name: form.name.trim(),
      phone: form.phone.trim(),
      city: form.city,
      category_id: form.category_id,
      title: form.title.trim(),
      description: form.description.trim(),
      price_note: form.price_note.trim() || null,
      price_min: priceMinNum,
      price_max: priceMaxNum,
      images,
    });
    setSubmitting(false);

    if (error) {
      setFormError('حدث خطأ أثناء النشر، حاول مرة أخرى.');
      return;
    }
    setSuccess(true);
  }

  const inputClass =
    'w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-stone-800 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none transition';

  if (!session) {
    return (
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <LogIn className="mb-4 h-14 w-14 text-emerald-700" />
        <h1 className="text-2xl font-extrabold text-stone-900">سجّل الدخول لنشر إعلانك</h1>
        <p className="mt-2 text-stone-600">
          إنشاء حساب مجاني يتيح لك نشر الإعلانات واستقبال التقييمات والتواصل مع العملاء.
        </p>
        <button
          onClick={() => window.location.assign('/')}
          className="mt-6 rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white transition hover:bg-emerald-800"
        >
          الذهاب لتسجيل الدخول
        </button>
      </main>
    );
  }

  if (success) {
    return (
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <CheckCircle2 className="mb-4 h-16 w-16 text-emerald-600" />
        <h1 className="text-2xl font-extrabold text-stone-900">تم نشر إعلانك بنجاح!</h1>
        <p className="mt-2 text-stone-600">سيظهر إعلانك الآن في نتائج البحث ليصل إلى كل من يحتاج خدمتك.</p>
        <button
          onClick={onAdded}
          className="mt-6 rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white transition hover:bg-emerald-800 active:scale-95"
        >
          عرض الإعلانات
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Megaphone className="h-7 w-7" />
        </span>
        <h1 className="text-2xl font-extrabold text-stone-900">أعلن عن خدمتك مجاناً</h1>
        <p className="mt-2 text-sm text-stone-600">
          عبّئ البيانات التالية وسيظهر إعلانك فوراً للباحثين عن خدماتك.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">اسمك أو اسم نشاطك *</label>
            <input
              value={form.name}
              onChange={(e) => set('name')(e.target.value)}
              placeholder="مثال: أبو محمد لخدمات الصيانة"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">رقم الهاتف *</label>
            <input
              value={form.phone}
              onChange={(e) => set('phone')(e.target.value)}
              placeholder="09xxxxxxxx"
              dir="ltr"
              className={`${inputClass} text-right`}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">المدينة *</label>
            <select value={form.city} onChange={(e) => set('city')(e.target.value)} className={inputClass}>
              <option value="">اختر المدينة</option>
              {SYRIAN_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">التخصص *</label>
            <select
              value={form.category_id}
              onChange={(e) => set('category_id')(e.target.value)}
              className={inputClass}
            >
              <option value="">اختر التخصص</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-bold text-stone-700">عنوان الإعلان *</label>
          <input
            value={form.title}
            onChange={(e) => set('title')(e.target.value)}
            placeholder="مثال: فني سباكة محترف — صيانة على مدار الساعة"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-bold text-stone-700">وصف الخدمة *</label>
          <textarea
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
            rows={4}
            placeholder="اشرح خدماتك وخبرتك…"
            className={inputClass}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">أقل سعر (ل.س)</label>
            <input
              value={form.price_min}
              onChange={(e) => set('price_min')(e.target.value.replace(/[^0-9]/g, ''))}
              inputMode="numeric"
              placeholder="مثال: 50000"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">أعلى سعر (ل.س)</label>
            <input
              value={form.price_max}
              onChange={(e) => set('price_max')(e.target.value.replace(/[^0-9]/g, ''))}
              inputMode="numeric"
              placeholder="مثال: 150000"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">
              وصف السعر <span className="font-normal text-stone-400">(اختياري)</span>
            </label>
            <input
              value={form.price_note}
              onChange={(e) => set('price_note')(e.target.value)}
              placeholder="مثال: زيارة استكشافية مجانية"
              className={inputClass}
            />
          </div>
        </div>

        {/* Images */}
        <div>
          <label className="mb-1.5 block text-sm font-bold text-stone-700">
            صور أعمالك <span className="font-normal text-stone-400">(حتى {MAX_IMAGES} صور)</span>
          </label>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((url) => (
              <div key={url} className="relative overflow-hidden rounded-xl border border-stone-200">
                <img src={url} alt="" className="h-24 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(url)}
                  className="absolute left-1 top-1 rounded-full bg-black/60 p-1 text-white transition hover:bg-red-600"
                  aria-label="حذف الصورة"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <label className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stone-300 text-stone-400 transition hover:border-emerald-500 hover:text-emerald-600">
                {uploading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <>
                    <ImagePlus className="h-6 w-6" />
                    <span className="text-xs font-bold">إضافة صورة</span>
                  </>
                )}
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImagePick} />
              </label>
            )}
          </div>
        </div>

        {formError && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{formError}</p>
        )}

        <button
          type="submit"
          disabled={submitting || uploading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 font-bold text-white transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              جارٍ النشر…
            </>
          ) : (
            'نشر الإعلان'
          )}
        </button>
      </form>
    </main>
  );
}
