'use client';

import React, { useState, useEffect } from 'react';
import styles from './ConnectorsModal.module.css';
import {
  X, GitBranch, Check, Loader2, AlertCircle,
  Folder, FileCode, RefreshCw, Plug, ChevronRight,
  Search,
} from 'lucide-react';



interface ConnectorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContextUpdate: (context: string) => void;
}

interface GithubConfig {
  token: string;
  username: string;
  selectedRepo: string;
  selectedFiles: string[];
}

interface Repo { name: string; full_name: string; description: string; private: boolean; language: string; }
interface RepoFile { path: string; type: string; }

type Connector = 'github';



const ConnectorsModal: React.FC<ConnectorsModalProps> = ({ isOpen, onClose, onContextUpdate }) => {
  const [active, setActive] = useState<Connector>('github');

  // GitHub state
  const [ghToken, setGhToken] = useState('');
  const [ghUsername, setGhUsername] = useState('');
  const [ghStatus, setGhStatus] = useState<'idle' | 'loading' | 'connected' | 'error'>('idle');
  const [ghError, setGhError] = useState('');
  const [repos, setRepos] = useState<Repo[]>([]);
  const [repoSearch, setRepoSearch] = useState('');
  const [selectedRepo, setSelectedRepo] = useState('');
  const [repoFiles, setRepoFiles] = useState<RepoFile[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [fileSearch, setFileSearch] = useState('');
  const [loadingContext, setLoadingContext] = useState(false);

  // Fetch repos using the stored token
  const fetchRepos = async (token: string) => {
    setLoadingRepos(true);
    try {
      const repoRes = await fetch(`https://api.github.com/user/repos?per_page=100&sort=updated`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const repoData = await repoRes.json();
      setRepos(Array.isArray(repoData) ? repoData : []);
    } catch { /* silent */ }
    setLoadingRepos(false);
  };

  // Load saved config from localStorage and auto-fetch repos
  useEffect(() => {
    if (isOpen) {
      const saved = localStorage.getItem('connector_github');
      if (saved) {
        const cfg: GithubConfig = JSON.parse(saved);
        const token = cfg.token || '';
        setGhToken(token);
        setGhUsername(cfg.username || '');
        setSelectedRepo(cfg.selectedRepo || '');
        setSelectedFiles(cfg.selectedFiles || []);
        if (token) {
          setGhStatus('connected');
          fetchRepos(token); // ← auto-fetch repos on reopen
        }
      }
    }
  }, [isOpen]);

  const handleGithubConnect = async () => {
    if (!ghToken.trim()) { setGhError('Please enter a Personal Access Token'); return; }
    setGhStatus('loading');
    setGhError('');
    try {
      const res = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${ghToken}`, 'X-GitHub-Api-Version': '2022-11-28' },
      });
      if (!res.ok) throw new Error('Invalid token or insufficient permissions');
      const user = await res.json();
      setGhUsername(user.login);
      setGhStatus('connected');
      await fetchRepos(ghToken);
      localStorage.setItem('connector_github', JSON.stringify({ token: ghToken, username: user.login, selectedRepo, selectedFiles }));
    } catch (err: any) {
      setGhStatus('error');
      setGhError(err.message || 'Connection failed');
    }
  };

  const handleDisconnect = () => {
    localStorage.removeItem('connector_github');
    setGhStatus('idle');
    setGhToken('');
    setGhUsername('');
    setRepos([]);
    setSelectedRepo('');
    setRepoFiles([]);
    setSelectedFiles([]);
    onContextUpdate('');
  };

  const handleSelectRepo = async (repoFullName: string) => {
    setSelectedRepo(repoFullName);
    setSelectedFiles([]);
    setLoadingFiles(true);
    try {
      const res = await fetch(`https://api.github.com/repos/${repoFullName}/git/trees/HEAD?recursive=1`, {
        headers: { Authorization: `Bearer ${ghToken}` },
      });
      const data = await res.json();
      const files = (data.tree || []).filter((f: any) => f.type === 'blob').map((f: any) => ({ path: f.path, type: 'file' }));
      setRepoFiles(files);
    } catch {
      setRepoFiles([]);
    } finally {
      setLoadingFiles(false);
    }
  };

  const toggleFile = (path: string) => {
    setSelectedFiles(prev =>
      prev.includes(path) ? prev.filter(f => f !== path) : [...prev, path]
    );
  };

  const handleInjectContext = async () => {
    if (!selectedRepo || selectedFiles.length === 0) return;
    setLoadingContext(true);
    let context = `## GitHub Context\n**Repository:** ${selectedRepo}\n\n`;

    for (const filePath of selectedFiles.slice(0, 5)) { // max 5 files
      try {
        const res = await fetch(`https://api.github.com/repos/${selectedRepo}/contents/${filePath}`, {
          headers: { Authorization: `Bearer ${ghToken}` },
        });
        const data = await res.json();
        if (data.encoding === 'base64') {
          const content = atob(data.content.replace(/\n/g, ''));
          const ext = filePath.split('.').pop() || '';
          context += `### \`${filePath}\`\n\`\`\`${ext}\n${content.slice(0, 3000)}\n\`\`\`\n\n`;
        }
      } catch { /* skip */ }
    }

    // Save config
    localStorage.setItem('connector_github', JSON.stringify({ token: ghToken, username: ghUsername, selectedRepo, selectedFiles }));
    onContextUpdate(context);
    setLoadingContext(false);
    onClose();
  };

  const filteredRepos = repos.filter(r => r.name.toLowerCase().includes(repoSearch.toLowerCase()));
  const filteredFiles = repoFiles.filter(f => f.path.toLowerCase().includes(fileSearch.toLowerCase()));

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Connectors</h2>
            <p className={styles.subtitle}>Connect external tools to give the AI context from your data</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        <div className={styles.layout}>
          {/* Left nav */}
          <nav className={styles.nav}>
            <div className={styles.navSection}>Not connected</div>

            <button
              className={`${styles.navItem} ${active === 'github' ? styles.navItemActive : ''}`}
              onClick={() => setActive('github')}
            >
              <div className={styles.navIcon} style={{ background: '#24292f' }}>
                <GitBranch size={16} color="white" />
              </div>
              <div className={styles.navItemInfo}>
                <div className={styles.navItemName}>GitHub</div>
                {ghStatus === 'connected' && <div className={styles.navItemSub}>{ghUsername}</div>}
              </div>
              {ghStatus === 'connected' && <div className={styles.connectedDot} />}
              <ChevronRight size={13} className={styles.navChevron} />
            </button>

          </nav>


          {/* Content */}
          <div className={styles.content}>
            {/* ---- GitHub ---- */}
            {active === 'github' && (
              <div className={styles.connectorContent}>
                <div className={styles.connectorHeader}>
                  <div className={styles.connectorIcon} style={{ background: '#24292f' }}>
                    <GitBranch size={28} color="white" />
                  </div>
                  <div>
                    <h3 className={styles.connectorName}>GitHub Integration</h3>
                    <p className={styles.connectorDesc}>
                      Inject code from your repositories directly into conversations
                    </p>
                  </div>
                </div>

                {/* Benefits */}
                <div className={styles.benefits}>
                  {[
                    '📋 Paste real code files for review & debugging',
                    '🔍 Ask about your actual project architecture',
                    '🐛 Get bug fixes with full file context',
                    '📚 Generate docs for your specific codebase',
                  ].map(b => (
                    <div key={b} className={styles.benefit}>{b}</div>
                  ))}
                </div>

                {ghStatus !== 'connected' ? (
                  /* Connect form */
                  <div className={styles.connectForm}>
                    <label className={styles.formLabel}>
                      Personal Access Token
                      <a
                        href="https://github.com/settings/tokens/new?scopes=repo,read:user"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.formLink}
                      >
                        Generate token ↗
                      </a>
                    </label>
                    <input
                      type="password"
                      placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                      value={ghToken}
                      onChange={e => setGhToken(e.target.value)}
                      className={styles.formInput}
                      onKeyDown={e => e.key === 'Enter' && handleGithubConnect()}
                    />
                    <p className={styles.formHint}>
                      Requires <code>repo</code> and <code>read:user</code> scopes. Token stays in your browser only.
                    </p>
                    {ghError && (
                      <div className={styles.errorBox}>
                        <AlertCircle size={14} /> {ghError}
                      </div>
                    )}
                    <button
                      className={styles.connectBtn}
                      onClick={handleGithubConnect}
                      disabled={ghStatus === 'loading'}
                    >
                      {ghStatus === 'loading' ? <><Loader2 size={15} className={styles.spin} /> Connecting...</> : <><Plug size={15} /> Connect GitHub</>}
                    </button>
                  </div>
                ) : (
                  /* Connected state */
                  <div className={styles.connectedState}>
                    <div className={styles.connectedBadge}>
                      <Check size={13} /> Connected as <strong>{ghUsername}</strong>
                      <button className={styles.disconnectBtn} onClick={handleDisconnect}>Disconnect</button>
                    </div>

                    {/* Repo picker */}
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Select Repository</label>
                      <div className={styles.searchBox}>
                        <Search size={13} className={styles.searchIcon} />
                        <input
                          placeholder="Search repos..."
                          value={repoSearch}
                          onChange={e => setRepoSearch(e.target.value)}
                          className={styles.searchInput}
                        />
                      </div>
                      <div className={styles.repoList}>
                        {loadingRepos && (
                          <div className={styles.loading} style={{ padding: 12 }}>
                            <Loader2 size={14} className={styles.spin} /> Loading repositories...
                          </div>
                        )}
                        {!loadingRepos && filteredRepos.length === 0 && (
                          <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                            No repositories found
                          </div>
                        )}
                        {!loadingRepos && filteredRepos.map(repo => (
                          <button
                            key={repo.full_name}
                            className={`${styles.repoItem} ${selectedRepo === repo.full_name ? styles.repoItemActive : ''}`}
                            onClick={() => handleSelectRepo(repo.full_name)}
                          >
                            <Folder size={14} style={{ flexShrink: 0 }} />
                            <div className={styles.repoInfo}>
                              <span className={styles.repoName}>{repo.name}</span>
                              {repo.language && <span className={styles.repoLang}>{repo.language}</span>}
                            </div>
                            {repo.private && <span className={styles.privateBadge}>Private</span>}
                            {selectedRepo === repo.full_name && <Check size={13} className={styles.repoCheck} />}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* File picker */}
                    {selectedRepo && (
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>
                          Select Files to Inject <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}>(max 5)</span>
                        </label>
                        {loadingFiles ? (
                          <div className={styles.loading}><Loader2 size={16} className={styles.spin} /> Loading files...</div>
                        ) : (
                          <>
                            <div className={styles.searchBox}>
                              <Search size={13} className={styles.searchIcon} />
                              <input
                                placeholder="Search files..."
                                value={fileSearch}
                                onChange={e => setFileSearch(e.target.value)}
                                className={styles.searchInput}
                              />
                            </div>
                            <div className={styles.fileList}>
                              {filteredFiles.slice(0, 100).map(file => (
                                <label key={file.path} className={`${styles.fileItem} ${selectedFiles.includes(file.path) ? styles.fileItemSelected : ''}`}>
                                  <input
                                    type="checkbox"
                                    checked={selectedFiles.includes(file.path)}
                                    onChange={() => toggleFile(file.path)}
                                    disabled={!selectedFiles.includes(file.path) && selectedFiles.length >= 5}
                                    className={styles.fileCheckbox}
                                  />
                                  <FileCode size={13} style={{ flexShrink: 0, color: 'var(--text-tertiary)' }} />
                                  <span className={styles.filePath}>{file.path}</span>
                                </label>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {selectedFiles.length > 0 && (
                      <button
                        className={styles.injectBtn}
                        onClick={handleInjectContext}
                        disabled={loadingContext}
                      >
                        {loadingContext
                          ? <><Loader2 size={15} className={styles.spin} /> Fetching files...</>
                          : <><RefreshCw size={15} /> Inject {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} into chat</>
                        }
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}



          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnectorsModal;
