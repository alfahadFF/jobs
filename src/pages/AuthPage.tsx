import { useState } from 'react';
import { LogIn, UserPlus, Loader2, Briefcase, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface AuthPageProps {
  onBack: () => void;
}

export default function AuthPage({ onBack }: AuthPageProps) {
  const { signUp, signIn } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [accountType, setAccountType] = useState<'provider' | 'seeker'>('provider');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('يرجى إدخال البريد وكلمة المرور.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      return;
    }
    setBusy(true);
    const err =
      mode === 'signup'
        ? await signUp(email.trim(), password, displayName.trim() || 'مستخدم', accountType)
        : await signIn(email.trim(), password);
    setBusy(false);
    if (err) setError(err);
    else onBack();
  }

  const inputClass =
    'w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-stone-800 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none transition';

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex rounded-xl bg-stone-100 p-1">
          <button
            onClick={() => setMode('signin')}
            className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
              mode === 'signin' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-500'
            }`}
          >
            تسجيل الدخول
          </button>
          <button
            onClick={() => setMode('signup')}
            className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
              mode === 'signup' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-500'
            }`}
          >
            حساب جديد
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-bold text-stone-700">الاسم</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="اسمك أو اسم نشاطك"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-bold text-stone-700">نوع الحساب</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAccountType('provider')}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-4 transition ${
                      accountType === 'provider'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                        : 'border-stone-200 text-stone-600 hover:border-emerald-300'
                    }`}
                  >
                    <Briefcase className="h-5 w-5" />
                    <span className="text-sm font-bold">مقدّم خدمة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType('seeker')}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-4 transition ${
                      accountType === 'seeker'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                        : 'border-stone-200 text-stone-600 hover:border-emerald-300'
                    }`}
                  >
                    <Search className="h-5 w-5" />
                    <span className="text-sm font-bold">باحث عن خدمة</span>
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">البريد الإلكتروني</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              dir="ltr"
              className={`${inputClass} text-right`}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-stone-700">كلمة المرور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              dir="ltr"
              className={`${inputClass} text-right`}
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 font-bold text-white transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : mode === 'signup' ? (
              <>
                <UserPlus className="h-5 w-5" />
                إنشاء الحساب
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" />
                دخول
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
