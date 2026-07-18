'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import styles from './ChatWindow.module.css';
import MarkdownRenderer from './MarkdownRenderer';
import {
  ArrowUp, Plus, Square, Copy, RefreshCw, ThumbsUp, ThumbsDown,
  Check, Sparkles, Menu, X, Download, FileText, Image, FileSpreadsheet,
  LayoutTemplate, ChevronRight
} from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  image?: string;
}

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (content: string, image?: string, model?: string, pdfUri?: string, pdfMimeType?: string, fileContext?: string) => void;
  onRegenerate: () => void;
  isLoading: boolean;
  isStreaming?: boolean;
  userName?: string;
  onToggleSidebar?: () => void;
}

const MODELS = [
  { value: 'gemini-flash-latest', label: 'Gemini Flash ⚡' },
  { value: 'gemini-flash-lite-latest', label: 'Gemini Flash Lite' },
  { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash ✨' },
  { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro 🧠' },
];

const TEMPLATES = [
  { icon: '✍️', label: 'Blog Post', prompt: 'Write a compelling, SEO-friendly blog post about: ' },
  { icon: '📧', label: 'Email Draft', prompt: 'Write a professional email for the following situation: ' },
  { icon: '🔍', label: 'Code Review', prompt: 'Review this code for bugs, performance and best practices:\n\n```\n\n```' },
  { icon: '📋', label: 'Summary', prompt: 'Summarize the following text in clear bullet points:\n\n' },
  { icon: '💡', label: 'Brainstorm', prompt: 'Give me 10 creative ideas for: ' },
  { icon: '🐛', label: 'Debug Help', prompt: 'Help me debug this error:\n\n```\n\n```\n\nContext: ' },
  { icon: '📊', label: 'Data Analysis', prompt: 'Analyze this data and give me key insights:\n\n' },
  { icon: '📝', label: 'Meeting Notes', prompt: 'Turn these rough meeting notes into a clear, structured summary:\n\n' },
];

function getGreeting(name?: string) {
  const hour = new Date().getHours();
  const time = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
  const first = name?.split(' ')[0];
  return first ? `Good ${time}, ${first}` : `Good ${time}`;
}

const QUICK_PROMPTS = [
  { label: '✍️ Write', prompt: 'Help me write a compelling introduction for a blog post about ' },
  { label: '📖 Explain', prompt: "Explain this concept to me like I'm a beginner: " },
  { label: '💻 Code', prompt: 'Write a clean, well-commented function in Python that ' },
  { label: '🧠 Brainstorm', prompt: 'Give me 10 creative ideas for ' },
];

type AttachedFile = {
  type: 'image';
  data: string;
  previewUrl: string;
  name: string;
} | {
  type: 'pdf';
  fileUri: string;
  mimeType: string;
  name: string;
  size: number;
} | {
  type: 'text';
  content: string;
  name: string;
  size: number;
};

const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  onSendMessage,
  onRegenerate,
  isLoading,
  isStreaming,
  userName,
  onToggleSidebar,
}) => {
  const [input, setInput] = useState('');
  const [model, setModel] = useState(MODELS[0].value);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const recognitionRef = useRef<any>(null);
  const speechStartInputRef = useRef<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const plusMenuRef = useRef<HTMLDivElement>(null);

  const inputRef = useRef(input);
  useEffect(() => { inputRef.current = input; }, [input]);

  // Close plus menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setPlusMenuOpen(false);
        setShowTemplates(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    return () => { if (recognitionRef.current) recognitionRef.current.abort(); };
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleScroll = useCallback(() => {
    if (!listRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = listRef.current;
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 100;
  }, []);

  useEffect(() => {
    if (isNearBottomRef.current) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !attachedFile) || isLoading) return;

    let pdfUri: string | undefined;
    let pdfMimeType: string | undefined;
    let fileContext: string | undefined;
    let imageData: string | undefined;

    if (attachedFile) {
      if (attachedFile.type === 'image') {
        imageData = attachedFile.data;
      } else if (attachedFile.type === 'pdf') {
        pdfUri = attachedFile.fileUri;
        pdfMimeType = attachedFile.mimeType;
      } else if (attachedFile.type === 'text') {
        fileContext = attachedFile.content;
      }
    }

    onSendMessage(trimmed, imageData, model, pdfUri, pdfMimeType, fileContext);
    setInput('');
    setAttachedFile(null);
    setUploadError('');
    isNearBottomRef.current = true;
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const handleCopyMessage = async (content: string, index: number) => {
    await navigator.clipboard.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Image upload handler
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setAttachedFile({ type: 'image', data: result.split(',')[1], previewUrl: result, name: file.name });
      setUploadError('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    setPlusMenuOpen(false);
  };

  // PDF / text file upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fileType: 'pdf' | 'text') => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setPlusMenuOpen(false);
    setUploadingFile(true);
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload-pdf', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Upload failed');

      if (data.type === 'pdf') {
        setAttachedFile({ type: 'pdf', fileUri: data.fileUri, mimeType: data.mimeType, name: data.name, size: data.size });
      } else {
        setAttachedFile({ type: 'text', content: data.content, name: data.name, size: data.size });
      }
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed. Please try again.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleTemplateSelect = (prompt: string) => {
    setInput(prompt);
    setShowTemplates(false);
    setPlusMenuOpen(false);
    textareaRef.current?.focus();
  };

  const quickPromptClick = (prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus();
  };

  const toggleListening = useCallback(() => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { alert('Your browser does not support Speech Recognition.'); return; }

    const recognition = new SpeechRecognition();
    const isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    recognition.continuous = !isMobile;
    recognition.interimResults = true;
    recognition.lang = typeof navigator !== 'undefined' ? (navigator.language || 'en-US') : 'en-US';
    speechStartInputRef.current = inputRef.current;

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = 0; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += transcript;
        else interimTranscript += transcript;
      }
      const currentSpeechText = (finalTranscript + interimTranscript).trim();
      const baseText = speechStartInputRef.current;
      setInput(baseText ? `${baseText} ${currentSpeechText}` : currentSpeechText);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error === 'aborted') return;
      let message = 'An error occurred during speech recognition.';
      if (event.error === 'not-allowed') message = 'Microphone access denied.';
      else if (event.error === 'network') message = 'Network error during speech recognition.';
      else if (event.error === 'no-speech') message = 'No speech detected.';
      alert(message);
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch (e) {
      setIsListening(false);
    }
  }, [isListening]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <div className={styles.container}>
      {/* Mobile top bar */}
      <div className={styles.topBar}>
        <button className={styles.menuBtn} onClick={onToggleSidebar}>
          <Menu size={20} />
        </button>
        <span className={styles.topBarTitle}>ChatEra</span>
        <div style={{ width: 32 }} />
      </div>

      {/* Empty state */}
      {messages.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.greetingWrap}>
            <div className={styles.greeting}>{getGreeting(userName)}</div>
            <div className={styles.greetingSubtitle}>ChatEra — Where every conversation counts</div>
          </div>
          <div className={styles.quickActions}>
            {QUICK_PROMPTS.map(({ label, prompt }) => (
              <button key={label} className={styles.actionBtn} onClick={() => quickPromptClick(prompt)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className={styles.messageList} ref={listRef} onScroll={handleScroll}>
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`${styles.messageWrapper} ${msg.role === 'user' ? styles.user : styles.assistant}`}
            >
              {msg.role === 'assistant' && (
                <div className={styles.aiAvatar}><Sparkles size={15} /></div>
              )}

              <div className={msg.role === 'user' ? styles.userBubble : styles.assistantContent}>
                {msg.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`data:image/jpeg;base64,${msg.image}`}
                    alt="Uploaded"
                    style={{ maxWidth: 280, borderRadius: 12, marginBottom: 8, display: 'block', border: '1px solid var(--border)' }}
                  />
                )}

                {msg.role === 'assistant' ? (
                  <div className={styles.assistantCard}>
                    <MarkdownRenderer content={msg.content} isStreaming={isStreaming && index === messages.length - 1} />
                  </div>
                ) : (
                  <span>{msg.content}</span>
                )}

                {msg.role === 'assistant' && (
                  <div className={styles.messageActions}>
                    <button
                      className={`${styles.actionIconBtn} ${copiedIndex === index ? styles.active : ''}`}
                      onClick={() => handleCopyMessage(msg.content, index)}
                      title="Copy"
                    >
                      {copiedIndex === index ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                    <button
                      className={styles.actionIconBtn}
                      onClick={() => {
                        import('jspdf').then(({ jsPDF }) => {
                          const doc = new jsPDF();
                          const splitText = doc.splitTextToSize(msg.content.replace(/[*#_`]/g, ''), 180);
                          doc.setFont("helvetica", "normal");
                          doc.setFontSize(12);
                          let y = 15;
                          for (let i = 0; i < splitText.length; i++) {
                            if (y > 280) { doc.addPage(); y = 15; }
                            doc.text(splitText[i], 15, y);
                            y += 7;
                          }
                          doc.save('ChatEra-Response.pdf');
                        });
                      }}
                      title="Export as PDF"
                    >
                      <Download size={14} />
                    </button>
                    {index === messages.length - 1 && !isLoading && (
                      <button className={styles.actionIconBtn} onClick={onRegenerate} title="Regenerate">
                        <RefreshCw size={14} />
                      </button>
                    )}
                    <button className={styles.actionIconBtn} title="Good response"><ThumbsUp size={14} /></button>
                    <button className={styles.actionIconBtn} title="Bad response"><ThumbsDown size={14} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Input Area */}
      <div className={styles.inputArea}>
        <div className={styles.inputWrapper}>
          <form onSubmit={handleSubmit}>
            <div className={styles.inputContainer}>
              <div className={styles.inputLeft}>

                {/* Attached File Preview */}
                {attachedFile && (
                  <div className={styles.filePreviewRow}>
                    {attachedFile.type === 'image' ? (
                      <div className={styles.imagePreview}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={attachedFile.previewUrl} alt="Preview" className={styles.previewImg} />
                        <button type="button" className={styles.removeImg} onClick={() => setAttachedFile(null)}>
                          <X size={10} />
                        </button>
                      </div>
                    ) : (
                      <div className={styles.fileChip}>
                        <span className={styles.fileChipIcon}>
                          {attachedFile.type === 'pdf' ? '📄' : '📃'}
                        </span>
                        <span className={styles.fileChipName}>{attachedFile.name}</span>
                        <span className={styles.fileChipSize}>{formatFileSize(attachedFile.size)}</span>
                        <button type="button" className={styles.fileChipRemove} onClick={() => setAttachedFile(null)}>
                          <X size={10} />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Upload Error */}
                {uploadError && (
                  <div className={styles.uploadError}>⚠️ {uploadError}</div>
                )}

                {/* Uploading state */}
                {uploadingFile && (
                  <div className={styles.uploadingIndicator}>
                    <span className={styles.uploadSpinner} />
                    Uploading file...
                  </div>
                )}

                <textarea
                  ref={textareaRef}
                  className={styles.textarea}
                  placeholder={attachedFile ? `Ask about ${attachedFile.name}...` : "Message ChatEra..."}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  disabled={isLoading && !isStreaming}
                />

                <div className={styles.inputBottomBar}>
                  {/* Hidden file inputs */}
                  <input ref={imageInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                  <input ref={pdfInputRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={(e) => handleFileUpload(e, 'pdf')} />
                  <input ref={textInputRef} type="file" accept=".txt,.csv,.md" style={{ display: 'none' }} onChange={(e) => handleFileUpload(e, 'text')} />

                  {/* + Menu */}
                  <div className={styles.plusMenuWrapper} ref={plusMenuRef}>
                    {plusMenuOpen && !showTemplates && (
                      <div className={styles.plusMenu}>
                        <button className={styles.plusMenuItem} onClick={() => { imageInputRef.current?.click(); }}>
                          <Image size={16} className={styles.plusMenuIcon} />
                          <div className={styles.plusMenuText}>
                            <span className={styles.plusMenuLabel}>Add Photo or Image</span>
                            <span className={styles.plusMenuDesc}>Upload from computer</span>
                          </div>
                        </button>
                        <button className={styles.plusMenuItem} onClick={() => { pdfInputRef.current?.click(); }}>
                          <FileText size={16} className={styles.plusMenuIcon} />
                          <div className={styles.plusMenuText}>
                            <span className={styles.plusMenuLabel}>Upload PDF</span>
                            <span className={styles.plusMenuDesc}>Ask questions about a document</span>
                          </div>
                        </button>
                        <button className={styles.plusMenuItem} onClick={() => { textInputRef.current?.click(); }}>
                          <FileSpreadsheet size={16} className={styles.plusMenuIcon} />
                          <div className={styles.plusMenuText}>
                            <span className={styles.plusMenuLabel}>Upload CSV / Text</span>
                            <span className={styles.plusMenuDesc}>Analyze data or text files</span>
                          </div>
                        </button>
                        <div className={styles.plusMenuDivider} />
                        <button className={styles.plusMenuItem} onClick={() => setShowTemplates(true)}>
                          <LayoutTemplate size={16} className={styles.plusMenuIcon} />
                          <div className={styles.plusMenuText}>
                            <span className={styles.plusMenuLabel}>Use a Template</span>
                            <span className={styles.plusMenuDesc}>Quick-start with a prompt</span>
                          </div>
                          <ChevronRight size={14} className={styles.plusMenuArrow} />
                        </button>
                      </div>
                    )}

                    {/* Templates Sub-menu */}
                    {plusMenuOpen && showTemplates && (
                      <div className={styles.plusMenu}>
                        <button className={styles.plusMenuBack} onClick={() => setShowTemplates(false)}>
                          ← Back
                        </button>
                        <div className={styles.plusMenuDivider} />
                        {TEMPLATES.map((t) => (
                          <button key={t.label} className={styles.plusMenuItem} onClick={() => handleTemplateSelect(t.prompt)}>
                            <span style={{ fontSize: 16 }}>{t.icon}</span>
                            <div className={styles.plusMenuText}>
                              <span className={styles.plusMenuLabel}>{t.label}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      className={`${styles.attachBtn} ${plusMenuOpen ? styles.plusBtnActive : ''}`}
                      onClick={() => { setPlusMenuOpen(p => !p); setShowTemplates(false); }}
                      title="More options"
                    >
                      <Plus size={18} style={{ transition: 'transform 0.2s', transform: plusMenuOpen ? 'rotate(45deg)' : 'none' }} />
                    </button>
                  </div>

                  {/* Voice dictation */}
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`${styles.attachBtn} ${isListening ? styles.activeMicBtn : ''}`}
                    title={isListening ? "Stop listening" : "Dictate"}
                  >
                    {isListening ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                    )}
                  </button>

                  <div className={styles.modelSelector}>
                    <select className={styles.modelSelect} value={model} onChange={e => setModel(e.target.value)}>
                      {MODELS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {isLoading && isStreaming ? (
                <button type="button" className={styles.stopBtn} title="Stop generating">
                  <Square size={14} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="submit"
                  className={styles.sendBtn}
                  disabled={(!input.trim() && !attachedFile) || isLoading}
                  title="Send"
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </div>
          </form>
          <div className={styles.disclaimer}>
            ChatEra can make mistakes. Consider checking important information.
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
