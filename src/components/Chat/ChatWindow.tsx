'use client';
// Force Turbopack rebuild

import React, { useState, useRef, useEffect, useCallback } from 'react';
import styles from './ChatWindow.module.css';
import MarkdownRenderer from './MarkdownRenderer';
import {
  ArrowUp, Plus, Square, Copy, RefreshCw, ThumbsUp, ThumbsDown,
  Check, Sparkles, Menu, X, Download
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
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const speechStartInputRef = useRef<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);

  // Sync input value to a ref for speech recognition to avoid re-creating the callback on every character
  const inputRef = useRef(input);
  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  // Clean up speech recognition on component unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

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

  const toggleListening = useCallback(() => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Your browser does not support Speech Recognition.');
      return;
    }

    const recognition = new SpeechRecognition();
    
    // Check if device is mobile. Continuous mode can fail or freeze on mobile browsers.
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
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      
      const currentSpeechText = (finalTranscript + interimTranscript).trim();
      const baseText = speechStartInputRef.current;
      setInput(baseText ? `${baseText} ${currentSpeechText}` : currentSpeechText);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error event:', event);
      setIsListening(false);
      
      let message = 'An error occurred during speech recognition.';
      if (event.error === 'not-allowed') {
        message = 'Microphone access denied. Please enable microphone permission in your browser/device settings.';
      } else if (event.error === 'network') {
        message = 'Network error. Speech recognition requires an active internet connection.';
      } else if (event.error === 'no-speech') {
        message = 'No speech detected. Please speak closer to your microphone.';
      } else if (event.error === 'service-not-allowed') {
        message = 'Speech recognition service not allowed on this browser/insecure context.';
      } else if (event.error === 'aborted') {
        return; // Don't show alert if it was aborted by the user
      }
      alert(message);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch (e) {
      console.error('Speech recognition start failed:', e);
      setIsListening(false);
      alert('Failed to start speech recognition: ' + e);
    }
  }, [isListening]);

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
