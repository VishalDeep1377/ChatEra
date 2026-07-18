<div align="center">

# 🌌 ChatEra — Advanced AI Workspace

<p>
  <strong>A premium, production-grade AI workspace and chat interface built with Next.js 16, powered by Google Gemini, MongoDB Atlas, and NextAuth.js.</strong>
  <br/>
  Featuring robust workspace project segregation, local client-side GitHub connectors, SSE response streaming, and smart model fallbacks.
</p>

[![Next.js 16](https://img.shields.io/badge/Next.js-16.2-black?logo=next.js&style=flat-square)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19.0-blue?logo=react&style=flat-square)](https://react.dev)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript&style=flat-square)](https://typescriptlang.org)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-green?logo=mongodb&style=flat-square)](https://mongodb.com)
[![Google Gemini API](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&style=flat-square)](https://ai.google.dev)
[![NextAuth.js v5](https://img.shields.io/badge/NextAuth.js-v5_Beta-purple?style=flat-square)](https://authjs.dev)
[![PWA Ready](https://img.shields.io/badge/PWA-Ready-blueviolet?logo=googlechrome&style=flat-square)](https://web.dev/progressive-web-apps/)
[![License MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

---

[✨ Key Features](#-key-features) · [🏗️ System Architecture](#️-system-architecture) · [🚀 Getting Started](#-getting-started-local) · [🔌 API Reference](#-api-reference) · [🗄️ Database & Schema](#️-database-schema) · [🎨 Design System](#-design-system)

</div>

---

## ✨ Key Features

### 🧠 Intelligent Model Orchestration
*   **Multi-Model Ecosystem:** Dynamically select from Gemini Flash 2.5, Gemini Pro 2.5, Gemini 2.0, and lightweight models.
*   **Auto-Fallback Recovery:** Resilient chain routing handles rate limits (`429`) or server overloads (`503`) by instantly failing over to alternative models in real-time.
*   **Server-Sent Events (SSE):** Token-by-token character streaming for instant responses with interactive cancellation capabilities.

### 💼 Smart Workspaces & Context Integration
*   **Color-Coded Projects:** Segregate and organize conversations by domain or task.
*   **Local GitHub Connector:** Pull repository contents securely via client-side Personal Access Tokens (PATs) saved strictly in `localStorage`.
*   **Text & Document Ingestor:** Context injects custom file contents and handles PDFs directly using the Gemini File API.

### 🔒 Enterprise-Grade Security & Infrastructure
*   **NextAuth v5 Integration:** Passwordless email magic links combined with secure Google OAuth one-click sign-in.
*   **Sliding-Window Rate Limiter:** An in-memory rate limiting implementation protecting API endpoints from abuse.
*   **Offline-Ready PWA:** Desktop-installable and mobile-ready progressive web application utilizing custom Service Workers.

---

## 🏗️ System Architecture

### 1. High-Level Topology
```mermaid
flowchart TD
    Client[Browser Client / PWA] <-->|HTTPS / SSE| NextApp[Next.js App Router API]
    
    subgraph Auth & Storage
        NextApp <-->|Mongoose ODM| MongoDb[(MongoDB Atlas)]
        NextApp <-->|SMTP Transport| Nodemailer[Nodemailer Mail Server]
    end
    
    subgraph AI Foundation
        NextApp <-->|Generative AI SDK| Gemini[Google Gemini API]
    end
    
    style Client fill:#2C2A25,stroke:#D9793F,stroke-width:2px,color:#EDEAE3
    style NextApp fill:#242320,stroke:#3A382F,stroke-width:2px,color:#EDEAE3
    style MongoDb fill:#1A1915,stroke:#4C7A5D,stroke-width:2px,color:#EDEAE3
    style Gemini fill:#1A1915,stroke:#4285F4,stroke-width:2px,color:#EDEAE3
    style Nodemailer fill:#1A1915,stroke:#B3452C,stroke-width:2px,color:#EDEAE3
```

---

### 2. Message Dispatch & SSE Streaming Flow
The flowchart below illustrates how user inputs are processed, streamed back, and persisted in MongoDB.

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Client
    participant API as API Route (/api/chat)
    participant Limiter as In-Memory Rate Limiter
    participant SDK as Gemini SDK / Fallback Chain
    participant DB as MongoDB (Mongoose)

    User->>API: POST /api/chat { chatId, messages, model, fileContext }
    API->>Limiter: checkRateLimit(userId)
    alt Limit Exceeded
        Limiter-->>API: Rejected (Rate limit exceeded)
        API-->>User: HTTP 429 Too Many Requests
    else Limit Allowed
        Limiter-->>API: Allowed (Access granted)
        API->>SDK: tryStreamWithFallback(model, systemPrompt, history, parts)
        loop Fallback Escalation Chain
            SDK->>SDK: Attempt selected model (e.g. Pro)
            alt Model Quota / 429 Error
                SDK->>SDK: Try next model (e.g. Flash)
            else Success
                SDK-->>API: Stream Instance Opened
            end
        end
        API-->>User: HTTP 200 (ReadableStream - Text Chunk Stream)
        loop Until Stream End
            SDK->>API: Stream Chunk
            API->>User: Enqueue Chunk Text
        end
        API->>DB: Save updated message thread (Asynchronously)
        DB-->>API: Save Complete
    end
```

---

### 3. File Context & Document Injection Pipeline
```mermaid
flowchart LR
    File[PDF / Text File] -->|Parser / Gemini File API| Context[Context Payload]
    UserPrompt[User Prompt] --> Context
    Context -->|Compiled Request| API[API Route Handler]
    API -->|Instruction Prompt| Gemini[Gemini LLM System]
    Gemini -->|Streaming Tokens| UI[User Interface Bubble]

    style File fill:#2C2A25,stroke:#D9793F,color:#EDEAE3
    style Context fill:#33312A,stroke:#3A382F,color:#EDEAE3
    style Gemini fill:#1A1915,stroke:#4285F4,color:#EDEAE3
    style UI fill:#242320,stroke:#4C7A5D,color:#EDEAE3
```

---

## 🏗️ Technology Stack

| Architecture Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework Engine** | [Next.js](https://nextjs.org) | `16.2` (App Router) | High-performance routing, SSR, and API endpoints. |
| **UI Library** | [React](https://react.dev) | `19.0` | Declarative UI structure and hook patterns. |
| **Database Tier** | [MongoDB Atlas](https://mongodb.com) | `Server v6+` | Dynamic storage for chat threads, user settings, and projects. |
| **Database ODM** | [Mongoose](https://mongoosejs.com) | `9.4` | Strictly typed collection indexing and mongoose schemas. |
| **Auth System** | [NextAuth.js](https://authjs.dev) | `5.0.0-beta.30` | Security adapters, sessions, and multi-provider callbacks. |
| **AI Foundation** | [Google Gen AI](https://ai.google.dev) | `@google/generative-ai` | Natural language processing, streaming, and vision. |
| **Design System** | Custom Vanilla CSS | CSS Modules | Ultra-premium terracotta gradient layout, variables, responsive design. |

---

## 📁 Directory Structure

```
c:\Chatbot\
├── public/                     # Static assets and progressive web manifest
│   ├── manifest.json           # Web app description, icons, theme metadata
│   ├── sw.js                   # Service Worker handling offline asset caching
│   └── icons/                  # PWA application launch icons
│
├── src/                        # Core codebase root
│   ├── app/                    # Next.js App Router Page directories
│   │   ├── globals.css         # CSS Tokens, Warm Minimalist variables, root configurations
│   │   ├── layout.tsx          # Root Layout injecting providers, fonts and viewports
│   │   ├── page.tsx            # Main AI interaction portal (orchestrator page)
│   │   ├── login/              # Magic Link + Google authentication screen
│   │   └── api/                # Edge-ready API Route Handlers
│   │       ├── auth/           # NextAuth dynamic handler
│   │       ├── chat/           # Gemini SSE handler with automatic fallback
│   │       ├── chats/          # Thread lifecycle manager endpoints
│   │       ├── connectors/     # External integrations interface
│   │       ├── health/         # System diagnostic validation
│   │       ├── projects/       # Group workspace manager APIs
│   │       └── upload-pdf/     # PDF parsing & File API ingestion
│   │
│   ├── components/             # Reusable interactive layout elements
│   │   ├── Providers.tsx       # Session providers wrapper
│   │   ├── InstallButton.tsx   # Progressive App install trigger button
│   │   ├── Sidebar/            # Navigation, workspaces list, profile control
│   │   ├── Chat/               # Streaming view, message items, syntax highlighters
│   │   ├── Connectors/         # Client-side GitHub PAT picker
│   │   └── Modals/             # Central system prompt and settings controller
│   │
│   ├── models/                 # MongoDB Mongoose validation schemas
│   │   ├── Chat.ts             # Chat schema containing full message trees
│   │   └── Project.ts          # Workspace project definitions and accent colors
│   │
│   ├── lib/                    # Singletons, utilities and helper functions
│   │   ├── mongodb.ts          # Client promise database connection adapter
│   │   ├── mongoose.ts         # Shared mongoose client connection lifecycle
│   │   └── rateLimit.ts        # Sliding-window in-memory rate limiter logic
│   │
│   └── auth.ts                 # NextAuth settings: Nodemailer, Google configurations
│
├── scripts/                    # Management scripts
├── package.json                # Manifest specifying app dependencies
└── tsconfig.json               # TypeScript path directives
```

---

## 🚀 Getting Started (Local)

Follow these directions to spin up ChatEra in a local development environment.

### Prerequisites
*   **Node.js**: `v18.17.0` or higher
*   **MongoDB Atlas Cluster**: Ready to accept connection strings
*   **Google Gemini Key**: Developer key from [Google AI Studio](https://aistudio.google.dev/)
*   **SMTP Mail Server Credentials** (for email passwordless sign-in)

---

### Step-by-Step Installation

1.  **Clone the Repository:**
    ```bash
    git clone https://github.com/VishalDeep1377/ChatEra.git
    cd ChatEra
    ```

2.  **Install Node Modules:**
    ```bash
    npm install
    ```

3.  **Configure Environment Configuration:**
    Create a `.env.local` file in the root directory:
    ```env
    # Database Configuration
    MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxx.mongodb.net/chatera?retryWrites=true&w=majority

    # Authentication Secret Configuration
    # Generate using: openssl rand -hex 32
    AUTH_SECRET=your_32_byte_hex_security_string
    NEXTAUTH_URL=http://localhost:3000

    # Google OAuth credentials
    GOOGLE_CLIENT_ID=xxxxxxxxxx-xxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com
    GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxxx

    # AI API Keys
    GOOGLE_GENERATIVE_AI_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

    # Nodemailer Magic Link SMTP setup
    EMAIL_SERVER_HOST=smtp.gmail.com
    EMAIL_SERVER_PORT=587
    EMAIL_SERVER_USER=your_email@gmail.com
    EMAIL_SERVER_PASSWORD=your_app_password
    EMAIL_FROM=ChatEra <noreply@chatera-workspace.com>
    ```

4.  **Initiate Development Server:**
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000) to view your workspace.

---

## 🔌 API Reference

ChatEra exposes structured API endpoints:

| Method | Route | Payload Example | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/chat` | `{ chatId, messages, model, systemPrompt, fileContext }` | Initiates real-time SSE stream with Gemini. |
| `GET` | `/api/chats` | `None` | Retrieves all chat history groups for the user. |
| `POST` | `/api/chats` | `{ title, projectId }` | Spawns a brand new conversation thread. |
| `PATCH` | `/api/chats/[id]` | `{ title, projectId }` | Renames or moves conversations between projects. |
| `DELETE` | `/api/chats/[id]` | `None` | Deletes conversation thread and nested messages. |
| `GET` | `/api/projects` | `None` | Pulls custom color-coded projects list. |
| `POST` | `/api/projects` | `{ name, color, description }` | Inserts a new workspace project. |
| `POST` | `/api/upload-pdf` | FormData containing `file` | Parses PDF file and uploads to Gemini File API. |
| `GET` | `/api/health` | `None` | Returns operational system health checks. |

---

## 🗄️ Database Schema

ChatEra utilizes MongoDB. Dynamic data mapping is governed by Mongoose models:

### 1. Chat Schema (`src/models/Chat.ts`)
Stores conversation threads and nested messages under explicit user boundaries:
```typescript
const MessageSchema = new Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const ChatSchema = new Schema({
  userId: { type: String, required: true, index: true },
  projectId: { type: String, default: null, index: true },
  title: { type: String, default: "New Chat" },
  model: { type: String, default: "gemini-flash-latest" },
  messages: [MessageSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
```

### 2. Project Schema (`src/models/Project.ts`)
Aggregates custom color labels and descriptions for workspace scoping:
```typescript
const ProjectSchema = new Schema({
  userId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  color: { type: String, default: "#10a37f" },
  description: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
```

---

## 🎨 Design System

ChatEra is characterized by a high-end, dark, warm-minimalist styling approach built with CSS variables.

### Palette Tokens (`globals.css`)
```css
:root {
  --bg-primary:      #1A1915;                /* Warm deep gray-black */
  --bg-secondary:    #242320;                /* Secondary surface */
  --bg-elevated:     #2C2A25;                /* Cards & menus */

  --text-primary:    #EDEAE3;                /* Off-white reading text */
  --text-secondary:  #9C988E;                /* Description subtext */

  /* Terracotta Core Accent */
  --accent-primary:  #D9793F;                /* Primary color */
  --accent-gradient: linear-gradient(135deg, #D9793F 0%, #E68A4F 100%);
  
  /* Glassmorphism settings */
  --glass-bg:        rgba(255, 255, 255, 0.02);
  --glass-border:    #3A382F;
  --glass-blur:      12px;
}
```

---

## 🛡️ Rate Limiting & API Security
ChatEra contains a built-in sliding-window rate limiter logic inside `src/lib/rateLimit.ts` that enforces:
1.  **Quota Controls:** Limits API traffic to **30 requests / 60 seconds** per user.
2.  **Graceful Failures:** Denied requests are rejected instantly, preventing server load, returning detailed timing indicators showing when the rate window resets.

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  Built with ❤️ for a modern, distraction-free AI development experience.
</div>
