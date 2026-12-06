import { useState } from 'react';
import { Briefcase, Plus, LogIn, LogOut, User, LayoutGrid, Building2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import NotificationsBell from '@/components/NotificationsBell';

export type Page =
  | 'home'
  | 'add'
  | 'auth'
  | 'jobs'
  | 'addJob'
  | 'chats'
  | 'myListings'
  | 'detail'
  | 'profile';

interface HeaderProps {
  page: Page;
  onNavigate: (page: Page) => void;
  onOpenChat: (conversationId: string) => void;
  onOpenListing: (listingId: string) => void;
}

export default function Header({ page, onNavigate, onOpenChat, onOpenListing }: HeaderProps) {
  const { session, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLink = (target: Page, label: string, Icon: typeof LayoutGrid) => (
    <button
      onClick={() => {
        setMenuOpen(false);
        onNavigate(target);
      }}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
        page === target
          ? 'bg-emerald-50 text-emerald-800'
          : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-lg font-extrabold text-emerald-800 transition hover:text-emerald-600"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <Briefcase className="h-5 w-5" />
          </span>
          Alfa Job
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {navLink('home', 'الخدمات', LayoutGrid)}
          {navLink('jobs', 'الوظائف', Building2)}
          {session && navLink('chats', 'المحادثات', User)}
          {session && navLink('myListings', 'إعلاناتي', LayoutGrid)}
        </nav>

        <div className="flex items-center gap-2">
          <NotificationsBell onOpenChat={onOpenChat} onOpenListing={onOpenListing} />

          {page !== 'add' && page !== 'addJob' && (
            <button
              onClick={() => onNavigate('add')}
              className="hidden items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-95 sm:flex"
            >
              <Plus className="h-4 w-4" />
              أعلن عن خدمتك
            </button>
          )}

          {session ? (
            <button
              onClick={() => signOut()}
              className="flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-sm font-bold text-stone-700 transition hover:bg-stone-100"
              title="تسجيل الخروج"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          ) : (
            <button
              onClick={() => onNavigate('auth')}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-700 px-4 py-2 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50"
            >
              <LogIn className="h-4 w-4" />
              دخول
            </button>
          )}

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg border border-stone-300 p-2 text-stone-600 md:hidden"
            aria-label="القائمة"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-2 md:hidden">
          <div className="flex flex-col">
            {navLink('home', 'الخدمات', LayoutGrid)}
            {navLink('jobs', 'الوظائف', Building2)}
            {session && navLink('chats', 'المحادثات', User)}
            {session && navLink('myListings', 'إعلاناتي', LayoutGrid)}
          </div>
        </div>
      )}
    </header>
  );
}
