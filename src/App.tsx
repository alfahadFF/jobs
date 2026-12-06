import { useState } from 'react';
import Header, { type Page } from '@/components/Header';
import HomePage from '@/pages/HomePage';
import AddListingPage from '@/pages/AddListingPage';
import AuthPage from '@/pages/AuthPage';
import JobsPage from '@/pages/JobsPage';
import AddJobPage from '@/pages/AddJobPage';
import ChatsPage from '@/pages/ChatsPage';
import MyListingsPage from '@/pages/MyListingsPage';
import ListingDetailPage from '@/pages/ListingDetailPage';
import PublicProfilePage from '@/pages/PublicProfilePage';
import { AuthProvider } from '@/context/AuthContext';

function Shell() {
  const [page, setPage] = useState<Page>('home');
  const [activeListingId, setActiveListingId] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);

  const openListing = (id: string) => {
    setActiveListingId(id);
    setPage('detail');
  };

  const openChatWithId = (conversationId: string) => {
    setActiveChatId(conversationId);
    setPage('chats');
  };

  const openProfile = (userId: string) => {
    setProfileUserId(userId);
    setPage('profile');
  };

  let content: React.ReactNode;
  switch (page) {
    case 'add':
      content = <AddListingPage onAdded={() => setPage('home')} />;
      break;
    case 'auth':
      content = <AuthPage onBack={() => setPage('home')} />;
      break;
    case 'jobs':
      content = <JobsPage onAddClick={() => setPage('addJob')} />;
      break;
    case 'addJob':
      content = <AddJobPage onAdded={() => setPage('jobs')} />;
      break;
    case 'chats':
      content = <ChatsPage initialConversationId={activeChatId} />;
      break;
    case 'myListings':
      content = <MyListingsPage onOpen={openListing} />;
      break;
    case 'detail':
      content = (
        <ListingDetailPage
          listingId={activeListingId}
          onBack={() => setPage('home')}
          onOpenChats={() => setPage('chats')}
          onOpenProfile={openProfile}
        />
      );
      break;
    case 'profile':
      content = profileUserId ? (
        <PublicProfilePage userId={profileUserId} onBack={() => setPage('home')} onOpenListing={openListing} />
      ) : (
        <HomePage onAddClick={() => setPage('add')} onOpenListing={openListing} onOpenProfile={openProfile} />
      );
      break;
    default:
      content = <HomePage onAddClick={() => setPage('add')} onOpenListing={openListing} onOpenProfile={openProfile} />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header page={page} onNavigate={setPage} onOpenChat={openChatWithId} onOpenListing={openListing} />
      <div className="flex-1">{content}</div>
      <footer className="border-t border-stone-200 bg-white py-8 text-center text-sm text-stone-500">
        <p className="font-bold text-stone-700">Alfa Job — منصة الخدمات والوظائف</p>
        <p className="mt-1">صِل صاحب الخدمة بمن يحتاجها</p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
