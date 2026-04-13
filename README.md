<div align="center">

<h1>
  ChatEra — AI Workspace
</h1>

<p>
  <strong>A premium, production-grade AI chat application built with Next.js 15, powered by Google Gemini.</strong>
  <br/>
  Projects · GitHub Connector · PWA · Real-time Streaming · Auth
</p>

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://typescriptlang.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green?logo=mongodb)](https://mongodb.com)
[![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google)](https://ai.google.dev)
[![NextAuth](https://img.shields.io/badge/NextAuth.js-v5-purple)](https://authjs.dev)
[![PWA](https://img.shields.io/badge/PWA-Ready-blueviolet?logo=googlechrome)](https://web.dev/progressive-web-apps/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

</div>

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [🏗️ Tech Stack](#️-tech-stack)
- [📁 Project Structure](#-project-structure)
- [🚀 Getting Started (Local)](#-getting-started-local)
- [🔑 Environment Variables](#-environment-variables)
- [🌐 Vercel Deployment (Step-by-Step)](#-vercel-deployment-step-by-step)
- [📱 Mobile App (PWA)](#-mobile-app-pwa)
- [🔌 API Reference](#-api-reference)
- [🗄️ Database Schema](#️-database-schema)
- [🎨 Design System](#-design-system)
- [🔐 Authentication Flow](#-authentication-flow)
- [🤖 AI Integration](#-ai-integration)
- [🔧 GitHub Connector](#-github-connector)
- [🤝 Contributing](#-contributing)

---

## ✨ Features

### 🤖 AI Capabilities
- **Multi-model support** — Gemini Flash, Flash Lite, 2.0 Flash, 2.5 Flash, 2.5 Pro
- **Real-time streaming** — Responses stream character-by-character
- **Vision support** — Attach and analyze images in conversations
- **Custom system prompts** — Personalize AI behavior per workspace
- **Smart context injection** — Inject GitHub code directly into conversations

### 🗂️ Organization
- **Projects system** — Group chats into color-coded projects
- **Conversation history** — Persistent chat history with MongoDB
- **Smart date grouping** — Today / Yesterday / Last 7 Days / Older
- **Chat search** — Real-time search across all conversations
- **Rename & delete** — Full chat and project management

### 🔌 Connectors
- **GitHub integration** — Connect via Personal Access Token, browse repos, inject file contents
- **File picker** — Select up to 5 files from any repository for context injection
- **Extensible architecture** — Ready for Notion, Slack, and more

### 🔐 Authentication
- **Google OAuth** — One-click sign-in
- **Magic link email** — Passwordless email login
- **Secure sessions** — JWT + MongoDB backed sessions via NextAuth v5

### 💅 Premium UI/UX
- **ChatEra design system** — Deep dark theme with violet/indigo gradient accents
- **Glassmorphism** — Frosted glass panels throughout
- **Animated greeting** — Gradient-shifting welcome screen
- **Micro-animations** — Hover effects, glow pulses, smooth transitions
- **Responsive** — Works on desktop and mobile
- **PWA** — Installable as a native app on any device
- **Light / Dark / System** theme switching

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [Next.js 15](https://nextjs.org) (App Router + Turbopack) |
| **Language** | TypeScript 5.x |
| **Styling** | CSS Modules + Global Design System |
| **Font** | Plus Jakarta Sans (Google Fonts) |
| **AI Provider** | Google Gemini (`@google/generative-ai`) |
| **Database** | MongoDB Atlas + Mongoose ODM |
| **Auth** | NextAuth.js v5 (`auth.js`) |
| **Auth Adapter** | `@auth/mongodb-adapter` |
| **Email** | Nodemailer (SMTP magic links) |
| **Icons** | Lucide React |
| **Markdown** | `react-markdown` + `react-syntax-highlighter` |
| **PWA** | Custom Service Worker + Web App Manifest |
| **Deployment** | Vercel (recommended) |

---

## 📁 Project Structure

```
chatera/
├── public/
│   ├── manifest.json           # PWA web app manifest
│   ├── sw.js                   # Service worker (offline support)
│   └── icons/
│       ├── icon-192.png        # PWA icon (192×192)
│       └── icon-512.png        # PWA icon (512×512)
│
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── layout.tsx          # Root layout (PWA meta, fonts, providers)
│   │   ├── page.tsx            # Main application page (all chat logic)
│   │   ├── globals.css         # Global design tokens + CSS reset
│   │   ├── page.module.css     # Main page layout styles
│   │   │
│   │   ├── login/
│   │   │   ├── page.tsx        # Login page (Google + Email)
│   │   │   └── login.module.css
│   │   │
│   │   └── api/
│   │       ├── auth/[...nextauth]/
│   │       │   └── route.ts    # NextAuth route handler
│   │       │
│   │       ├── chat/
│   │       │   └── route.ts    # POST — AI streaming response
│   │       │
│   │       ├── chats/
│   │       │   ├── route.ts    # GET list / POST create chats
│   │       │   └── [id]/route.ts  # GET / PATCH / DELETE chat
│   │       │
│   │       └── projects/
│   │           ├── route.ts    # GET list / POST create projects
│   │           └── [id]/route.ts  # PATCH / DELETE project
│   │
│   ├── components/
│   │   ├── Providers.tsx           # NextAuth SessionProvider
│   │   ├── InstallButton.tsx       # PWA install button
│   │   │
│   │   ├── Sidebar/
│   │   │   ├── Sidebar.tsx         # Sidebar with projects, chats, user card
│   │   │   └── Sidebar.module.css
│   │   │
│   │   ├── Chat/
│   │   │   ├── ChatWindow.tsx      # Chat UI + input + streaming
│   │   │   ├── ChatWindow.module.css
│   │   │   └── MarkdownRenderer.tsx  # AI markdown renderer
│   │   │
│   │   ├── Connectors/
│   │   │   ├── ConnectorsModal.tsx     # GitHub connector modal
│   │   │   └── ConnectorsModal.module.css
│   │   │
│   │   └── Modals/
│   │       ├── SettingsModal.tsx       # Settings (theme, prompts, account)
│   │       └── SettingsModal.module.css
│   │
│   ├── models/
│   │   ├── Chat.ts             # Mongoose Chat schema
│   │   └── Project.ts          # Mongoose Project schema
│   │
│   ├── lib/
│   │   └── mongodb.ts          # MongoDB connection singleton
│   │
│   └── auth.ts                 # NextAuth config (providers + callbacks)
│
├── .env.local                  # Environment variables (!! never commit !!)
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🚀 Getting Started (Local)

### Prerequisites

- **Node.js** 18.17+ — [Download](https://nodejs.org)
- **MongoDB Atlas** account — [Free tier](https://mongodb.com/atlas)
- **Google Cloud Console** project — [Console](https://console.cloud.google.com)
- **Google Gemini API key** — [Get key](https://aistudio.google.com/app/apikey)

---

### 1. Clone

```bash
git clone https://github.com/YOUR_USERNAME/chatera.git
cd chatera
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create `.env.local` (see full reference below) and fill all values.

### 4. Set Up MongoDB Atlas

1. [mongodb.com/atlas](https://mongodb.com/atlas) → Create a free **M0** cluster
2. **Database Access** → Add user with password
3. **Network Access** → Add `0.0.0.0/0` (required for Vercel)
4. **Connect → Drivers** → Copy the URI → paste as `MONGODB_URI`

### 5. Set Up Google OAuth

1. [console.cloud.google.com](https://console.cloud.google.com) → APIs & Services → Credentials
2. **Create Credentials → OAuth 2.0 Client ID** (Web application)
3. Authorized redirect URIs:
   ```
   http://localhost:3000/api/auth/callback/google
   ```
4. Copy **Client ID** + **Client Secret** → `.env.local`

### 6. Generate AUTH_SECRET

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 7. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) 🎉

---

## 🔑 Environment Variables

```env
# ── DATABASE ────────────────────────────────────────────────
MONGODB_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/chatera

# ── AUTH ────────────────────────────────────────────────────
AUTH_SECRET=your_64_char_random_hex_string
NEXTAUTH_URL=http://localhost:3000   # Change to Vercel URL in production

# ── GOOGLE OAUTH ────────────────────────────────────────────
GOOGLE_CLIENT_ID=123456789-xxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxx

# ── GEMINI AI ───────────────────────────────────────────────
GOOGLE_GENERATIVE_AI_API_KEY=AIzaSy_xxxxxxxxxxxxxxxxx

# ── EMAIL (Magic Link Auth) ─────────────────────────────────
EMAIL_SERVER_HOST=smtp.gmail.com
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER=your@gmail.com
EMAIL_SERVER_PASSWORD=your_app_password
EMAIL_FROM=ChatEra <noreply@your-domain.com>
```

> ⚠️ `.env.local` is in `.gitignore` — never commit it.

---

## 🌐 Vercel Deployment (Step-by-Step)

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "🚀 Initial ChatEra release"
```

Go to [github.com/new](https://github.com/new) → Create private repository → then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/chatera.git
git branch -M main
git push -u origin main
```

---

### Step 2 — Import to Vercel

1. Go to [vercel.com](https://vercel.com) → **Sign up with GitHub** (free)
2. Click **"Add New Project"**
3. Find and **Import** your `chatera` repo
4. Framework: **Next.js** (auto-detected ✅)

---

### Step 3 — Add Environment Variables

In the import screen, expand **"Environment Variables"** and add all variables from your `.env.local`.

> 💡 **Pro tip:** In Vercel's UI you can paste a `.env` formatted block and it parses all at once.

Set `NEXTAUTH_URL` to your **future** Vercel URL (you'll update it after deploy):
```
https://chatera.vercel.app
```

---

### Step 4 — Deploy

Click **"Deploy"** → Wait 2–3 minutes for build.

---

### Step 5 — Update NEXTAUTH_URL

After deploy, copy your real URL (e.g. `https://chatera-abc123.vercel.app`):
- Vercel → Project → **Settings → Environment Variables**
- Update `NEXTAUTH_URL` to your real URL
- **Deployments → ··· → Redeploy**

---

### Step 6 — Update Google OAuth

In [console.cloud.google.com](https://console.cloud.google.com):
- **APIs & Services → Credentials → Your OAuth Client**
- Add **Authorized redirect URI**:
  ```
  https://chatera-abc123.vercel.app/api/auth/callback/google
  ```
- Save → Wait 2–5 minutes

---

### Step 7 — Allow All IPs in MongoDB

MongoDB Atlas → **Network Access** → **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`).

---

### Step 8 — Smoke Test ✅

- [ ] Google login works
- [ ] Email magic link works
- [ ] New chat → AI responds (streaming)
- [ ] Projects create/rename/delete
- [ ] GitHub Connector connects and injects code
- [ ] Settings theme switching
- [ ] Install App button (Chrome/Edge)

---

### Auto-deploy on Push

Every `git push origin main` → Vercel auto-redeploys. No manual steps needed.

```bash
git add .
git commit -m "feat: update UI"
git push     # ← Vercel deploys automatically
```

---

### Custom Domain (Optional)

1. Buy domain at [Namecheap](https://namecheap.com) / [Cloudflare](https://cloudflare.com)
2. Vercel → Project → **Settings → Domains** → Add domain
3. Update DNS records at registrar as shown
4. Update `NEXTAUTH_URL` → `https://chatera.app`
5. Update Google OAuth redirect URI → `https://chatera.app/api/auth/callback/google`
6. Redeploy

---

## 📱 Mobile App (PWA)

ChatEra is a **Progressive Web App** — installable like a native app with no App Store needed.

### By Platform

| Platform | How to Install |
|---|---|
| **Android (Chrome)** | Tap the violet **"Install App"** button in the UI |
| **iOS (Safari)** | Share icon → "Add to Home Screen" |
| **Desktop Chrome/Edge** | Click **"Install App"** button → Install |

### PWA Files

| File | Purpose |
|---|---|
| `public/manifest.json` | App identity, icons, theme |
| `public/sw.js` | Service worker, offline caching |
| `public/icons/icon-192.png` | Home screen icon |
| `public/icons/icon-512.png` | Splash screen icon |
| `src/components/InstallButton.tsx` | Smart install prompt UI |

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/chat` | Stream AI response (SSE) |
| `GET` | `/api/chats` | List user's chats |
| `POST` | `/api/chats` | Create new chat |
| `GET` | `/api/chats/[id]` | Get single chat |
| `PATCH` | `/api/chats/[id]` | Rename / move chat |
| `DELETE` | `/api/chats/[id]` | Delete chat |
| `GET` | `/api/projects` | List user's projects |
| `POST` | `/api/projects` | Create project |
| `PATCH` | `/api/projects/[id]` | Rename project |
| `DELETE` | `/api/projects/[id]` | Delete project |

---

## 🗄️ Database Schema

### Chat
```typescript
{
  userId:    String,                          // NextAuth user ID
  title:     String,                          // Auto-generated or renamed
  messages:  [{ role, content, image? }],    // Full conversation history
  projectId: String?,                         // Optional group
  createdAt: Date,
  updatedAt: Date,
}
```

### Project
```typescript
{
  userId:  String,   // Owner
  name:    String,   // Display name
  color:   String,   // Hex color (e.g. "#8b5cf6")
  createdAt: Date,
  updatedAt: Date,
}
```

---

## 🎨 Design System

Key CSS custom properties (`globals.css`):

```css
/* Backgrounds */
--bg-primary:      #0a0a0f   /* Deep near-black */
--sidebar-bg:      #0d0d14

/* Accent */
--accent:          #7c3aed                              /* Violet */
--accent-gradient: linear-gradient(135deg, #6366f1, #8b5cf6, #a855f7)

/* Glass */
--glass-bg:     rgba(255,255,255,0.04)
--glass-border: rgba(255,255,255,0.08)

/* Typography */
--font-sans: 'Plus Jakarta Sans', system-ui, sans-serif
```

---

## 🔐 Authentication Flow

```
Google Login:
  User → Google OAuth → NextAuth → MongoDB user created → Session cookie → App

Email Magic Link:
  User enters email → Nodemailer sends link → User clicks → Auto-login → App
```

---

## 🤖 AI Integration

All AI calls go through `/api/chat` using `@google/generative-ai`.

- **Streaming:** Uses `generateContentStream` → `ReadableStream` → SSE to client
- **Context:** System prompt + GitHub injected context + message history
- **Vision:** Image sent as base64 inline data part

### Supported Models

| Model ID | Name | Best For |
|---|---|---|
| `gemini-flash-latest` | Gemini Flash ⚡ | Fast everyday tasks |
| `gemini-flash-lite-latest` | Flash Lite | Ultra-fast simple tasks |
| `gemini-2.0-flash` | Gemini 2.0 | Balanced |
| `gemini-2.5-flash` | Gemini 2.5 Flash ✨ | Advanced reasoning |
| `gemini-2.5-pro` | Gemini 2.5 Pro 🧠 | Long-context, complex |

---

## 🔧 GitHub Connector

1. **Generate PAT** at [github.com/settings/tokens](https://github.com/settings/tokens/new?scopes=repo,read:user) with `repo` + `read:user` scopes
2. **Paste token** in Connectors modal
3. **Browse repos** — auto-fetched from your GitHub account
4. **Select files** — up to 5 files from the repo tree
5. **Inject** — file contents prepended to AI system context
6. **Ask AI** about your code

> Tokens stored in `localStorage` only — never sent to our server.

---

## 🤝 Contributing

1. Fork → `git checkout -b feature/your-feature`
2. Commit → `git commit -m 'feat: add your feature'`
3. Push → `git push origin feature/your-feature`
4. Open a Pull Request

Commit format: `feat:` `fix:` `docs:` `style:` `refactor:` `chore:`

---

## 📄 License

MIT — see [LICENSE](LICENSE)

---

<div align="center">
  <p>Built with ❤️ · Next.js · Gemini AI · MongoDB · Auth.js</p>
</div>
