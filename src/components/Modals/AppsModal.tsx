'use client';

import React from 'react';
import styles from './AppsModal.module.css';
import { X, ExternalLink } from 'lucide-react';

interface AppsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const apps = [
  {
    name: 'Code to Career',
    description: 'Master coding interviews and build your professional portfolio with AI-guided paths.',
    url: 'https://code-to-carrer.vercel.app/',
    image: '/image.png',
    color: 'linear-gradient(135deg, #6366f1, #a855f7)'
  },
  {
    name: 'AI Fitness',
    description: 'Your personal AI trainer for body and mind wellness, with customized workout plans.',
    url: 'https://bodymind-ai.netlify.app/',
    image: '/image1.png',
    color: 'linear-gradient(135deg, #ec4899, #f43f5e)'
  }
];

const AppsModal: React.FC<AppsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>ChatEra Apps</h2>
            <p className={styles.subtitle}>Supercharge your workflow with our integrated ecosystem</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.grid}>
            {apps.map((app) => (
              <a 
                key={app.name} 
                href={app.url} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={styles.card}
              >
                <div className={styles.imageWrapper}>
                  <img src={app.image} alt={app.name} className={styles.image} />
                  <div className={styles.overlay_hover}>
                    <ExternalLink size={24} color="white" />
                  </div>
                </div>
                <div className={styles.info}>
                  <h3 className={styles.appName}>{app.name}</h3>
                  <p className={styles.appDesc}>{app.description}</p>
                  <div className={styles.linkRow}>
                    <span>Visit App</span>
                    <ExternalLink size={14} />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppsModal;
