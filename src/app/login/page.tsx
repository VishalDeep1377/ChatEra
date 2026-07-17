'use client';

import React, { useState, useEffect } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';
import InstallButton from '@/components/InstallButton';

export default function LoginPage() {
  const { status } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'authenticated') {
      router.push('/');
    }
  }, [status, router]);

  const handleGoogleLogin = () => {
    signIn('google', { callbackUrl: '/' });
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || loading) return;
    setLoading(true);
    setError('');
    try {
      const result = await signIn('nodemailer', {
        email,
        callbackUrl: '/',
        redirect: false,
      });
      if (result?.error) {
        setError('Failed to send email. Please check the address and try again.');
      } else {
        setSent(true);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.container}>
        {/* Install App button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
          <InstallButton />
        </div>

        <div className={styles.logoMark}>
          <svg viewBox="0 0 24 24" width="36" height="36">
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
        <h1 className={styles.title}>Welcome to ChatEra</h1>
        <p className={styles.subtitle}>Sign in to start your AI conversation</p>

        <div className={styles.authBox}>
          {/* Google */}
          <button className={styles.googleBtn} onClick={handleGoogleLogin}>
            <svg width="18" height="18" viewBox="0 0 18 18">
              <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
              <path fill="#FBBC05" d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"/>
              <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z"/>
            </svg>
            Continue with Google
          </button>

          <div className={styles.divider}><span>or</span></div>

          {/* Email */}
          {sent ? (
            <div className={styles.sentBox}>
              <div className={styles.sentIcon}>📬</div>
              <h3>Check your email</h3>
              <p>We sent a magic link to <strong>{email}</strong>.<br />Click it to sign in — no password needed.</p>
              <button className={styles.tryAgainBtn} onClick={() => { setSent(false); setEmail(''); }}>
                Use a different email
              </button>
            </div>
          ) : (
            <form className={styles.emailForm} onSubmit={handleEmailLogin}>
              <label className={styles.label}>Email address</label>
              <input
                type="email"
                placeholder="you@example.com"
                className={styles.input}
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
              />
              {error && <div className={styles.error}>{error}</div>}
              <button type="submit" className={styles.emailBtn} disabled={loading || !email}>
                {loading ? (
                  <><span className={styles.spinner} /> Sending link...</>
                ) : (
                  'Continue with Email'
                )}
              </button>
              <p className={styles.hint}>We&apos;ll send you a magic link — no password required.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
