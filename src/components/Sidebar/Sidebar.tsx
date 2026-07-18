'use client';

import React, { useState, useRef, useEffect } from 'react';
import styles from './Sidebar.module.css';
import {
  Plus, Search, Pencil, Trash2, Check, X, LogOut, ChevronUp, ChevronDown,
  ChevronRight, FolderOpen, FolderPlus, MessageSquare, MoreHorizontal,
  Settings, User, FolderX, Plug, PanelLeftClose, PanelLeftOpen, Globe
} from 'lucide-react';
import { signOut } from 'next-auth/react';

/* ---- Types ---- */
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

interface SidebarUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface SidebarProps {
  chats: Chat[];
  projects: Project[];
  currentChatId: string | null;
  activeProjectId: string | null;
  onNewChat: (projectId?: string) => void;
  onSelectChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
  onRenameChat: (chatId: string, newTitle: string) => void;
  onMoveChat: (chatId: string, projectId: string | null) => void;
  onCreateProject: (name: string, color: string) => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectProject: (projectId: string | null) => void;
  onOpenSettings: () => void;
  onOpenConnectors: () => void;
  onOpenApps: () => void;
  connectorActive?: boolean;
  user?: SidebarUser;
  isOpen?: boolean;
  onClose?: () => void;
  onToggleSidebar?: () => void;
}

/* ---- Date grouping (for non-project view) ---- */
function groupByDate(chats: Chat[]): Record<string, Chat[]> {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  const lastWeek = new Date(today); lastWeek.setDate(today.getDate() - 7);
  const groups: Record<string, Chat[]> = { Today: [], Yesterday: [], 'Last 7 Days': [], Older: [] };
  chats.forEach(chat => {
    const d = new Date(chat.updatedAt || chat.createdAt);
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (day >= today) groups.Today.push(chat);
    else if (day >= yesterday) groups.Yesterday.push(chat);
    else if (day >= lastWeek) groups['Last 7 Days'].push(chat);
    else groups.Older.push(chat);
  });
  return groups;
}

const PROJECT_COLORS = [
  '#10a37f', '#3b82f6', '#8b5cf6', '#ec4899',
  '#f59e0b', '#ef4444', '#06b6d4', '#84cc16',
];

const LANGUAGES = [
  { code: 'en-US', label: 'English', region: 'United States', flag: '🇺🇸' },
  { code: 'hi-IN', label: 'हिन्दी', region: 'भारत', flag: '🇮🇳' },
  { code: 'fr-FR', label: 'Français', region: 'France', flag: '🇫🇷' },
  { code: 'de-DE', label: 'Deutsch', region: 'Deutschland', flag: '🇩🇪' },
  { code: 'es-ES', label: 'Español', region: 'España', flag: '🇪🇸' },
  { code: 'es-419', label: 'Español', region: 'Latinoamérica', flag: '🌎' },
  { code: 'pt-BR', label: 'Português', region: 'Brasil', flag: '🇧🇷' },
  { code: 'it-IT', label: 'Italiano', region: 'Italia', flag: '🇮🇹' },
  { code: 'ja-JP', label: '日本語', region: '日本', flag: '🇯🇵' },
  { code: 'ko-KR', label: '한국어', region: '대한민국', flag: '🇰🇷' },
  { code: 'zh-CN', label: '中文', region: '简体', flag: '🇨🇳' },
  { code: 'ar-SA', label: 'العربية', region: 'عربي', flag: '🇸🇦' },
  { code: 'ru-RU', label: 'Русский', region: 'Россия', flag: '🇷🇺' },
  { code: 'id-ID', label: 'Indonesia', region: 'Indonesia', flag: '🇮🇩' },
];

/* ---- Chat Item ---- */
interface ChatItemProps {
  chat: Chat;
  isActive: boolean;
  projects: Project[];
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
  onMove: (projectId: string | null) => void;
}

