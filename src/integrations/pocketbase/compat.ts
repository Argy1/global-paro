// Small adapter that exposes the subset of the supabase-js API used by this app
// (query builder, auth, storage) on top of PocketBase, so pages and hooks keep
// calling `supabase.from(...)`, `supabase.auth...` and `supabase.storage...`.
// Access rules live in PocketBase (see pocketbase/build-collections.mjs).
import PocketBase, { ClientResponseError } from "pocketbase";

const PB_URL = (import.meta.env.VITE_POCKETBASE_URL as string | undefined) || "https://globalparo.com";

export const pb = new PocketBase(PB_URL);
// React Query may fire the same request twice; never cancel the first one.
pb.autoCancellation(false);

/* ───────────────────────── errors & helpers ───────────────────────── */

export class DbError extends Error {
  code?: string;
  details?: unknown;
  constructor(message: string, code?: string, details?: unknown) {
    super(message);
    this.name = "DbError";
    this.code = code;
    this.details = details;
  }
}

function toError(e: unknown): DbError {
  if (e instanceof ClientResponseError) {
    const data = (e.response?.data ?? {}) as Record<string, { message?: string }>;
    const fieldMsgs = Object.entries(data)
      .map(([k, v]) => `${k}: ${v?.message ?? ""}`)
      .join("; ");
    const base = e.response?.message || e.message || "Request failed";
    return new DbError(fieldMsgs ? `${base} (${fieldMsgs})` : base, String(e.status), e.response);
  }
  if (e instanceof Error) return new DbError(e.message);
  return new DbError("Unknown error");
}

