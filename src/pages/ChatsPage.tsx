import { useEffect, useRef, useState } from 'react';
import { MessagesSquare, Loader2, Send, Inbox } from 'lucide-react';
import { supabase, type Conversation, type Message } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface ChatsPageProps {
  initialConversationId?: string | null;
}

export default function ChatsPage({ initialConversationId }: ChatsPageProps) {
  const { session } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId ?? null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const isParticipant = (c: Conversation) =>
    !!session && (c.sender_id === session.user.id || c.listings?.user_id === session.user.id);

  useEffect(() => {
    if (!session) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    (async () => {
      // fetch both sides: conversations I started + conversations on my listings
      const [sentRes, receivedRes] = await Promise.all([
        supabase
          .from('conversations')
          .select('*, listings(id, title, user_id), profiles(display_name)')
          .eq('sender_id', session.user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('conversations')
          .select('*, listings!inner(id, title, user_id), profiles(display_name)')
          .eq('listings.user_id', session.user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (cancelled) return;
      if (sentRes.error || receivedRes.error) {
        setConversations([]);
      } else {
        const all = [...(sentRes.data ?? []), ...(receivedRes.data ?? [])] as Conversation[];
        const seen = new Set<string>();
        const unique = all.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
        setConversations(unique);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [session]);

  useEffect(() => {
    if (!activeId) return;

    async function loadMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*, profiles(display_name)')
        .eq('conversation_id', activeId)
        .order('created_at');
      setMessages((data ?? []) as Message[]);
    }

    loadMessages();

    const channel = supabase
      .channel(`conversation-${activeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeId}`,
        },
        (payload) => {
          const fresh = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === fresh.id)
              ? prev
              : [...prev, { ...fresh, profiles: null }]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !activeId || !newMessage.trim()) return;
    setSending(true);
    const body = newMessage.trim();
    setNewMessage('');

    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: activeId, sender_id: session.user.id, body })
      .select('*, profiles(display_name)')
      .maybeSingle();

    setSending(false);
    if (!error && data) {
      const msg = data as Message;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    }
  }

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;
  const otherName = (c: Conversation | null) =>
    !c ? '' : c.sender_id === session?.user.id ? c.listings?.title ?? 'إعلان' : c.profiles?.display_name ?? 'مستخدم';

  if (!session) {
    return (
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <MessagesSquare className="mb-4 h-14 w-14 text-emerald-700" />
        <h1 className="text-2xl font-extrabold text-stone-900">سجّل الدخول لعرض محادثاتك</h1>
        <p className="mt-2 text-stone-600">المحادثة داخل التطبيق متاحة لحاملي الحساب.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-stone-900">المحادثات</h1>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-stone-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          جارٍ التحميل…
        </div>
      ) : conversations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-stone-300" />
          <p className="font-bold text-stone-700">لا توجد محادثات بعد</p>
          <p className="mt-1 text-sm text-stone-500">
            ابدأ محادثة من صفحة أي إعلان عبر زر "محادثة داخل التطبيق".
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[280px_1fr]">
          {/* Conversation list */}
          <div className="space-y-2">
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={`w-full rounded-xl border p-4 text-right transition ${
                  activeId === c.id
                    ? 'border-emerald-600 bg-emerald-50'
                    : 'border-stone-200 bg-white hover:border-emerald-300'
                }`}
              >
                <p className="truncate text-sm font-bold text-stone-900">{otherName(c)}</p>
                <p className="mt-0.5 truncate text-xs text-stone-500">
                  {isParticipant(c) ? '' : ''}{c.listings?.title ?? ''}
                </p>
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex h-[480px] flex-col rounded-2xl border border-stone-200 bg-white">
            {activeConv ? (
              <>
                <div className="border-b border-stone-200 px-4 py-3">
                  <p className="font-bold text-stone-900">{otherName(activeConv)}</p>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto p-4">
                  {messages.map((m) => {
                    const mine = m.sender_id === session.user.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                            mine
                              ? 'rounded-br-sm bg-emerald-700 text-white'
                              : 'rounded-bl-sm bg-stone-100 text-stone-800'
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>
                <form onSubmit={sendMessage} className="flex gap-2 border-t border-stone-200 p-3">
                  <input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="اكتب رسالتك…"
                    className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-stone-800 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !newMessage.trim()}
                    className="rounded-xl bg-emerald-700 px-4 text-white transition hover:bg-emerald-800 disabled:opacity-50"
                    aria-label="إرسال"
                  >
                    <Send className="h-5 w-5" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-stone-500">
                اختر محادثة من القائمة
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