const ChatItem: React.FC<ChatItemProps> = ({ chat, isActive, projects, onSelect, onRename, onDelete, onMove }) => {
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState(chat.title);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const commitRename = () => {
    if (editVal.trim()) onRename(editVal.trim());
    setEditing(false);
  };

  if (editing) {
    return (
      <div className={`${styles.chatLink} ${isActive ? styles.active : ''}`}>
        <input
          className={styles.renameInput}
          value={editVal}
          autoFocus
          onChange={e => setEditVal(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditing(false); }}
        />
        <button className={styles.chatActionBtn} onClick={commitRename}><Check size={12} /></button>
        <button className={styles.chatActionBtn} onClick={() => setEditing(false)}><X size={12} /></button>
      </div>
    );
  }

  return (
    <div className={styles.chatItem} ref={menuRef}>
      <div
        className={`${styles.chatLink} ${isActive ? styles.active : ''}`}
        onClick={onSelect}
      >
        <MessageSquare size={13} className={styles.chatIcon} />
        <span className={styles.chatTitle}>{chat.title}</span>
        <button
          className={styles.chatMenuBtn}
          onClick={e => { e.stopPropagation(); setMenuOpen(p => !p); }}
        >
          <MoreHorizontal size={13} />
        </button>
      </div>

      {menuOpen && (
        <div className={styles.chatMenu}>
          <button className={styles.chatMenuItem} onClick={() => { setEditing(true); setMenuOpen(false); }}>
            <Pencil size={13} /> Rename
          </button>

          {projects.length > 0 && (
            <>
              <div className={styles.chatMenuDivider} />
              <div className={styles.chatMenuLabel}>Move to project</div>
              {projects.map(p => (
                <button
                  key={p._id}
                  className={styles.chatMenuItem}
                  onClick={() => { onMove(p._id); setMenuOpen(false); }}
                >
                  <span className={styles.projectDot} style={{ background: p.color }} />
                  {p.name}
                  {chat.projectId === p._id && <Check size={11} style={{ marginLeft: 'auto' }} />}
                </button>
              ))}
              {chat.projectId && (
                <button className={styles.chatMenuItem} onClick={() => { onMove(null); setMenuOpen(false); }}>
                  <FolderX size={13} /> Remove from project
                </button>
              )}
            </>
          )}

          <div className={styles.chatMenuDivider} />
          <button className={`${styles.chatMenuItem} ${styles.chatMenuItemDanger}`} onClick={() => { onDelete(); setMenuOpen(false); }}>
            <Trash2 size={13} /> Delete
          </button>
        </div>
      )}
    </div>
  );
};

