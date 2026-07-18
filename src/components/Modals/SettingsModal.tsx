'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './SettingsModal.module.css';
import {
  X, Sun, Moon, Monitor, LogOut, User, Edit2, Loader2, Check,
  Trash2, ChevronDown, Bell, BellOff, Mic, Globe, Palette, Bot, Activity
} from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSystemPrompt?: string;
  onSave: (systemPrompt: string) => void;
  onProfileUpdate?: (updates: { displayName?: string; nickname?: string; systemPrompt?: string }) => void;
  user?: { name?: string | null; email?: string | null; image?: string | null };
}

const DEFAULT_PROMPT = `You are a helpful, harmless, and honest AI assistant. 
Format your responses using Markdown where appropriate.
Be concise but thorough. If you don't know something, say so clearly.`;

const WORK_OPTIONS = [
  'Student', 'Software Engineering', 'Marketing', 'Design', 'Product Management',
  'Data & Analytics', 'Finance', 'Healthcare', 'Legal', 'Education',
  'Research', 'Operations', 'Sales', 'Customer Support', 'Other'
];

const FONT_OPTIONS = [
  { value: 'default', label: 'Default (Inter)' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Monospace' },
];

const VOICE_STYLES = ['Buttery', 'Airy', 'Mellow', 'Glassy', 'Rounded'];
const VOICE_SPEEDS = ['Slow', 'Normal', 'Fast'];

const LANGUAGES = [
  { code: 'en-US', label: 'English', region: 'United States' },
  { code: 'hi-IN', label: 'हिन्दी', region: 'भारत' },
  { code: 'fr-FR', label: 'Français', region: 'France' },
  { code: 'de-DE', label: 'Deutsch', region: 'Deutschland' },
  { code: 'es-ES', label: 'Español', region: 'España' },
  { code: 'pt-BR', label: 'Português', region: 'Brasil' },
  { code: 'it-IT', label: 'Italiano', region: 'Italia' },
  { code: 'ja-JP', label: '日本語', region: '日本' },
  { code: 'ko-KR', label: '한국어', region: '대한민국' },
  { code: 'zh-CN', label: '中文', region: '简体' },
  { code: 'ar-SA', label: 'العربية', region: 'عربي' },
  { code: 'ru-RU', label: 'Русский', region: 'Россия' },
  { code: 'id-ID', label: 'Indonesia', region: 'Indonesia' },
];

type Tab = 'profile' | 'appearance' | 'voice' | 'notifications' | 'account';
type Theme = 'dark' | 'light' | 'system';
type Motion = 'system' | 'reduced';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'profile',       label: 'Profile',       icon: <User size={15} /> },
  { id: 'appearance',   label: 'Appearance',     icon: <Palette size={15} /> },
  { id: 'voice',        label: 'Voice',          icon: <Mic size={15} /> },
  { id: 'notifications',label: 'Notifications',  icon: <Bell size={15} /> },
  { id: 'account',      label: 'Account',        icon: <Bot size={15} /> },
];

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen, onClose, initialSystemPrompt, onSave, onProfileUpdate, user,
}) => {
  const [tab, setTab]                   = useState<Tab>('profile');
  const [systemPrompt, setSystemPrompt] = useState(initialSystemPrompt || DEFAULT_PROMPT);
  const [theme, setTheme]               = useState<Theme>('dark');
  const [saved, setSaved]               = useState(false);
  const { update } = useSession();

  // Profile
  const [displayName, setDisplayName]   = useState(user?.name || '');
  const [nickname, setNickname]         = useState('');
  const [work, setWork]                 = useState('');
  const [instructions, setInstructions] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName]           = useState(user?.name || '');
  const [isSavingName, setIsSavingName] = useState(false);

  // Appearance
  const [font, setFont]                 = useState('default');
  const [motion, setMotion]             = useState<Motion>('system');

  // Voice
  const [voiceLang, setVoiceLang]       = useState('en-US');
  const [voiceStyle, setVoiceStyle]     = useState('Buttery');
  const [voiceSpeed, setVoiceSpeed]     = useState('Normal');
  const [langOpen, setLangOpen]         = useState(false);
  const langRef                         = useRef<HTMLDivElement>(null);

  // Notifications
  const [notifyOnComplete, setNotifyOnComplete] = useState(false);

  // Account
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting]     = useState(false);

  // Persist prefs
  useEffect(() => {
    if (isOpen) {
      setSystemPrompt(initialSystemPrompt || DEFAULT_PROMPT);
      const t = document.documentElement.getAttribute('data-theme') as Theme || 'dark';
      setTheme(t);
      // Load from localStorage
      setNickname(localStorage.getItem('ce_nickname') || user?.name?.split(' ')[0] || '');
      setWork(localStorage.getItem('ce_work') || '');
      setInstructions(localStorage.getItem('ce_instructions') || '');
      setFont(localStorage.getItem('ce_font') || 'default');
      setMotion((localStorage.getItem('ce_motion') as Motion) || 'system');
      setVoiceLang(localStorage.getItem('chatEraLang') || 'en-US');
      setVoiceStyle(localStorage.getItem('ce_voiceStyle') || 'Buttery');
      setVoiceSpeed(localStorage.getItem('ce_voiceSpeed') || 'Normal');
      setNotifyOnComplete(localStorage.getItem('ce_notify') === 'true');
      setDisplayName(user?.name || '');
      setNewName(user?.name || '');
    }
  }, [isOpen, initialSystemPrompt, user]);

  // Close lang dropdown on outside click
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Apply font
  useEffect(() => {
    const map: Record<string, string> = {
      default: "'Inter', 'Plus Jakarta Sans', sans-serif",
      serif: "'Georgia', serif",
      mono: "'JetBrains Mono', 'Fira Code', monospace",
    };
    document.documentElement.style.setProperty('--font-sans', map[font] || map.default);
    localStorage.setItem('ce_font', font);
  }, [font]);

  // Apply motion
  useEffect(() => {
    document.documentElement.setAttribute('data-motion', motion);
    localStorage.setItem('ce_motion', motion);
  }, [motion]);

  const applyTheme = (t: Theme) => {
    setTheme(t);
    if (t === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  };

  const getInitials = (name?: string | null) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const handleSaveProfile = () => {
    localStorage.setItem('ce_nickname', nickname);
    localStorage.setItem('ce_work', work);
    localStorage.setItem('ce_instructions', instructions);
    // Propagate changes immediately to parent (page.tsx)
    onProfileUpdate?.({
      nickname,
      systemPrompt: instructions.trim() ? instructions : undefined,
    });
    if (instructions.trim()) onSave(instructions);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleUpdateName = async () => {
    if (!newName.trim() || newName.trim() === user?.name) { setIsEditingName(false); return; }
    setIsSavingName(true);
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (res.ok) {
        await update();
        const saved = newName.trim();
        setDisplayName(saved);
        // Propagate immediately so sidebar + greeting update
        onProfileUpdate?.({ displayName: saved });
      }
    } catch (e) { console.error(e); }
    finally { setIsSavingName(false); setIsEditingName(false); }
  };

  const handleDeleteAccount = async () => {
    if (!deleteConfirm) { setDeleteConfirm(true); return; }
    setIsDeleting(true);
    try {
      await fetch('/api/users/profile', { method: 'DELETE' });
      await signOut({ callbackUrl: '/login' });
    } catch (e) { console.error(e); setIsDeleting(false); setDeleteConfirm(false); }
  };

  const handleVoiceLang = (code: string) => {
    setVoiceLang(code);
    localStorage.setItem('chatEraLang', code);
    document.documentElement.lang = code;
    setLangOpen(false);
  };

  const handleVoiceStyle = (s: string) => {
    setVoiceStyle(s);
    localStorage.setItem('ce_voiceStyle', s);
  };

  const handleVoiceSpeed = (s: string) => {
    setVoiceSpeed(s);
    localStorage.setItem('ce_voiceSpeed', s);
  };

  const handleNotify = (v: boolean) => {
    setNotifyOnComplete(v);
    localStorage.setItem('ce_notify', String(v));
    if (v && 'Notification' in window) Notification.requestPermission();
  };

  if (!isOpen) return null;

  const currentLang = LANGUAGES.find(l => l.code === voiceLang);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Settings</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        <div className={styles.layout}>
          {/* Left nav */}
          <nav className={styles.tabs}>
            {TABS.map(t => (
              <button
                key={t.id}
                className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className={styles.content}>

            {/* ===== PROFILE ===== */}
            {tab === 'profile' && (
              <div className={styles.section}>
                <p className={styles.sectionTop}>Profile</p>

                {/* Avatar row */}
                <div className={styles.profileRow}>
                  <span className={styles.profileLabel}>Avatar</span>
                  <div className={styles.avatarCircle}>
                    {user?.image
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={user.image} alt="" />
                      : <span>{getInitials(displayName || user?.email)}</span>
                    }
                  </div>
                </div>
                <div className={styles.profileDivider} />

                {/* Full name */}
                <div className={styles.profileRow}>
                  <span className={styles.profileLabel}>Full name</span>
                  {isEditingName ? (
                    <div className={styles.editNameRow}>
                      <input
                        autoFocus
                        type="text"
                        className={styles.profileInput}
                        value={newName}
                        onChange={e => setNewName(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') handleUpdateName(); if (e.key === 'Escape') setIsEditingName(false); }}
                        disabled={isSavingName}
                        placeholder="Your name"
                      />
                      <button className={styles.saveNameBtn} onClick={handleUpdateName} disabled={isSavingName}>
                        {isSavingName ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
                      </button>
                      <button className={styles.cancelNameBtn} onClick={() => { setIsEditingName(false); setNewName(displayName); }}>
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className={styles.profileValueRow}>
                      <span className={styles.profileValue}>{displayName || user?.email?.split('@')[0] || '—'}</span>
                      <button className={styles.editNameBtn} onClick={() => { setNewName(displayName); setIsEditingName(true); }}>
                        <Edit2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
                <div className={styles.profileDivider} />

                {/* Nickname */}
                <div className={styles.profileRow}>
                  <div>
                    <span className={styles.profileLabel}>What should ChatEra call you?</span>
                  </div>
                  <input
                    className={styles.profileInput}
                    value={nickname}
                    onChange={e => setNickname(e.target.value)}
                    placeholder={user?.name?.split(' ')[0] || 'Nickname'}
                  />
                </div>
                <div className={styles.profileDivider} />

                {/* Work */}
                <div className={styles.profileRow}>
                  <span className={styles.profileLabel}>What best describes your work?</span>
                  <div className={styles.selectWrapper}>
                    <select className={styles.profileSelect} value={work} onChange={e => setWork(e.target.value)}>
                      <option value="">Select…</option>
                      {WORK_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                    <ChevronDown size={14} className={styles.selectArrow} />
                  </div>
                </div>
                <div className={styles.profileDivider} />

                {/* Instructions */}
                <div className={styles.profileColBlock}>
                  <span className={styles.profileLabel}>Instructions for ChatEra</span>
                  <p className={styles.profileHint}>ChatEra will keep these in mind across all chats.</p>
                  <textarea
                    className={styles.textarea}
                    value={instructions}
                    onChange={e => setInstructions(e.target.value)}
                    placeholder="e.g. Always explain things simply. Prefer bullet points over long paragraphs."
                    rows={5}
                  />
                </div>

                <div className={styles.profileSaveRow}>
                  <button className={`${styles.saveBtn} ${saved ? styles.saved : ''}`} onClick={handleSaveProfile}>
                    {saved ? <><Check size={14} /> Saved!</> : 'Save profile'}
                  </button>
                </div>
              </div>
            )}

            {/* ===== APPEARANCE ===== */}
            {tab === 'appearance' && (
              <div className={styles.section}>
                <p className={styles.sectionTop}>Appearance</p>

                <div className={styles.prefRow}>
                  <span className={styles.prefLabel}>Theme</span>
                  <div className={styles.themeOptions}>
                    {([
                      { value: 'system', label: 'System', icon: Monitor },
                      { value: 'light',  label: 'Light',  icon: Sun },
                      { value: 'dark',   label: 'Dark',   icon: Moon },
                    ] as { value: Theme; label: string; icon: any }[]).map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        className={`${styles.themeBtn} ${theme === value ? styles.themeBtnActive : ''}`}
                        onClick={() => applyTheme(value)}
                      >
                        <Icon size={16} /><span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.profileDivider} />

                <div className={styles.prefRow}>
                  <div>
                    <span className={styles.prefLabel}>Chat font</span>
                  </div>
                  <div className={styles.selectWrapper}>
                    <select className={styles.profileSelect} value={font} onChange={e => setFont(e.target.value)}>
                      {FONT_OPTIONS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                    <ChevronDown size={14} className={styles.selectArrow} />
                  </div>
                </div>
                <div className={styles.profileDivider} />

                <div className={styles.prefRow}>
                  <div>
                    <span className={styles.prefLabel}>Motion</span>
                    <p className={styles.profileHint}>Reduce animation in streaming responses and other interface elements.</p>
                  </div>
                  <div className={styles.toggleGroup}>
                    <button
                      className={`${styles.toggleBtn} ${motion === 'system' ? styles.toggleBtnActive : ''}`}
                      onClick={() => setMotion('system')}
                    >System</button>
                    <button
                      className={`${styles.toggleBtn} ${motion === 'reduced' ? styles.toggleBtnActive : ''}`}
                      onClick={() => setMotion('reduced')}
                    >Reduced</button>
                  </div>
                </div>
              </div>
            )}

            {/* ===== VOICE ===== */}
            {tab === 'voice' && (
              <div className={styles.section}>
                <p className={styles.sectionTop}>Voice</p>

                {/* Language */}
                <div className={styles.prefRow}>
                  <span className={styles.prefLabel}>Language</span>
                  <div className={styles.selectWrapper} ref={langRef} style={{ position: 'relative' }}>
                    <button className={styles.profileSelectBtn} onClick={() => setLangOpen(p => !p)}>
                      <Globe size={14} />
                      <span>{currentLang?.label || 'English'}</span>
                      <span className={styles.regionTag}>{currentLang?.region}</span>
                      <ChevronDown size={13} />
                    </button>
                    {langOpen && (
                      <div className={styles.langDropdown}>
                        {LANGUAGES.map(l => (
                          <button
                            key={l.code}
                            className={`${styles.langDropItem} ${voiceLang === l.code ? styles.langDropItemActive : ''}`}
                            onClick={() => handleVoiceLang(l.code)}
                          >
                            <span>{l.label}</span>
                            <span className={styles.regionTag}>{l.region}</span>
                            {voiceLang === l.code && <Check size={12} className={styles.langCheck} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className={styles.profileDivider} />

                {/* Style */}
                <div className={styles.prefRow}>
                  <span className={styles.prefLabel}>Style</span>
                  <div className={styles.selectWrapper}>
                    <select className={styles.profileSelect} value={voiceStyle} onChange={e => handleVoiceStyle(e.target.value)}>
                      {VOICE_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <ChevronDown size={14} className={styles.selectArrow} />
                  </div>
                </div>
                <div className={styles.profileDivider} />

                {/* Speed */}
                <div className={styles.prefRow}>
                  <span className={styles.prefLabel}>Speed</span>
                  <div className={styles.toggleGroup}>
                    {VOICE_SPEEDS.map(s => (
                      <button
                        key={s}
                        className={`${styles.toggleBtn} ${voiceSpeed === s ? styles.toggleBtnActive : ''}`}
                        onClick={() => handleVoiceSpeed(s)}
                      >{s}</button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ===== NOTIFICATIONS ===== */}
            {tab === 'notifications' && (
              <div className={styles.section}>
                <p className={styles.sectionTop}>Notifications</p>

                <div className={styles.notifRow}>
                  <div>
                    <span className={styles.prefLabel}>Response completions</span>
                    <p className={styles.profileHint}>Get notified when ChatEra has finished a response. Useful for long-running tasks.</p>
                  </div>
                  <button
                    className={`${styles.toggle} ${notifyOnComplete ? styles.toggleOn : ''}`}
                    onClick={() => handleNotify(!notifyOnComplete)}
                    aria-label="Toggle response notifications"
                  >
                    <span className={styles.toggleThumb} />
                  </button>
                </div>

                {notifyOnComplete && (
                  <div className={styles.notifInfo}>
                    <Bell size={14} />
                    Notifications enabled. Make sure your browser allows notifications from this site.
                  </div>
                )}
                {!notifyOnComplete && (
                  <div className={styles.notifInfo} style={{ opacity: 0.5 }}>
                    <BellOff size={14} />
                    Notifications are currently disabled.
                  </div>
                )}
              </div>
            )}

            {/* ===== ACCOUNT ===== */}
            {tab === 'account' && (
              <div className={styles.section}>
                <p className={styles.sectionTop}>Account</p>

                <div className={styles.accountCard}>
                  <div className={styles.accountAvatar}>
                    {user?.image
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={user.image} alt="" />
                      : <span>{getInitials(displayName || user?.email)}</span>
                    }
                  </div>
                  <div className={styles.accountInfo}>
                    <div className={styles.accountName}>{displayName || user?.email?.split('@')[0] || 'User'}</div>
                    <div className={styles.accountEmail}>{user?.email}</div>
                  </div>
                </div>

                {/* Custom Instructions (also in account for quick access) */}
                <div className={styles.prefRow} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
                  <span className={styles.prefLabel}>Custom System Prompt</span>
                  <p className={styles.profileHint}>Overrides default AI persona for all conversations.</p>
                  <textarea
                    className={styles.textarea}
                    value={systemPrompt}
                    onChange={e => setSystemPrompt(e.target.value)}
                    placeholder="e.g. You are a senior TypeScript engineer…"
                    rows={5}
                  />
                  <div style={{ display: 'flex', gap: 8, alignSelf: 'flex-end' }}>
                    <button className={styles.cancelBtn} onClick={() => setSystemPrompt(DEFAULT_PROMPT)}>Reset</button>
                    <button className={`${styles.saveBtn} ${saved ? styles.saved : ''}`} onClick={() => { onSave(systemPrompt); onProfileUpdate?.({ systemPrompt }); setSaved(true); setTimeout(() => setSaved(false), 2000); }}>
                      {saved ? 'Saved!' : 'Save'}
                    </button>
                  </div>
                </div>

                <div className={styles.profileDivider} style={{ margin: '16px 0' }} />

                <div className={styles.dangerZone}>
                  <h4 className={styles.dangerTitle}>Session</h4>
                  <button className={styles.signOutBtn} onClick={() => signOut({ callbackUrl: '/login' })}>
                    <LogOut size={15} /> Sign out of ChatEra
                  </button>

                  <h4 className={styles.dangerTitle} style={{ marginTop: 20, color: 'var(--error, #e53e3e)' }}>Danger Zone</h4>
                  <button
                    className={styles.deleteAccountBtn}
                    onClick={handleDeleteAccount}
                    disabled={isDeleting}
                    onMouseLeave={() => setDeleteConfirm(false)}
                  >
                    {isDeleting ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />}
                    {isDeleting ? 'Deleting…' : deleteConfirm ? 'Click again to confirm' : 'Delete my account'}
                  </button>
                  {deleteConfirm && (
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                      This will permanently delete all your chats, projects, and account data.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
