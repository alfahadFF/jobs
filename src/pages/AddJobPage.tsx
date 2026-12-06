import { useState } from 'react';
import { Building2, Loader2, CheckCircle2, LogIn } from 'lucide-react';
import { supabase, SYRIAN_CITIES } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export default function AddJobPage({ onAdded }: { onAdded: () => void }) {
  const { session, profile } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    job_type: 'hiring' as 'hiring' | 'seeking',
    title: '',
    profession: '',
    description: '',
    city: '',
    salary_note: '',
    salary_min: '',
    salary_max: '',
    contact_phone: '',
  });

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!form.title.trim() || !form.profession.trim() || !form.description.trim() ||
        !form.city || !form.contact_phone.trim()) {
      setFormError('يرجى تعبئة جميع الحقول المطلوبة.');
      return;
    }
    if (!/^[0-9+\s-]{8,15}$/.test(form.contact_phone.trim())) {
      setFormError('يرجى إدخال رقم هاتف صحيح.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('jobs').insert({
      job_type: form.job_type,
      title: form.title.trim(),
      profession: form.profession.trim(),
      description: form.description.trim(),
      city: form.city,
      salary_note: form.salary_note.trim() || null,
      salary_min: form.salary_min ? Number(form.salary_min) : null,
      salary_max: form.salary_max ? Number(form.salary_max) : null,
      contact_phone: form.contact_phone.trim(),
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
        <h1 className="text-2xl font-extrabold text-stone-900">سجّل الدخول لنشر إعلان وظيفة</h1>
        <p className="mt-2 text-stone-600">إنشاء حساب مجاني يتيح لك نشر إعلانات الوظائف وطلبات العمل.</p>
      </main>
    );
  }

  if (success) {
    return (
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <CheckCircle2 className="mb-4 h-16 w-16 text-emerald-600" />
        <h1 className="text-2xl font-extrabold text-stone-900">تم نشر الإعلان الوظيفي بنجاح!</h1>
        <button
          onClick={onAdded}
          className="mt-6 rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white transition hover:bg-emerald-800"
        >
          عرض الوظائف
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Building2 className="h-7 w-7" />
        </span>
        <h1 className="text-2xl font-extrabold text-stone-900">إعلان وظيفي جديد</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => set('job_type')('hiring')}
            className={`rounded-xl border p-4 text-sm font-bold transition ${
              form.job_type === 'hiring'
                ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                : 'border-stone-200 text-stone-600 hover:border-emerald-300'
            }`}
          >
            أبحث عن موظف
          </button>
          <button
            type="button"
            onClick={() => set('job_type')('seeking')}
            className={`rounded-xl border p-4 text-sm font-bold transition ${
              form.job_type === 'seeking'
                ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                : 'border-stone-200 text-stone-600 hover:border-emerald-300'
            }`}
          >
            أبحث عن عمل
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">
              {form.job_type === 'hiring' ? 'اسم النشاط أو شركتك' : 'اسمك'} *
            </label>
            <input
              value={profile?.display_name ?? ''}
              onChange={(e) => e.target.value}
              readOnly
              className={`${inputClass} bg-stone-50 text-stone-500`}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">رقم الهاتف *</label>
            <input
              value={form.contact_phone}
              onChange={(e) => set('contact_phone')(e.target.value)}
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
            <label className="mb-1.5 block text-sm font-bold text-stone-700">المهنة أو التخصص *</label>
            <input
              value={form.profession}
              onChange={(e) => set('profession')(e.target.value)}
              placeholder="مثال: محاسب، حداد، عامل نظافة"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-bold text-stone-700">
            {form.job_type === 'hiring' ? 'عنوان الوظيفة المطلوبة' : 'عنوان طلبك'} *
          </label>
          <input
            value={form.title}
            onChange={(e) => set('title')(e.target.value)}
            placeholder={form.job_type === 'hiring' ? 'مثال: مطلوب فني كهرباء' : 'مثال: فني كهرباء ذو خبرة يبحث عن عمل'}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-bold text-stone-700">التفاصيل *</label>
          <textarea
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
            rows={4}
            placeholder={
              form.job_type === 'hiring'
                ? 'اشرح طبيعة العمل، ساعات الدوام، المتطلبات…'
                : 'اشرح خبرتك ومهاراتك…'
            }
            className={inputClass}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">أقل راتب (ل.س)</label>
            <input
              value={form.salary_min}
              onChange={(e) => set('salary_min')(e.target.value.replace(/[^0-9]/g, ''))}
              inputMode="numeric"
              placeholder="مثال: 500000"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">أعلى راتب (ل.س)</label>
            <input
              value={form.salary_max}
              onChange={(e) => set('salary_max')(e.target.value.replace(/[^0-9]/g, ''))}
              inputMode="numeric"
              placeholder="مثال: 1000000"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">
              وسيط الراتب <span className="font-normal text-stone-400">(اختياري)</span>
            </label>
            <input
              value={form.salary_note}
              onChange={(e) => set('salary_note')(e.target.value)}
              placeholder="مثال: حسب الخبرة، أو دوام جزئي"
              className={inputClass}
            />
          </div>
        </div>

        {formError && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{formError}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 font-bold text-white transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              جارٍ النشر…
            </>
          ) : (
            'نشر الإعلان الوظيفي'
          )}
        </button>
      </form>
    </main>
  );
}
