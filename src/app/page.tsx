'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from '@/components/Sidebar/Sidebar';
import ChatWindow from '@/components/Chat/ChatWindow';
import SettingsModal from '@/components/Modals/SettingsModal';
import ConnectorsModal from '@/components/Connectors/ConnectorsModal';
import AppsModal from '@/components/Modals/AppsModal';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  image?: string;
}

interface Chat {
  _id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
  projectId?: string | null;
}

interface Project {
  _id: string;
  name: string;
  color: string;
  description?: string;
}

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Chat state
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  // Projects state
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  // UI state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [connectorsOpen, setConnectorsOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [connectorContext, setConnectorContext] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ---- Local profile state (updates instantly without waiting for session refresh) ----
  const [displayName, setDisplayName] = useState<string>('');
  const [nickname, setNickname] = useState<string>('');

  // Hydrate profile state from session once it loads, and from localStorage for nickname
  useEffect(() => {
    if (session?.user) {
      setDisplayName(session.user.name || session.user.email?.split('@')[0] || '');
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ce_nickname') : null;
      setNickname(saved || session.user.name?.split(' ')[0] || '');
    }
  }, [session]);

  // Callback called by SettingsModal when the user saves their profile
  const handleProfileUpdate = (updates: { displayName?: string; nickname?: string; systemPrompt?: string }) => {
    if (updates.displayName) setDisplayName(updates.displayName);
    if (updates.nickname !== undefined) {
      setNickname(updates.nickname);
      localStorage.setItem('ce_nickname', updates.nickname);
    }
    if (updates.systemPrompt !== undefined) setSystemPrompt(updates.systemPrompt);
  };


  useEffect(() => {
    const handleResize = () => setIsSidebarOpen(window.innerWidth > 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status, router]);

  // ---- Fetch chats ----
  const fetchChats = useCallback(async () => {
    try {
      const res = await fetch('/api/chats');
      if (res.ok) setChats(await res.json());
    } catch { /* silent */ }
  }, []);

  // ---- Fetch projects ----
  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) setProjects(await res.json());
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    if (session) {
      fetchChats();
      fetchProjects();
    }
  }, [session, fetchChats, fetchProjects]);

  // ---- Send Message ----
  const handleSendMessage = async (content: string, image?: string, model?: string, pdfUri?: string, pdfMimeType?: string, fileContext?: string) => {
    const userMessage: Message = { role: 'user', content, ...(image ? { image } : {}) };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsLoading(true);
    setIsStreaming(true);
    setMessages([...updatedMessages, { role: 'assistant', content: '' }]);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortControllerRef.current.signal,
        body: JSON.stringify({
          messages: updatedMessages,
          chatId: currentChatId,
          model,
          systemPrompt: systemPrompt || undefined,
          image,
          projectId: activeProjectId,
          pdfUri,
          pdfMimeType,
          fileContext,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Request failed');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader!.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullContent += chunk;
        setMessages([...updatedMessages, { role: 'assistant', content: fullContent }]);
      }

      // Refresh after stream — pick up new chat if first message
      await fetchChats();

      if (!currentChatId) {
        setTimeout(async () => {
          const res = await fetch('/api/chats');
          if (res.ok) {
            const data: Chat[] = await res.json();
            setChats(data);
            if (data[0]) setCurrentChatId(data[0]._id);
          }
        }, 600);
      }
    } catch (error: any) {
      if (error.name === 'AbortError') return;
      setMessages([...updatedMessages, {
        role: 'assistant',
        content: `❌ **Error:** ${error.message || 'Something went wrong. Please try again.'}`,
      }]);
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  // ---- Regenerate ----
  const handleRegenerate = useCallback(async () => {
    if (messages.length < 2) return;
    const withoutLast = messages.slice(0, -1);
    const lastUser = [...withoutLast].reverse().find(m => m.role === 'user');
    if (!lastUser) return;
    setMessages(withoutLast);
    await handleSendMessage(lastUser.content, lastUser.image);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  // ---- Chat Handlers ----
  const handleNewChat = (projectId?: string) => {
    setMessages([]);
    setCurrentChatId(null);
    if (projectId) setActiveProjectId(projectId);
  };

  const handleSelectChat = async (chatId: string) => {
    setCurrentChatId(chatId);
    try {
      const res = await fetch(`/api/chats/${chatId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch { /* silent */ }
  };

  const handleDeleteChat = async (chatId: string) => {
    try {
      await fetch(`/api/chats/${chatId}`, { method: 'DELETE' });
      setChats(prev => prev.filter(c => c._id !== chatId));
      if (currentChatId === chatId) { setMessages([]); setCurrentChatId(null); }
    } catch { /* silent */ }
  };

  const handleRenameChat = async (chatId: string, newTitle: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
      if (res.ok) setChats(prev => prev.map(c => c._id === chatId ? { ...c, title: newTitle } : c));
    } catch { /* silent */ }
  };

  const handleMoveChat = async (chatId: string, projectId: string | null) => {
    try {
      const res = await fetch(`/api/chats/${chatId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      if (res.ok) setChats(prev => prev.map(c => c._id === chatId ? { ...c, projectId } : c));
    } catch { /* silent */ }
  };

  // ---- Project Handlers ----
  const handleCreateProject = async (name: string, color: string) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, color }),
      });
      if (res.ok) {
        const proj = await res.json();
        setProjects(prev => [proj, ...prev]);
      }
    } catch { /* silent */ }
  };

  const handleRenameProject = async (projectId: string, name: string) => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) setProjects(prev => prev.map(p => p._id === projectId ? { ...p, name } : p));
    } catch { /* silent */ }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await fetch(`/api/projects/${projectId}`, { method: 'DELETE' });
      setProjects(prev => prev.filter(p => p._id !== projectId));
      setChats(prev => prev.map(c => c.projectId === projectId ? { ...c, projectId: null } : c));
      if (activeProjectId === projectId) setActiveProjectId(null);
    } catch { /* silent */ }
  };

  const handleSelectProject = (projectId: string | null) => {
    setActiveProjectId(projectId);
    setMessages([]);
    setCurrentChatId(null);
  };

  if (status === 'loading') {
    return (
      <div style={{
        display: 'flex', height: '100vh', alignItems: 'center',
        justifyContent: 'center', background: 'var(--bg-primary)',
        color: 'var(--text-secondary)', flexDirection: 'column', gap: 12,
      }}>
        <div style={{ width: 28, height: 28, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <span style={{ fontSize: 13 }}>Loading...</span>
      </div>
    );
  }

  if (!session) return null;

  return (
    <>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <main style={{ display: 'flex', width: '100vw', height: '100dvh', overflow: 'hidden' }}>
        <Sidebar
          chats={chats}
          projects={projects}
          currentChatId={currentChatId}
          activeProjectId={activeProjectId}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteChat}
          onRenameChat={handleRenameChat}
          onMoveChat={handleMoveChat}
          onCreateProject={handleCreateProject}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
          onSelectProject={handleSelectProject}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenConnectors={() => setConnectorsOpen(true)}
          onOpenApps={() => setAppsOpen(true)}
          connectorActive={!!connectorContext}
          user={{ ...session.user, name: displayName || session.user?.name }}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <ChatWindow
            messages={messages}
            onSendMessage={handleSendMessage}
            onRegenerate={handleRegenerate}
            isLoading={isLoading}
            isStreaming={isStreaming}
            userName={nickname || displayName || session.user?.name || undefined}
            onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
          />
        </div>
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialSystemPrompt={systemPrompt}
        onSave={(prompt) => { setSystemPrompt(prompt); setSettingsOpen(false); }}
        onProfileUpdate={handleProfileUpdate}
        user={{ ...session.user, name: displayName || session.user?.name }}
      />

      <ConnectorsModal
        isOpen={connectorsOpen}
        onClose={() => setConnectorsOpen(false)}
        onContextUpdate={(ctx) => {
          setConnectorContext(ctx);
          setSystemPrompt(prev => {
            const base = prev.replace(/\n\n---\n## GitHub Context[\s\S]*$/, '');
            return ctx ? `${base}\n\n---\n${ctx}` : base;
          });
        }}
      />

      <AppsModal
        isOpen={appsOpen}
        onClose={() => setAppsOpen(false)}
      />
    </>
  );
}
