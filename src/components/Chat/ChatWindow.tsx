'use client';
// Force Turbopack rebuild

import React, { useState, useRef, useEffect, useCallback } from 'react';
import styles from './ChatWindow.module.css';
import MarkdownRenderer from './MarkdownRenderer';
import {
  ArrowUp, Plus, Square, Copy, RefreshCw, ThumbsUp, ThumbsDown,
  Check, Sparkles, Menu, X
} from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  image?: string;
}

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (content: string, image?: string, model?: string) => void;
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

function getGreeting(name?: string) {
  const hour = new Date().getHours();
  const time = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
  const first = name?.split(' ')[0];
  return first ? `Good ${time}, ${first}` : `Good ${time}`;
}

const QUICK_PROMPTS = [
  { label: '✍️ Write', prompt: 'Help me write a compelling introduction for a blog post about ' },
  { label: '📖 Explain', prompt: 'Explain this concept to me like I\'m a beginner: ' },
  { label: '💻 Code', prompt: 'Write a clean, well-commented function in Python that ' },
  { label: '🧠 Brainstorm', prompt: 'Give me 10 creative ideas for ' },
];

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
  const [imageData, setImageData] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Smart scroll - only scroll if near bottom
  const handleScroll = useCallback(() => {
    if (!listRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = listRef.current;
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 100;
  }, []);

  useEffect(() => {
    if (isNearBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !imageData) || isLoading) return;
    onSendMessage(trimmed, imageData || undefined, model);
    setInput('');
    setImageData(null);
    setImagePreviewUrl(null);
    isNearBottomRef.current = true;
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopyMessage = async (content: string, index: number) => {
    await navigator.clipboard.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImagePreviewUrl(result);
      // Strip the data URI prefix for the API
      setImageData(result.split(',')[1]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const quickPromptClick = (prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus();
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
              <button
                key={label}
                className={styles.actionBtn}
                onClick={() => quickPromptClick(prompt)}
              >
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
                <div className={styles.aiAvatar}>
                  <Sparkles size={15} />
                </div>
              )}

              <div className={msg.role === 'user' ? styles.userBubble : styles.assistantContent}>
                {/* Image preview (if user sent image) */}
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
                    <MarkdownRenderer
                      content={msg.content}
                      isStreaming={isStreaming && index === messages.length - 1}
                    />
                  </div>
                ) : (
                  <span>{msg.content}</span>
                )}

                {/* Message actions */}
                {msg.role === 'assistant' && (
                  <div className={styles.messageActions}>
                    <button
                      className={`${styles.actionIconBtn} ${copiedIndex === index ? styles.active : ''}`}
                      onClick={() => handleCopyMessage(msg.content, index)}
                      title="Copy"
                    >
                      {copiedIndex === index ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                    {index === messages.length - 1 && !isLoading && (
                      <button
                        className={styles.actionIconBtn}
                        onClick={onRegenerate}
                        title="Regenerate"
                      >
                        <RefreshCw size={14} />
                      </button>
                    )}
                    <button className={styles.actionIconBtn} title="Good response">
                      <ThumbsUp size={14} />
                    </button>
                    <button className={styles.actionIconBtn} title="Bad response">
                      <ThumbsDown size={14} />
                    </button>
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
                {/* Image preview */}
                {imagePreviewUrl && (
                  <div className={styles.imagePreview}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imagePreviewUrl} alt="Preview" className={styles.previewImg} />
                    <button
                      type="button"
                      className={styles.removeImg}
                      onClick={() => { setImageData(null); setImagePreviewUrl(null); }}
                    >
                      <X size={10} />
                    </button>
                  </div>
                )}
                <textarea
                  ref={textareaRef}
                  className={styles.textarea}
                  placeholder="Message ChatBot..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  disabled={isLoading && !isStreaming}
                />
                <div className={styles.inputBottomBar}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleImageUpload}
                  />
                  <button
                    type="button"
                    className={styles.attachBtn}
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach image"
                  >
                    <Plus size={18} />
                  </button>
                  <div className={styles.modelSelector}>
                    <select
                      className={styles.modelSelect}
                      value={model}
                      onChange={e => setModel(e.target.value)}
                    >
                      {MODELS.map(m => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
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
                  disabled={(!input.trim() && !imageData) || isLoading}
                  title="Send"
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </div>
          </form>
          <div className={styles.disclaimer}>
            ChatBot can make mistakes. Consider checking important information.
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
