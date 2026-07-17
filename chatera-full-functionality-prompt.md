# Master Prompt: Turn ChatEra Into a Full Generative AI Chat App

Copy-paste this whole document to your AI coding tool (Claude Code, Cursor, etc.) as your build spec. It is written so you can also hand it section-by-section if your AI struggles with the full scope at once.

---

## Context

I have an existing chat application called **ChatEra**. The UI/frontend already exists (sidebar with New Chat, Search, Connectors, Apps, All Chats, Projects, Recent Chats, a message composer, and a user profile section). Right now it is a static UI shell with no real backend intelligence behind it. I want you to make it a fully functional generative AI chat application, similar in capability to Claude, ChatGPT, or Gemini's web apps.

Do not remove or redesign the existing UI/theme — only add backend functionality and wire the existing UI elements to real data and real AI responses. Where a new UI element is unavoidable (e.g., a loading spinner, a streaming cursor, an error toast), match the existing visual style (colors, radius, spacing, fonts) rather than introducing a new one.

Build this as a full-stack application. Assume the following stack unless I tell you otherwise: a Node.js/Express or Python/FastAPI backend, a Postgres database (or SQLite for local development), and the existing frontend framework already in use in the project (detect it from the codebase — React, Next.js, Vue, etc.). If a stack choice is genuinely ambiguous, pick the most common default for the existing codebase and proceed instead of stopping to ask me.

---

## 1. LLM Integration (Core AI Functionality)

- Set up a backend service that accepts a user's message plus the full conversation history and forwards it to an LLM API (start with one provider, structure the code so others can be added later — this is the "model picker" already visible in my composer UI).
- Support at least: Anthropic Claude API, OpenAI API, and Google Gemini API, behind a single internal interface (e.g., an `LLMProvider` abstraction) so the model dropdown in the UI can switch between them without changing the rest of the app.
- Store all API keys in environment variables / a `.env` file, never in frontend code, never committed to version control. Add a `.env.example` file listing required keys without real values.
- Implement a system prompt configuration (a single editable string or config file) that defines ChatEra's persona, tone, and behavioral rules, sent as the first message in every conversation.
- Handle errors gracefully: if the API key is missing, invalid, rate-limited, or the provider is down, show a clear, styled error message in the chat UI instead of crashing.

## 2. Streaming Responses

- Implement streaming from the LLM provider to the frontend using Server-Sent Events (SSE) or WebSockets, so responses appear token-by-token/word-by-word instead of waiting for the full response.
- On the frontend, update the assistant's message bubble incrementally as chunks arrive. Show a subtle "thinking" indicator (three pulsing dots or similar, matching the existing theme) before the first token arrives.
- Support cancellation: add a "Stop generating" control that aborts the stream mid-response if the user clicks it, and preserve whatever partial response was generated.
- Ensure the UI auto-scrolls to follow the streaming text unless the user has manually scrolled up, in which case show a "jump to latest" button instead of forcing the scroll.

## 3. Conversation Persistence & Database

- Design and implement a database schema with at minimum these tables/collections: `users`, `conversations`, `messages`, and `projects`.
- Each `message` should store: id, conversation_id, role (user/assistant/system), content, created_at, and optionally token_count and model_used.
- Each `conversation` should store: id, user_id, title, created_at, updated_at, and optionally project_id (nullable) for grouping.
- Wire the existing sidebar sections to real data:
  - "All Chats" should list every conversation for the logged-in user, with the count badge reflecting the real number.
  - "Recent Chats" grouped by date (Today, Yesterday, Previous 7 Days, etc.) should be computed from `updated_at`, not hardcoded.
  - Clicking a chat in the sidebar should load its full message history into the main panel.
- Implement automatic conversation titling: after the first user message and assistant reply, send a short follow-up request to the LLM asking it to generate a concise 3-6 word title, then save it to the conversation record and update the sidebar without a full page reload.
- Persist every message (both user and assistant) to the database in real time as the conversation happens, not just at the end.
- When the user reloads the app or logs in from another device, their full conversation history should be restored exactly as it was.

## 4. User Authentication & Accounts

