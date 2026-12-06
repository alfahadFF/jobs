import { useEffect, useRef, useState } from 'react';
import { Bell, MessageCircle, Star, Loader2 } from 'lucide-react';
import { supabase, type NotificationRow } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface NotificationsBellProps {
  onOpenChat: (conversationId: string) => void;
  onOpenListing: (listingId: string) => void;
}

function requestBrowserPermission(): boolean {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
  return false;
}

export default function NotificationsBell({ onOpenChat, onOpenListing }: NotificationsBellProps) {
  const { session } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const prevCountRef = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);

  // browser notification permission on first sign-in
  useEffect(() => {
    if (session) requestBrowserPermission();
  }, [session]);

  // load + realtime subscription
  useEffect(() => {
    if (!session) {
      setNotifications([]);
      return;
    }

    let cancelled = false;

    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      if (!cancelled) {
        const rows = (data ?? []) as NotificationRow[];
        setNotifications(rows);
        prevCountRef.current = rows.filter((r) => !r.read).length;
        setLoading(false);
      }
    })();

    const channel = supabase
      .channel(`notifications-${session.user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${session.user.id}`,
        },
        (payload) => {
          const fresh = payload.new as NotificationRow;
          setNotifications((prev) => [fresh, ...prev].slice(0, 30));

          // browser notification
          if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
            new Notification(fresh.title, { body: fresh.body ?? '' });
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [session]);

  // close panel on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const unread = notifications.filter((n) => !n.read).length;

  async function markAllRead() {
    const ids = notifications.filter((n) => !n.read).map((n) => n.id);
    if (!ids.length) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await supabase.from('notifications').update({ read: true }).in('id', ids);
  }

  function handleOpen(n: NotificationRow) {
    setOpen(false);
    if (!n.read) {
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      supabase.from('notifications').update({ read: true }).eq('id', n.id);
    }
    if (n.type === 'message' && n.link_conversation_id) onOpenChat(n.link_conversation_id);
    if (n.type === 'review' && n.link_listing_id) onOpenListing(n.link_listing_id);
  }

  if (!session) return null;

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-lg border border-stone-300 p-2 text-stone-600 transition hover:bg-stone-100"
        aria-label="الإشعارات"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 max-h-96 w-80 overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
            <p className="text-sm font-extrabold text-stone-900">الإشعارات</p>
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs font-bold text-emerald-700 transition hover:text-emerald-900"
              >
                تعليم الكل كمقروء
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-stone-500">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-stone-500">لا توجد إشعارات بعد</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => handleOpen(n)}
                className={`flex w-full items-start gap-3 border-b border-stone-100 px-4 py-3 text-right transition hover:bg-stone-50 ${
                  !n.read ? 'bg-emerald-50/60' : ''
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    n.type === 'message' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  {n.type === 'message' ? <MessageCircle className="h-4 w-4" /> : <Star className="h-4 w-4" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-stone-900">{n.title}</span>
                  {n.body && <span className="mt-0.5 block text-xs text-stone-600">{n.body}</span>}
                </span>
                {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