/* ---- Main Sidebar ---- */
const Sidebar: React.FC<SidebarProps> = ({
  chats, projects, currentChatId, activeProjectId,
  onNewChat, onSelectChat, onDeleteChat, onRenameChat, onMoveChat,
  onCreateProject, onRenameProject, onDeleteProject, onSelectProject,
  onOpenSettings, onOpenConnectors, onOpenApps, connectorActive, user,
  isOpen = true, onClose, onToggleSidebar,
}) => {
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Chat[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('chatEraLang') || 'en-US';
    return 'en-US';
  });
  const [projectsCollapsed, setProjectsCollapsed] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectColor, setNewProjectColor] = useState(PROJECT_COLORS[0]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingProjectName, setEditingProjectName] = useState('');
  const userMenuRef = useRef<HTMLDivElement>(null);

  const handleSetLanguage = (code: string) => {
    setSelectedLang(code);
    localStorage.setItem('chatEraLang', code);
    document.documentElement.lang = code;
    setLangMenuOpen(false);
    setUserMenuOpen(false);
  };

  const handleToggleUserMenu = (open: boolean) => {
    setUserMenuOpen(open);
    if (!open) setLangMenuOpen(false);
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    document.documentElement.lang = selectedLang;
  }, [selectedLang]);

  // Debounced server-side search
  useEffect(() => {
    if (!search.trim()) { setSearchResults(null); return; }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/chats?q=${encodeURIComponent(search.trim())}`);
        if (res.ok) setSearchResults(await res.json());
      } catch { /* silent */ } finally {
        setSearchLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const getInitials = (name?: string | null) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  /* Chats to show in main area */
  const visibleChats = searchResults
    ? searchResults
    : activeProjectId
      ? chats.filter(c => c.projectId === activeProjectId)
      : chats.filter(c => !c.projectId);

  const grouped = (!searchResults && !activeProjectId)
    ? groupByDate(visibleChats)
    : { [activeProjectId ? `Project Chats (${visibleChats.length})` : `Results (${visibleChats.length})`]: visibleChats };

  const handleCreateProject = () => {
    if (newProjectName.trim()) {
      onCreateProject(newProjectName.trim(), newProjectColor);
      setNewProjectName('');
      setNewProjectColor(PROJECT_COLORS[0]);
      setCreatingProject(false);
    }
  };

  const handleRenameProject = (id: string) => {
    if (editingProjectName.trim()) {
      onRenameProject(id, editingProjectName.trim());
    }
    setEditingProjectId(null);
  };

  return (
    <>
      {isOpen && onClose && <div className={styles.sidebarOverlay} onClick={onClose} />}
      <div className={`${styles.sidebar} ${!isOpen ? styles.sidebarClosed : ''}`}>
        {onClose && (
          <button className={styles.mobileCloseBtn} onClick={onClose}>
            <X size={18} />
          </button>
        )}
        {/* ChatEra Logo */}
        <div className={styles.logoHeader}>
          <div className={styles.logoTitleBlock}>
            <div className={styles.logoMark}>
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path
                  d="M6 6 h12 a3 3 0 0 1 3 3 v6 a3 3 0 0 1 -3 3 h-8 l-4 4 v-4 a3 3 0 0 1 -3 -3 v-6 a3 3 0 0 1 3 -3 z"
                  fill="var(--logo-bubble-bg)"
                />
                <path
                  d="M12 7.5 Q12 12 16.5 12 Q12 12 12 16.5 Q12 12 7.5 12 Q12 12 12 7.5 Z"
                  fill="var(--logo-star-color)"
                />
              </svg>
            </div>
            <span className={styles.logoText}>ChatEra</span>
          </div>
          <button 
             className={styles.desktopToggleBtn} 
             onClick={onToggleSidebar} 
             title={isOpen ? "Close sidebar" : "Open sidebar"}
             style={{ display: 'flex', color: 'var(--text-secondary)' }}
          >
            {isOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
        </div>

      {/* New Chat */}
      <div className={styles.top}>
        <button className={styles.newChat} onClick={() => onNewChat(activeProjectId || undefined)}>
          <div className={styles.newChatIcon}>
            <Plus size={14} color="white" />
          </div>
          <span>New chat</span>
        </button>

        {/* Search */}
        <div className={styles.searchContainer} onClick={() => { if (!isOpen && onToggleSidebar) onToggleSidebar(); }}>
          <Search size={13} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search conversations..."
            value={search}
            onChange={e => { setSearch(e.target.value); if (!e.target.value.trim()) setSearchResults(null); }}
          />
          {searchLoading && (
            <span className={styles.searchSpinner} />
          )}
          {search && !searchLoading && (
            <button className={styles.searchClear} onClick={() => { setSearch(''); setSearchResults(null); }}>
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.scrollArea}>
        {/* ---- Connectors nav item ---- */}
        <button
          className={`${styles.navEntry} ${connectorActive ? styles.navEntryConnected : ''}`}
          onClick={onOpenConnectors}
        >
          <Plug size={15} />
          <span>Connectors</span>
          {connectorActive && <span className={styles.connectorDot} />}
        </button>

        {/* ---- Apps nav item ---- */}
        <button
          className={styles.navEntry}
          onClick={onOpenApps}
        >
          <Plug size={15} />
          <span>Apps</span>
        </button>

        {/* ---- All Chats nav item ---- */}
        <button
          className={`${styles.navEntry} ${!activeProjectId && !search ? styles.navEntryActive : ''}`}
          onClick={() => { onSelectProject(null); setSearch(''); }}
        >
          <MessageSquare size={15} />
          <span>All Chats</span>
          <span className={styles.navBadge}>{chats.filter(c => !c.projectId).length}</span>
        </button>

        {/* ---- Projects section ---- */}
        <div className={styles.sectionHeader}>
          <button className={styles.sectionTitle} onClick={() => setProjectsCollapsed(p => !p)}>
            {projectsCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
            <span>Projects</span>
          </button>
          <button className={styles.sectionAddBtn} onClick={() => setCreatingProject(true)} title="New project">
            <FolderPlus size={14} />
          </button>
        </div>

        {!projectsCollapsed && (
          <div className={styles.projectsList}>
            {/* Create project inline */}
            {creatingProject && (
              <div className={styles.createProject}>
                <div className={styles.colorPicker}>
                  {PROJECT_COLORS.map(c => (
                    <button
                      key={c}
                      className={`${styles.colorDot} ${newProjectColor === c ? styles.colorDotActive : ''}`}
                      style={{ background: c }}
                      onClick={() => setNewProjectColor(c)}
                    />
                  ))}
                </div>
                <div className={styles.createProjectInput}>
                  <input
                    autoFocus
                    placeholder="Project name..."
                    value={newProjectName}
                    onChange={e => setNewProjectName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleCreateProject();
                      if (e.key === 'Escape') setCreatingProject(false);
                    }}
                    className={styles.inlineInput}
                  />
                  <button className={styles.inlineConfirm} onClick={handleCreateProject}><Check size={13} /></button>
                  <button className={styles.inlineCancel} onClick={() => setCreatingProject(false)}><X size={13} /></button>
                </div>
              </div>
            )}

            {projects.length === 0 && !creatingProject && (
              <div className={styles.emptyProjects}>
                <FolderOpen size={24} />
                <span>No projects yet</span>
                <button onClick={() => setCreatingProject(true)}>Create one →</button>
              </div>
            )}

            {projects.map(project => (
              <div key={project._id} className={styles.projectItem}>
                {editingProjectId === project._id ? (
                  <div className={styles.chatLink}>
                    <input
                      className={styles.renameInput}
                      value={editingProjectName}
                      autoFocus
                      onChange={e => setEditingProjectName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleRenameProject(project._id);
                        if (e.key === 'Escape') setEditingProjectId(null);
                      }}
                    />
                    <button className={styles.chatActionBtn} onClick={() => handleRenameProject(project._id)}><Check size={12} /></button>
                    <button className={styles.chatActionBtn} onClick={() => setEditingProjectId(null)}><X size={12} /></button>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    className={`${styles.projectEntry} ${activeProjectId === project._id ? styles.projectEntryActive : ''}`}
                    onClick={() => onSelectProject(activeProjectId === project._id ? null : project._id)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onSelectProject(activeProjectId === project._id ? null : project._id); }}
                  >
                    <span className={styles.projectDot} style={{ background: project.color }} />
                    <span className={styles.projectName}>{project.name}</span>
                    <span className={styles.navBadge}>{chats.filter(c => c.projectId === project._id).length}</span>
                    <div className={styles.projectActions}>
                      <button
                        className={styles.chatActionBtn}
                        onClick={e => {
                          e.stopPropagation();
                          setEditingProjectId(project._id);
                          setEditingProjectName(project.name);
                        }}
                        title="Rename"
                      >
                        <Pencil size={11} />
                      </button>
                      <button
                        className={styles.chatActionBtn}
                        onClick={e => { e.stopPropagation(); onDeleteProject(project._id); }}
                        title="Delete"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ---- Chat History ---- */}
        <div className={styles.chatsDivider}>
          {activeProjectId ? (
            <div className={styles.sectionLabel}>
              <span style={{ color: projects.find(p => p._id === activeProjectId)?.color }}>
                ● {projects.find(p => p._id === activeProjectId)?.name}
              </span>
              <button className={styles.clearProject} onClick={() => onSelectProject(null)}>
                <X size={11} /> All
              </button>
            </div>
          ) : search ? (
            <div className={styles.sectionLabel}>Search results</div>
          ) : (
            <div className={styles.sectionLabel}>Recent chats</div>
          )}
        </div>

        <div className={styles.chatHistory}>
          {Object.entries(grouped).map(([group, items]) =>
            items.length === 0 ? null : (
              <div key={group} className={styles.historyGroup}>
                {!activeProjectId && !search && (
                  <div className={styles.historyLabel}>{group}</div>
                )}
                {items.map(chat => (
                  <ChatItem
                    key={chat._id}
                    chat={chat}
                    isActive={currentChatId === chat._id}
                    projects={projects}
                    onSelect={() => onSelectChat(chat._id)}
                    onRename={title => onRenameChat(chat._id, title)}
                    onDelete={() => onDeleteChat(chat._id)}
                    onMove={projectId => onMoveChat(chat._id, projectId)}
                  />
                ))}
              </div>
            )
          )}

          {visibleChats.length === 0 && (
            <div className={styles.emptyChats}>
              {search ? 'No conversations found' : activeProjectId ? 'No chats in this project yet' : 'No conversations yet'}
            </div>
          )}
        </div>
      </div>

      {/* ---- Bottom: User Profile ---- */}
      <div className={styles.bottom}>
        <div className={styles.userMenuWrapper} ref={userMenuRef}>
          {userMenuOpen && (
            <div className={styles.userMenu}>
              <div className={styles.userMenuHeader}>
                <div className={styles.userMenuAvatar}>
                  {user?.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={user.image} alt="" />
                    : <span>{getInitials(user?.name || user?.email)}</span>
                  }
                </div>
                <div>
                  <div className={styles.userMenuName}>{user?.name || user?.email?.split('@')[0]}</div>
                  <div className={styles.userMenuEmail}>{user?.email}</div>
                </div>
              </div>
              <div className={styles.userMenuDivider} />
              <button className={styles.userMenuItem} onClick={() => { handleToggleUserMenu(false); onOpenSettings(); }}>
                <Settings size={14} /> Settings
              </button>
              <button className={styles.userMenuItem} onClick={() => { handleToggleUserMenu(false); onOpenSettings(); }}>
                <User size={14} /> My Profile
              </button>

              {/* Language selector */}
              <button
                className={`${styles.userMenuItem} ${styles.userMenuItemLang}`}
                onClick={() => setLangMenuOpen(p => !p)}
              >
                <Globe size={14} />
                <span style={{ flex: 1 }}>Language</span>
                <span className={styles.langBadge}>
                  {LANGUAGES.find(l => l.code === selectedLang)?.flag || '🌐'}
                </span>
                <ChevronRight size={12} style={{ transition: 'transform 0.2s', transform: langMenuOpen ? 'rotate(90deg)' : 'none', flexShrink: 0 }} />
              </button>

              {/* Language flyout */}
              {langMenuOpen && (
                <div className={styles.langFlyout}>
                  {LANGUAGES.map(lang => (
                    <button
                      key={lang.code}
                      className={`${styles.langItem} ${selectedLang === lang.code ? styles.langItemActive : ''}`}
                      onClick={() => handleSetLanguage(lang.code)}
                    >
                      <span className={styles.langFlag}>{lang.flag}</span>
                      <span className={styles.langText}>
                        <span className={styles.langLabel}>{lang.label}</span>
                        <span className={styles.langRegion}>{lang.region}</span>
                      </span>
                      {selectedLang === lang.code && <Check size={12} className={styles.langCheck} />}
                    </button>
                  ))}
                </div>
              )}

              <div className={styles.userMenuDivider} />
              <button className={`${styles.userMenuItem} ${styles.userMenuItemDanger}`} onClick={() => signOut({ callbackUrl: '/login' })}>
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}

          <button
            className={`${styles.userProfile} ${userMenuOpen ? styles.userProfileActive : ''}`}
            onClick={() => handleToggleUserMenu(!userMenuOpen)}
          >
            <div className={styles.userAvatar}>
              {user?.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={user.image} alt={user.name || 'User'} />
                : <span>{getInitials(user?.name || user?.email)}</span>
              }
            </div>
            <div className={styles.userInfo}>
              <div className={styles.userName}>{user?.name || user?.email?.split('@')[0]}</div>
              {user?.name && <div className={styles.userEmail}>{user.email}</div>}
            </div>
            <ChevronUp size={14} className={styles.chevron} style={{ transform: userMenuOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
          </button>
        </div>
      </div>
      </div>
    </>
  );
};

export default Sidebar;
