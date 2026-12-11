# Global PARO - Technical Documentation

**Live URL:** https://globalparo.com 
**Platform:** React + Supabase

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Development Setup](#development-setup)
3. [Project Structure](#project-structure)
4. [Database Schema](#database-pocketbase)
5. [Authentication and Roles](#authentication-and-roles)
6. [AI chat proxy](#ai-chat-proxy)
7. [i18n / Translations](#i18n--translations)
8. [Environment Variables](#environment-variables)
9. [Deployment](#deployment)
10. [API Documentation](#api-documentation)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS 3.4 + shadcn/ui |
| Routing | React Router DOM v6 |
| Data Fetching | TanStack React Query v5 |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | PocketBase v0.40 (SQLite, Auth, file storage) hosted on Hostinger at `/api` |
| AI chat | PHP proxy (`public/chat-api.php`) calling Claude or any OpenAI-compatible API |
| Deployment | Hostinger |

---

## Development Setup

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Argy1/global-paro.git
cd global-paro

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The app will be available at `http://localhost:8080`.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Production build |
| `npm run build:dev` | Development build (with source maps) |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest unit tests |
| `npm run test:watch` | Run tests in watch mode |

---

## Project Structure

```text
/
|- public/                   # Static assets, .htaccess, chat-api.php (AI proxy), chat/system-prompt.txt
|- pocketbase/               # build-collections.mjs -> collections.json (schema + access rules)
|- src/
|  |- assets/                # Images, icons, and static media
|  |- components/            # ui (shadcn), layout, campaign, admin, portal, about, home, whatwedo
|  |- hooks/                 # Custom React hooks (data access)
|  |- i18n/                  # Translation files
|  |- integrations/
|  |  |- pocketbase/compat.ts   # Adapter: supabase-style query builder/auth/storage on PocketBase
|  |  `- supabase/              # client.ts re-exports the adapter; types.ts holds enums/table types
|  |- lib/                   # Utility helpers
|  |- pages/                 # Route-level pages
|  |- App.tsx                # Root routing configuration
|  `- main.tsx               # React entry point
|- supabase/migrations/      # Legacy schema of the old Supabase project (reference only)
|- scripts/                  # Google Apps Script for employer inquiries
|- tailwind.config.ts
`- vite.config.ts
```

---

## Database (PocketBase)

The backend is a PocketBase instance created in Hostinger hPanel (Website > Database > PocketBase).
It is served at `https://globalparo.com/api` and its admin dashboard at `https://globalparo.com/_/`.

- Pages and hooks still call `supabase.from(...)`, `supabase.auth...`, `supabase.storage...`.
  Those calls are handled by `src/integrations/pocketbase/compat.ts`, which translates them to PocketBase.
- Collections: `candidates`, `candidate_documents`, `employer_inquiries`, `webinars`, `webinar_registrations`,
  `quickstart_chapters`, `content_items`, `faq_items`, `site_settings`, `social_links`, `whatsapp_groups`,
  `pathways`, `chat_messages`, `chat_escalation_tickets`, `profiles`, `user_roles`, and the file collections
  `avatar_files` (public) and `document_files` (private). Auth users live in PocketBase's built-in `users`.
- Schema and access rules are defined in `pocketbase/build-collections.mjs`. To change them, edit the script, run
  `node pocketbase/build-collections.mjs`, then in the dashboard: Settings > Import collections, load
  `pocketbase/collections.json`, **turn on "Merge with the existing collections"**, review and confirm.

### Setting up a fresh PocketBase

1. Create the PocketBase database in hPanel and save the superuser password.
2. Import `pocketbase/collections.json` as described above.
3. Settings > Application: set the application URL to `https://globalparo.com`.
4. Settings > Mail settings: configure SMTP (e.g. Hostinger mailbox `hello@globalparo.com`). Verification and
   password-reset emails link to `/verify-email?token=...` and `/reset-password?token=...`; the templates are on
   the `users` collection.
5. Create the first admin: sign up on `/auth`, then in the dashboard add a `user_roles` record with
   `user_id` = that user's id and `role` = `admin`.

---

## Authentication and Roles

Email and password through PocketBase auth (minimum 8 characters). Admins are rows in `user_roles` with
`role = "admin"`. Candidate records created by the public form are claimed by an account only when the account's
email is verified and matches the candidate's email.

---

## AI chat proxy

`public/chat-api.php` receives `{ "messages": [...], "lang": "en" | "id" }` and answers in the SSE format the chat
widget parses. The API key is never in the repository: create `/domains/globalparo.com/chat-config.php`
(one level above `public_html`) as described at the top of `chat-api.php`. The assistant's knowledge lives in
`public/chat/system-prompt.txt`.

---

## i18n / Translations

The app supports English and Bahasa Indonesia.

- `src/i18n/en.ts` - English (default)
- `src/i18n/id.ts` - Bahasa Indonesia

Language preference is saved in `localStorage` with key `gp_lang`.

---

## Environment Variables

```env
VITE_POCKETBASE_URL="https://globalparo.com"
```

Only the public PocketBase URL is needed by the frontend. No secrets belong in this file.

---

## Deployment

Hostinger builds and serves the site (Vite, Node 22) from the GitHub repository. Files in `public/` (including
`.htaccess` and `chat-api.php`) are copied to the web root. PocketBase is served by Hostinger under `/api` and `/_/`.

---

## API Documentation

Interactive overview of the collections and examples is available in the app at:

```text
/docs
```
