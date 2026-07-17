'use client';

import React, { useState, useEffect } from 'react';
import styles from './SettingsModal.module.css';
import { X, Save, RotateCcw, Sun, Moon, Monitor, Bot, LogOut, User, Edit2, Loader2, Check, Trash2 } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSystemPrompt?: string;
  onSave: (systemPrompt: string) => void;
  user?: { name?: string | null; email?: string | null; image?: string | null };
}

const DEFAULT_PROMPT = `You are a helpful, harmless, and honest AI assistant. 
Format your responses using Markdown where appropriate.
Be concise but thorough. If you don't know something, say so clearly.`;

type Tab = 'general' | 'instructions' | 'account';
type Theme = 'dark' | 'light' | 'system';

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen, onClose, initialSystemPrompt, onSave, user,
}) => {
  const [tab, setTab] = useState<Tab>('general');
  const [systemPrompt, setSystemPrompt] = useState(initialSystemPrompt || DEFAULT_PROMPT);
  const [theme, setTheme] = useState<Theme>('dark');
  const [saved, setSaved] = useState(false);
  const { update } = useSession();

  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.name || '');
  const [isSavingName, setIsSavingName] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSystemPrompt(initialSystemPrompt || DEFAULT_PROMPT);
      // Read current theme from html attribute
      const current = document.documentElement.getAttribute('data-theme') as Theme || 'dark';
      setTheme(current);
    }
  }, [isOpen, initialSystemPrompt]);

  const applyTheme = (t: Theme) => {
    setTheme(t);
    if (t === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', t);
    }
  };

  const handleSave = () => {
    onSave(systemPrompt);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const getInitials = (name?: string | null) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const handleUpdateName = async () => {
    if (!newName.trim() || newName.trim() === user?.name) {
      setIsEditingName(false);
      return;
    }
    setIsSavingName(true);
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() })
      });
      if (res.ok) {
        await update(); // Force NextAuth to pull fresh name from DB
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSavingName(false);
      setIsEditingName(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteConfirm) { setDeleteConfirm(true); return; }
    setIsDeleting(true);
    try {
      await fetch('/api/users/profile', { method: 'DELETE' });
      await signOut({ callbackUrl: '/login' });
    } catch (e) {
      console.error(e);
      setIsDeleting(false);
      setDeleteConfirm(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Settings</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        <div className={styles.layout}>
          {/* Tabs (left nav) */}
          <nav className={styles.tabs}>
            <button className={`${styles.tab} ${tab === 'general' ? styles.tabActive : ''}`} onClick={() => setTab('general')}>
              <Monitor size={15} /> General
            </button>
            <button className={`${styles.tab} ${tab === 'instructions' ? styles.tabActive : ''}`} onClick={() => setTab('instructions')}>
              <Bot size={15} /> Instructions
            </button>
            <button className={`${styles.tab} ${tab === 'account' ? styles.tabActive : ''}`} onClick={() => setTab('account')}>
              <User size={15} /> Account
            </button>
          </nav>

          {/* Content */}
          <div className={styles.content}>
            {/* ---- General ---- */}
            {tab === 'general' && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Appearance</h3>
                <p className={styles.sectionDesc}>Choose how ChatEra looks on your device.</p>
                <div className={styles.themeOptions}>
                  {([
                    { value: 'light', label: 'Light', icon: Sun },
                    { value: 'dark', label: 'Dark', icon: Moon },
                    { value: 'system', label: 'System', icon: Monitor },
                  ] as { value: Theme; label: string; icon: any }[]).map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      className={`${styles.themeBtn} ${theme === value ? styles.themeBtnActive : ''}`}
                      onClick={() => applyTheme(value)}
                    >
                      <Icon size={18} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ---- Instructions ---- */}
            {tab === 'instructions' && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Custom Instructions</h3>
                <p className={styles.sectionDesc}>
                  Set a system prompt to give the AI a custom persona, constraints, or domain expertise. Applies to all new conversations.
                </p>
                <textarea
                  className={styles.textarea}
                  value={systemPrompt}
                  onChange={e => setSystemPrompt(e.target.value)}
                  placeholder="e.g. You are a senior TypeScript engineer who writes clean, documented, production-ready code."
                  rows={8}
                />
                <div className={styles.textareaFooter}>
                  <span className={styles.charCount}>{systemPrompt.length} characters</span>
                  <button className={styles.resetBtn} onClick={() => setSystemPrompt(DEFAULT_PROMPT)}>
                    <RotateCcw size={13} /> Reset
                  </button>
                </div>
              </div>
            )}

            {/* ---- Account ---- */}
            {tab === 'account' && (
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Account</h3>
                <div className={styles.accountCard}>
                  <div className={styles.accountAvatar}>
                    {user?.image
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={user.image} alt="" />
                      : <span>{getInitials(user?.name || user?.email)}</span>
                    }
                  </div>
                  <div className={styles.accountInfo}>
                    {isEditingName ? (
                      <div className={styles.editNameRow}>
                        <input
                          autoFocus
                          type="text"
                          className={styles.editNameInput}
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleUpdateName(); if (e.key === 'Escape') setIsEditingName(false); }}
                          disabled={isSavingName}
                        />
                        <button className={styles.saveNameBtn} onClick={handleUpdateName} disabled={isSavingName}>
                          {isSavingName ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
                        </button>
                        <button className={styles.cancelNameBtn} onClick={() => { setIsEditingName(false); setNewName(user?.name || ''); }} disabled={isSavingName}>
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className={styles.accountNameRow}>
                        <div className={styles.accountName}>{user?.name || 'User'}</div>
                        <button className={styles.editNameBtn} onClick={() => { setNewName(user?.name || ''); setIsEditingName(true); }}>
                          <Edit2 size={13} />
                        </button>
                      </div>
                    )}
                    <div className={styles.accountEmail}>{user?.email}</div>
                  </div>
                </div>

                <div className={styles.dangerZone}>
                  <h4 className={styles.dangerTitle}>Session</h4>
                  <button
                    className={styles.signOutBtn}
                    onClick={() => signOut({ callbackUrl: '/login' })}
                  >
                    <LogOut size={15} />
                    Sign out of ChatEra
                  </button>

                  <h4 className={styles.dangerTitle} style={{ marginTop: 20, color: 'var(--error, #e53e3e)' }}>Danger Zone</h4>
                  <button
                    className={styles.deleteAccountBtn}
                    onClick={handleDeleteAccount}
                    disabled={isDeleting}
                    onMouseLeave={() => setDeleteConfirm(false)}
                  >
                    {isDeleting ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />}
                    {isDeleting ? 'Deleting...' : deleteConfirm ? 'Click again to confirm' : 'Delete my account'}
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

        {/* Footer (only show Save on instructions tab) */}
        {tab === 'instructions' && (
          <div className={styles.footer}>
            <button className={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button className={`${styles.saveBtn} ${saved ? styles.saved : ''}`} onClick={handleSave}>
              <Save size={14} />
              {saved ? 'Saved!' : 'Save changes'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsModal;