const quote = (v: unknown): string => {
  if (v === null || v === undefined) return '""';
  if (typeof v === "boolean" || typeof v === "number") return String(v);
  const s = v instanceof Date ? v.toISOString() : String(v);
  // PocketBase stores datetimes as "YYYY-MM-DD HH:MM:SS.sssZ"; make ISO input comparable.
  const normalized = /^\d{4}-\d{2}-\d{2}T/.test(s) ? s.replace("T", " ") : s;
  return `"${normalized.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
};

// PocketBase returns "YYYY-MM-DD HH:MM:SS.sssZ"; make it a valid ISO string for every browser.
function normalize<T extends Record<string, unknown>>(rec: T): T {
  const out: Record<string, unknown> = { ...rec };
  for (const [k, v] of Object.entries(out)) {
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(v)) out[k] = v.replace(" ", "T");
  }
  return out as T;
}

// PocketBase has no column defaults, so apply the defaults the old schema had on insert.
const DEFAULTS: Record<string, Record<string, unknown>> = {
  candidates: {
    pipeline_status: "new",
    journey_stage: "New",
    email_verified: false,
    whatsapp_verified: false,
    consent_contact: false,
    consent_privacy: false,
    target_countries: [],
    motivations: [],
    challenges: [],
    help_needed: [],
  },
  employer_inquiries: { status: "new", employer_status: "New" },
  chat_messages: { status: "new" },
  chat_escalation_tickets: { priority: "Normal", status: "Open" },
  webinars: { cost: "FREE", is_published: false, is_featured: false, learn_items: [], order_index: 0 },
  content_items: { tags: [], published: false },
  quickstart_chapters: { order_index: 0, is_published: true },
  faq_items: { category: "General", priority: 0 },
  site_settings: { value: "UPDATE_ME" },
  whatsapp_groups: { join_link: "UPDATE_ME", is_active: true, order_index: 0 },
  pathways: { requirements: [], timeline_steps: [], documents_checklist: [], faq: [], is_active: true, order_index: 0 },
};

function clean(table: string, row: Record<string, unknown>, withDefaults: boolean) {
  const out: Record<string, unknown> = withDefaults ? { ...(DEFAULTS[table] ?? {}) } : {};
  for (const [k, v] of Object.entries(row)) {
    if (v === undefined) continue;
    out[k] = v instanceof Date ? v.toISOString() : v;
  }
  return out;
}

/* ───────────────────────── query builder ───────────────────────── */

export interface DbResponse<T> {
  data: T;
  error: DbError | null;
  count?: number | null;
}

type Op = "select" | "insert" | "update" | "delete";

class QueryBuilder implements PromiseLike<DbResponse<any>> {
  private op: Op = "select";
  private filters: string[] = [];
  private sorts: string[] = [];
  private limitN?: number;
  private payload: unknown;
  private returning = false;
  private mode: "" | "single" | "maybe" = "";
  private head = false;
  private wantCount = false;

  constructor(private table: string) {}

  select(_columns?: string, opts?: { count?: string; head?: boolean }) {
    if (this.op !== "select") this.returning = true;
    if (opts?.count) this.wantCount = true;
    if (opts?.head) this.head = true;
    return this;
  }
  insert(values: unknown) {
    this.op = "insert";
    this.payload = values;
    return this;
  }
  upsert(values: unknown) {
    return this.insert(values);
  }
  update(values: unknown) {
    this.op = "update";
    this.payload = values;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push(`${col} = ${quote(val)}`);
    return this;
  }
  neq(col: string, val: unknown) {
    this.filters.push(`${col} != ${quote(val)}`);
    return this;
  }
  gt(col: string, val: unknown) {
    this.filters.push(`${col} > ${quote(val)}`);
    return this;
  }
  gte(col: string, val: unknown) {
    this.filters.push(`${col} >= ${quote(val)}`);
    return this;
  }
  lt(col: string, val: unknown) {
    this.filters.push(`${col} < ${quote(val)}`);
    return this;
  }
  lte(col: string, val: unknown) {
    this.filters.push(`${col} <= ${quote(val)}`);
    return this;
  }
  is(col: string, val: unknown) {
    return val === null ? this.eq(col, null) : this.eq(col, val);
  }
  in(col: string, vals: unknown[]) {
    this.filters.push(vals.length ? `(${vals.map((v) => `${col} = ${quote(v)}`).join(" || ")})` : "id = \"\" && id != \"\"");
    return this;
  }
  like(col: string, pattern: string) {
    this.filters.push(`${col} ~ ${quote(pattern.replace(/^%+|%+$/g, ""))}`);
    return this;
  }
  ilike(col: string, pattern: string) {
    return this.like(col, pattern);
  }
  contains(col: string, val: unknown) {
    const items = Array.isArray(val) ? val : [val];
    for (const it of items) this.filters.push(`${col} ?~ ${quote(it)}`);
    return this;
  }
  // supabase `.or("a.ilike.%x%,b.eq.y")`
  or(expr: string) {
    const parts = expr
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const [col, op, ...rest] = p.split(".");
        const val = rest.join(".");
        switch (op) {
          case "ilike":
          case "like":
            return `${col} ~ ${quote(val.replace(/^%+|%+$/g, ""))}`;
          case "eq":
            return `${col} = ${quote(val)}`;
          case "neq":
            return `${col} != ${quote(val)}`;
          case "gt":
            return `${col} > ${quote(val)}`;
          case "gte":
            return `${col} >= ${quote(val)}`;
          case "lt":
            return `${col} < ${quote(val)}`;
          case "lte":
            return `${col} <= ${quote(val)}`;
          case "is":
            return `${col} = ${val === "null" ? '""' : val}`;
          default:
            throw new DbError(`Unsupported filter: ${p}`);
        }
      });
    if (parts.length) this.filters.push(`(${parts.join(" || ")})`);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.sorts.push(`${opts?.ascending === false ? "-" : ""}${col}`);
    return this;
  }
  limit(n: number) {
    this.limitN = n;
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybe";
    return this;
  }

  then<R1 = DbResponse<any>, R2 = never>(
    onfulfilled?: ((value: DbResponse<any>) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): Promise<R1 | R2> {
    return this.exec().then(onfulfilled, onrejected);
  }

  private pick(items: any[]): DbResponse<any> {
    if (this.mode === "single") {
      if (items.length !== 1) {
        return { data: null, error: new DbError("JSON object requested, multiple (or no) rows returned", "PGRST116") };
      }
      return { data: items[0], error: null };
    }
    if (this.mode === "maybe") {
      if (items.length > 1) return { data: null, error: new DbError("Multiple rows returned", "PGRST116") };
      return { data: items[0] ?? null, error: null };
    }
    return { data: items, error: null };
  }

  private async matchingIds(): Promise<string[]> {
    const filter = this.filters.join(" && ");
    const m = /^id = "([^"\\]+)"$/.exec(filter);
    if (m) return [m[1]];
    const rows = await pb.collection(this.table).getFullList({ filter, fields: "id", batch: 500 });
    return rows.map((r) => r.id);
  }

  private async exec(): Promise<DbResponse<any>> {
    try {
      const col = pb.collection(this.table);
      const filter = this.filters.join(" && ");
      const sort = this.sorts.join(",");

      if (this.op === "select") {
        if (this.head) {
          const r = await col.getList(1, 1, { filter, skipTotal: false });
          return { data: null, error: null, count: r.totalItems };
        }
        let items: any[];
        let count: number | null = null;
        const pageSize = this.limitN ?? (this.mode ? 2 : undefined);
        if (pageSize !== undefined) {
          const r = await col.getList(1, pageSize, { filter, sort, skipTotal: !this.wantCount });
          items = r.items;
          count = this.wantCount ? r.totalItems : null;
        } else {
          items = await col.getFullList({ filter, sort, batch: 500 });
          count = this.wantCount ? items.length : null;
        }
        const res = this.pick(items.map((i) => normalize(i)));
        return { ...res, count };
      }

      if (this.op === "insert") {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload];
        const created: any[] = [];
        for (const row of rows) {
          created.push(normalize(await col.create(clean(this.table, row as Record<string, unknown>, true))));
        }
        return this.returning ? this.pick(created) : { data: null, error: null };
      }

      if (this.op === "update") {
        if (!this.filters.length) return { data: null, error: new DbError("UPDATE requires a filter") };
        const ids = await this.matchingIds();
        const updated: any[] = [];
        for (const id of ids) {
          updated.push(normalize(await col.update(id, clean(this.table, this.payload as Record<string, unknown>, false))));
        }
        return this.returning ? this.pick(updated) : { data: null, error: null };
      }

      // delete
      if (!this.filters.length) return { data: null, error: new DbError("DELETE requires a filter") };
      const ids = await this.matchingIds();
      for (const id of ids) await col.delete(id);
      return { data: null, error: null };
    } catch (e) {
      return { data: null, error: toError(e) };
    }
  }
}

/* ───────────────────────── auth ───────────────────────── */

export interface AuthUser {
  id: string;
  email: string;
  user_metadata: { display_name?: string };
  app_metadata: Record<string, unknown>;
  created_at?: string;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  user: AuthUser;
}

type AuthListener = (event: string, session: AuthSession | null) => void;

const usersCol = () => pb.collection("users");

function currentUser(): AuthUser | null {
  const rec = pb.authStore.record;
  if (!rec || pb.authStore.record?.collectionName !== "users") return null;
  return {
    id: rec.id,
    email: String(rec.email ?? ""),
    user_metadata: { display_name: (rec.name as string) || undefined },
    app_metadata: {},
    created_at: rec.created as string | undefined,
  };
}

function currentSession(): AuthSession | null {
  const user = currentUser();
  if (!user || !pb.authStore.isValid) return null;
  return { access_token: pb.authStore.token, refresh_token: "", user };
}

const listeners = new Set<AuthListener>();
let lastToken = pb.authStore.token;
pb.authStore.onChange((token) => {
  const event = token ? (lastToken ? "TOKEN_REFRESHED" : "SIGNED_IN") : "SIGNED_OUT";
  lastToken = token;
  const session = currentSession();
  listeners.forEach((cb) => cb(event, session));
});

// Drop a stored session that the server no longer accepts.
if (pb.authStore.isValid && currentUser()) {
  usersCol()
    .authRefresh()
    .catch((e) => {
      if (e instanceof ClientResponseError && (e.status === 401 || e.status === 403 || e.status === 404)) pb.authStore.clear();
    });
}

const auth = {
  async getSession() {
    return { data: { session: currentSession() }, error: null };
  },

  onAuthStateChange(cb: AuthListener) {
    listeners.add(cb);
    setTimeout(() => cb("INITIAL_SESSION", currentSession()), 0);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            listeners.delete(cb);
          },
        },
      },
    };
  },

  async signInWithPassword({ email, password }: { email: string; password: string }) {
    try {
      await usersCol().authWithPassword(email, password);
      return { data: { user: currentUser(), session: currentSession() }, error: null };
    } catch (e) {
      const err = toError(e);
      if (err.code === "400") err.message = "Invalid login credentials";
      return { data: { user: null, session: null }, error: err };
    }
  },

  async signUp({ email, password, options }: { email: string; password: string; options?: { emailRedirectTo?: string; data?: { display_name?: string } } }) {
    try {
      const name = options?.data?.display_name || email;
      await usersCol().create({ email, password, passwordConfirm: password, name });
      await usersCol().authWithPassword(email, password);
      const rec = pb.authStore.record!;
      await pb.collection("profiles").create({ user_id: rec.id, display_name: name }).catch(() => undefined);
      // Candidate records are only linked to verified emails; the mail is best-effort.
      await usersCol().requestVerification(email).catch(() => undefined);
      return { data: { user: currentUser(), session: currentSession() }, error: null };
    } catch (e) {
      return { data: { user: null, session: null }, error: toError(e) };
    }
  },

  async signOut() {
    pb.authStore.clear();
    return { error: null };
  },

  // PocketBase needs the current password to set a new one while signed in.
  async updateUser({ password, oldPassword }: { password: string; oldPassword?: string }) {
    try {
      const rec = pb.authStore.record;
      if (!rec) throw new DbError("Not signed in");
      await usersCol().update(rec.id, { password, passwordConfirm: password, oldPassword });
      // Changing the password invalidates the old token; sign in again with the new one.
      await usersCol().authWithPassword(String(rec.email), password);
      return { data: { user: currentUser() }, error: null };
    } catch (e) {
      return { data: { user: null }, error: toError(e) };
    }
  },

  async resetPasswordForEmail(email: string, _opts?: { redirectTo?: string }) {
    try {
      await usersCol().requestPasswordReset(email);
      return { data: {}, error: null };
    } catch (e) {
      return { data: null, error: toError(e) };
    }
  },

  // Not part of supabase-js: confirm an email address with the token from the verification link.
  async confirmVerification(token: string) {
    try {
      await usersCol().confirmVerification(token);
      return { error: null };
    } catch (e) {
      return { error: toError(e) };
    }
  },

  // Not part of supabase-js: finish a password reset with the token from the email link.
  async confirmPasswordReset(token: string, password: string) {
    try {
      await usersCol().confirmPasswordReset(token, password, password);
      return { error: null };
    } catch (e) {
      return { error: toError(e) };
    }
  },
};

/* ───────────────────────── storage ───────────────────────── */

const BUCKET_COLLECTIONS: Record<string, string> = {
  avatars: "avatar_files",
  "candidate-documents": "document_files",
};

const urlCache = new Map<string, string>();

async function findFile(collection: string, path: string) {
  const list = await pb.collection(collection).getList(1, 1, {
    filter: `path = ${quote(path)}`,
    skipTotal: true,
  });
  return list.items[0] ?? null;
}

const storage = {
  from(bucket: string) {
    const collection = BUCKET_COLLECTIONS[bucket];
    if (!collection) throw new DbError(`Unknown storage bucket: ${bucket}`);

    return {
      async upload(path: string, file: File | Blob, opts?: { upsert?: boolean; contentType?: string }) {
        try {
          const userId = pb.authStore.record?.id;
          if (!userId) throw new DbError("Not signed in");
          const existing = await findFile(collection, path);
          if (existing && !opts?.upsert) throw new DbError("The resource already exists");
          const fd = new FormData();
          fd.append("path", path);
          fd.append("user_id", userId);
          fd.append("file", file);
          const rec = existing ? await pb.collection(collection).update(existing.id, fd) : await pb.collection(collection).create(fd);
          urlCache.set(`${bucket}:${path}`, pb.files.getURL(rec, rec.file as string));
          return { data: { path }, error: null };
        } catch (e) {
          return { data: null, error: toError(e) };
        }
      },

      async remove(paths: string[]) {
        try {
          for (const p of paths) {
            const rec = await findFile(collection, p);
            if (rec) await pb.collection(collection).delete(rec.id);
            urlCache.delete(`${bucket}:${p}`);
          }
          return { data: [], error: null };
        } catch (e) {
          return { data: null, error: toError(e) };
        }
      },

      // Synchronous like supabase-js: works for files uploaded in this session.
      getPublicUrl(path: string) {
        return { data: { publicUrl: urlCache.get(`${bucket}:${path}`) ?? "" } };
      },

      async createSignedUrl(path: string, _expiresIn?: number) {
        try {
          const rec = await findFile(collection, path);
          if (!rec) throw new DbError("Object not found");
          const token = await pb.files.getToken();
          return { data: { signedUrl: pb.files.getURL(rec, rec.file as string, { token }) }, error: null };
        } catch (e) {
          return { data: null, error: toError(e) };
        }
      },
    };
  },
};

export const supabase = {
  from: (table: string) => new QueryBuilder(table),
  auth,
  storage,
};