- Implement real authentication: email/password sign-up and login at minimum, with the option to add Google/GitHub OAuth later.
- Use secure password hashing (bcrypt or argon2) — never store plaintext passwords.
- Issue JWT tokens (or use a managed auth provider's session system) to keep users logged in across page reloads, with secure httpOnly cookies preferred over localStorage for the token.
- Wire the user profile section at the bottom of the sidebar (currently showing a static name and email) to the real logged-in user's data, with a working dropdown for logout, settings, and account management.
- Every conversation and message must be scoped to the authenticated user — one user must never be able to see another user's chats.
- Add basic account settings: change password, update display name, delete account (with confirmation and full data cleanup).

## 5. Search Conversations

- Implement the currently-static "Search conversations..." box with real functionality: as the user types, query the database for conversations whose title or message content matches the search term (case-insensitive, partial match).
- For larger scale, use Postgres full-text search (`tsvector`/`tsquery`) instead of naive `LIKE` queries once the dataset grows.
- Display results inline in the sidebar in real time (debounce the input by ~300ms to avoid excessive queries), highlighting the matching text if feasible.
- Clicking a search result should open that conversation and, if possible, scroll to and highlight the matching message.

## 6. Projects

- Implement "Projects" as a way to group related conversations and optionally attach shared context (custom instructions, reference files) that gets included in every conversation within that project.
- Add: create project (name + optional description/color), rename project, delete project (with a warning about what happens to its conversations — either delete them too or ungroup them, make this a user choice), and move a conversation into/out of a project.
- When a conversation belongs to a project, automatically prepend the project's custom instructions/context to the system prompt for that conversation.
- Update the sidebar's "PROJECTS" section to list real projects with a real "Create one" flow instead of the current placeholder state.

## 7. File Uploads & Retrieval-Augmented Generation (RAG)

- Add a file upload control to the composer (paperclip/plus icon) supporting at least PDF, TXT, and DOCX to start.
- On upload: extract the text content from the file, split it into chunks (e.g., ~500-1000 tokens per chunk with slight overlap), generate embeddings for each chunk using an embeddings API (OpenAI `text-embedding-3-small`, Google's embedding model, or Cohere), and store the chunks + embeddings in a vector-capable store (pgvector extension on Postgres is the simplest option if already using Postgres; otherwise a dedicated vector DB).
- When the user sends a message in a conversation that has attached files, embed the user's query, retrieve the most relevant chunks via cosine similarity search, and inject them into the prompt as context before sending to the LLM.
- Show uploaded files as small file chips/cards in the composer and in the message history so the user can see what was attached to a given message.
- Handle file size limits gracefully (reject oversized files with a clear, styled error rather than a silent failure or crash).

## 8. Tool Use / Function Calling

- Implement function/tool calling using the LLM provider's native tool-use API (Anthropic's `tools` parameter, OpenAI's `function_calling`, or Gemini's `function_declarations`).
- Start with these tools: a calculator/code execution sandbox for the "Code" quick-action, a web search tool (via a search API such as Tavily, Serper, or Bing Search API) for up-to-date information, and a "run this code" sandboxed executor for simple code snippets (use a restricted, sandboxed execution environment — never execute arbitrary code with full system access).
- Wire the existing quick-action chips ("Write," "Explain," "Code," "Brainstorm") to pre-fill the composer with an appropriate starter prompt and/or set a mode that adjusts the system prompt/tool availability for that turn.
- Display tool calls transparently in the chat UI (e.g., a collapsible "Used: Web Search" indicator above the assistant's response) so the user understands when and why a tool was invoked.

## 9. Model Picker

- Wire the model dropdown currently shown in the composer (e.g., "Gemini Flash") to an actual list of available models pulled from your `LLMProvider` abstraction.
- Persist the user's last-selected model per conversation (or globally, your choice) so it doesn't reset every time they open the app.
- Show approximate cost/speed/capability indicators next to each model option if feasible (e.g., a small "Fast" or "Most capable" tag) to help users choose.

## 10. Connectors & Apps (Integrations)

- Treat "Connectors" and "Apps" as OAuth-based integrations with third-party services (start with 1-2, e.g., Google Drive for file import, or a generic webhook-based connector system for extensibility).
- Implement the OAuth flow: redirect to the provider's consent screen, handle the callback, securely store the access/refresh tokens (encrypted at rest, never in plaintext), and allow the user to disconnect/revoke access from the UI.
- Once connected, allow the LLM to reference data from that connector when relevant (e.g., "summarize my latest Google Doc") using tool calling as described above.
- If building all of this is too large a scope for now, implement the UI states honestly (e.g., "Coming soon" or a working single connector) rather than a fake button that does nothing when clicked.

## 11. Rate Limiting, Cost Control & Guardrails

- Implement per-user rate limiting on both message sending and file uploads (e.g., a sliding window or token bucket algorithm) to prevent abuse and control your API costs.
- Track token usage per user per conversation and store it in the database so you can build a usage dashboard later.
- Truncate or summarize conversation history when it approaches the model's context window limit, rather than sending an oversized request that fails.
- Add basic content moderation: run user input through the LLM provider's moderation endpoint (if available) or a simple keyword/heuristic filter before processing, and reject clearly abusive or disallowed requests with a clear message.
- Add sensible defaults for max tokens per response and a hard cap on conversation length to avoid runaway costs.

## 12. Deployment Readiness

- Structure the project so it can be deployed with minimal changes: separate `frontend` and `backend` (or a unified Next.js app with API routes, your choice based on the existing codebase).
- Add a `README.md` explaining how to set environment variables, run migrations, and start the app locally.
- Add basic logging (request logs, error logs) so issues can be diagnosed in production.
- Add a health-check endpoint (`/health` or similar) for uptime monitoring.

---

## Constraints & Priorities

1. **Do not break the existing UI/theme.** Only add functionality; match existing visual patterns for any new UI elements.
2. **Security first**: never expose API keys client-side, always hash passwords, always scope data access to the authenticated user, sanitize all user input before storing or executing it.
3. **Build incrementally**: implement and test section 1-4 (LLM integration, streaming, persistence, auth) fully working before moving to sections 5-12, since everything else depends on that foundation.
4. **Prefer using well-established libraries/SDKs** (official Anthropic/OpenAI/Google SDKs, a real auth library, a real ORM like Prisma/SQLAlchemy) over hand-rolled implementations wherever possible, to reduce bugs and maintenance burden.
5. **Explain your work as you go**: after implementing each major section, give me a short summary of what was added, which files changed, and what I need to configure (API keys, environment variables, database migrations) to make it work.

---

## What I want from you right now

Start with Section 1 (LLM Integration) and Section 2 (Streaming). Ask me which LLM provider I want to start with if it isn't already obvious from the codebase, then implement a working end-to-end flow: user types a message in the existing composer, it streams a real AI response into the existing chat UI. Once that works, move to Section 3 (Database & Persistence) so conversations survive a page reload. Confirm each milestone with me before proceeding to the next section.
