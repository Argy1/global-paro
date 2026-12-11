// Generates pocketbase/collections.json (PocketBase v0.23+ import format).
// Run: node pocketbase/build-collections.mjs
// Import: PocketBase dashboard > Settings > Import collections > paste collections.json.
//
// Access rules replace the Row Level Security policies of the old Supabase project.
// Admins are rows in `user_roles` (role = "admin"); the first one is added by hand in the dashboard.
import { writeFileSync } from "node:fs";

const SIGNED_IN = `@request.auth.id != ""`;
const ADMIN = `@collection.user_roles:adm.user_id ?= @request.auth.id && @collection.user_roles:adm.role ?= "admin"`;
const OWN = (f = "user_id") => `${SIGNED_IN} && ${f} = @request.auth.id`;
// A candidate record created through the public form (no user yet) can be claimed by the account
// that owns the same, verified email address.
const CLAIMABLE = `${SIGNED_IN} && @request.auth.verified = true && user_id = "" && email = @request.auth.email`;

const text = (name, o = {}) => ({ type: "text", name, required: false, max: 200000, ...o });
const num = (name) => ({ type: "number", name, required: false });
const bool = (name) => ({ type: "bool", name });
const json = (name) => ({ type: "json", name, maxSize: 5000000 });
const date = (name) => ({ type: "date", name });
const created = () => ({ type: "autodate", name: "created_at", onCreate: true, onUpdate: false });
const updated = () => ({ type: "autodate", name: "updated_at", onCreate: true, onUpdate: true });

const col = (name, fields, rules, extra = {}) => ({
  name,
  type: "base",
  listRule: rules.list ?? null,
  viewRule: rules.view ?? null,
  createRule: rules.create ?? null,
  updateRule: rules.update ?? null,
  deleteRule: rules.delete ?? null,
  fields,
  indexes: extra.indexes ?? [],
});

const adminOnly = { list: ADMIN, view: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN };
const publicRead = (flag) => ({
  list: flag ? `${flag} = true || ${ADMIN}` : "",
  view: flag ? `${flag} = true || ${ADMIN}` : "",
  create: ADMIN,
  update: ADMIN,
  delete: ADMIN,
});

const collections = [
  col(
    "user_roles",
    [text("user_id", { required: true }), text("role", { required: true }), created()],
    { list: `${OWN()} || ${ADMIN}`, view: `${OWN()} || ${ADMIN}`, create: ADMIN, update: ADMIN, delete: ADMIN },
    { indexes: ["CREATE UNIQUE INDEX `idx_user_roles_pair` ON `user_roles` (`user_id`, `role`)"] },
  ),
  col(
    "profiles",
    [text("user_id", { required: true }), text("display_name"), text("avatar_url"), created(), updated()],
    {
      list: `${OWN()} || ${ADMIN}`,
      view: `${OWN()} || ${ADMIN}`,
      create: `${SIGNED_IN} && @request.body.user_id = @request.auth.id`,
      update: OWN(),
      delete: ADMIN,
    },
    { indexes: ["CREATE UNIQUE INDEX `idx_profiles_user` ON `profiles` (`user_id`)"] },
  ),
  col(
    "candidates",
    [
      text("full_name", { required: true }),
      text("whatsapp_number", { required: true }),
      text("email"),
      text("city_country"),
      text("profession"),
      text("education_level"),
      num("graduation_year"),
      num("experience_years"),
      text("specialty"),
      text("license_status"),
      text("english_level"),
      text("english_capability"),
      json("target_countries"),
      text("availability"),
      text("cv_link"),
      bool("consent_contact"),
      bool("consent_privacy"),
      text("pipeline_status"),
      text("journey_stage"),
      text("date_of_birth"),
      text("university"),
      text("str_active_number"),
      bool("email_verified"),
      bool("whatsapp_verified"),
      json("motivations"),
      text("motivation_story"),
      json("challenges"),
      text("challenge_story"),
      json("help_needed"),
      text("assigned_support_agent"),
      text("device_type"),
      text("user_id"),
      created(),
    ],
    {
      list: `${OWN()} || ${ADMIN} || (${CLAIMABLE})`,
      view: `${OWN()} || ${ADMIN} || (${CLAIMABLE})`,
      create: `@request.body.user_id:isset = false || (${SIGNED_IN} && @request.body.user_id = @request.auth.id)`,
      // Owners may edit their own details and link an unlinked record that has their email,
      // but never change their own stage/status.
      update:
        `${ADMIN} || (${OWN()} && @request.body.journey_stage:isset = false && @request.body.pipeline_status:isset = false && @request.body.assigned_support_agent:isset = false && @request.body.user_id:isset = false)` +
        ` || (${CLAIMABLE} && @request.body.user_id = @request.auth.id)`,
      delete: ADMIN,
    },
    { indexes: ["CREATE INDEX `idx_candidates_user` ON `candidates` (`user_id`)", "CREATE INDEX `idx_candidates_email` ON `candidates` (`email`)"] },
  ),
  col(
    "candidate_documents",
    [
      text("candidate_id", { required: true }),
      text("user_id", { required: true }),
      text("file_name", { required: true }),
      text("file_path", { required: true }),
      text("file_type"),
      num("file_size_bytes"),
      { type: "autodate", name: "uploaded_at", onCreate: true, onUpdate: false },
    ],
    {
      list: `${OWN()} || ${ADMIN}`,
      view: `${OWN()} || ${ADMIN}`,
      create: `${SIGNED_IN} && @request.body.user_id = @request.auth.id`,
      delete: `${OWN()} || ${ADMIN}`,
    },
  ),
  col(
    "employer_inquiries",
    [
      text("company_name"),
      text("contact_name"),
      text("email"),
      text("phone"),
      text("country"),
      num("nurses_needed"),
      json("specialties_needed"),
      text("message"),
      text("status"),
      text("institution_name"),
      text("institutional_email"),
      text("title"),
      text("contact_mobile"),
      text("workforce_needs"),
      text("preferred_timeline"),
      text("employer_status"),
      created(),
      updated(),
    ],
    { list: ADMIN, view: ADMIN, create: "", update: ADMIN, delete: ADMIN },
  ),
  col(
    "chat_messages",
    [
      text("visitor_name", { required: true }),
      text("visitor_email"),
      text("visitor_phone"),
      text("message", { required: true }),
      text("status"),
      text("admin_notes"),
      date("resolved_at"),
      text("resolved_by"),
      created(),
      updated(),
    ],
    { list: ADMIN, view: ADMIN, create: "", update: ADMIN, delete: ADMIN },
  ),
  col(
    "chat_escalation_tickets",
    [
      text("conversation_id"),
      text("name"),
      text("email"),
      text("whatsapp"),
      text("issue_summary", { required: true }),
      text("priority"),
      text("status"),
      text("assigned_to"),
      date("first_response_at"),
      date("resolved_at"),
      created(),
    ],
    { list: ADMIN, view: ADMIN, create: "", update: ADMIN, delete: ADMIN },
  ),
  col(
    "webinars",
    [
      text("title", { required: true }),
      text("subtitle"),
      text("description"),
      text("topic"),
      text("cost"),
      text("schedule"),
      text("contact_email"),
      text("register_link"),
      bool("is_published"),
      bool("is_featured"),
      json("learn_items"),
      text("cover_image_url"),
      text("event_date"),
      num("order_index"),
      text("slug"),
      text("speaker_name"),
      text("speaker_bio"),
      text("speaker_photo_url"),
      created(),
      updated(),
    ],
    publicRead("is_published"),
    { indexes: ["CREATE INDEX `idx_webinars_slug` ON `webinars` (`slug`)"] },
  ),
  col(
    "webinar_registrations",
    [
      text("webinar_id", { required: true }),
      text("full_name", { required: true }),
      text("email", { required: true }),
      text("whatsapp", { required: true }),
      text("notes"),
      { type: "autodate", name: "registered_at", onCreate: true, onUpdate: false },
    ],
    { list: ADMIN, view: ADMIN, create: "", update: null, delete: ADMIN },
    { indexes: ["CREATE INDEX `idx_webinar_regs_webinar` ON `webinar_registrations` (`webinar_id`)"] },
  ),
  col(
    "content_items",
    [
      text("type", { required: true }),
      text("title", { required: true }),
      text("slug", { required: true }),
      text("excerpt"),
      text("body"),
      json("tags"),
      text("cover_image_url"),
      bool("published"),
      text("publish_date"),
      text("country_focus"),
      created(),
      updated(),
    ],
    publicRead("published"),
    { indexes: ["CREATE UNIQUE INDEX `idx_content_items_slug` ON `content_items` (`slug`)"] },
  ),
  col(
    "quickstart_chapters",
    [
      text("title", { required: true }),
      text("slug", { required: true }),
      text("summary"),
      text("body"),
      num("order_index"),
      bool("is_published"),
      created(),
      updated(),
    ],
    publicRead("is_published"),
    { indexes: ["CREATE UNIQUE INDEX `idx_quickstart_slug` ON `quickstart_chapters` (`slug`)"] },
  ),
  col(
    "faq_items",
    [text("question", { required: true }), text("answer", { required: true }), text("category"), num("priority"), created(), updated()],
    { list: "", view: "", create: ADMIN, update: ADMIN, delete: ADMIN },
  ),
  col(
    "site_settings",
    [text("key", { required: true }), text("value"), text("description"), created(), updated()],
    { list: "", view: "", create: ADMIN, update: ADMIN, delete: ADMIN },
    { indexes: ["CREATE UNIQUE INDEX `idx_site_settings_key` ON `site_settings` (`key`)"] },
  ),
  col(
    "social_links",
    [text("instagram_url"), text("tiktok_url"), text("linkedin_url"), created(), updated()],
    { list: "", view: "", create: ADMIN, update: ADMIN, delete: ADMIN },
  ),
  col(
    "whatsapp_groups",
    [text("segment_name", { required: true }), text("description"), text("join_link"), bool("is_active"), num("order_index"), created(), updated()],
    publicRead("is_active"),
  ),
  col(
    "pathways",
    [
      text("title", { required: true }),
      text("slug", { required: true }),
      text("country"),
      text("short_summary"),
      json("requirements"),
      json("timeline_steps"),
      json("documents_checklist"),
      json("faq"),
      bool("is_active"),
      num("order_index"),
      created(),
      updated(),
    ],
    publicRead("is_active"),
    { indexes: ["CREATE UNIQUE INDEX `idx_pathways_slug` ON `pathways` (`slug`)"] },
  ),
  // Replacements for the Supabase Storage buckets "avatars" (public) and "candidate-documents" (private).
  col(
    "avatar_files",
    [
      text("path", { required: true }),
      text("user_id", { required: true }),
      { type: "file", name: "file", maxSelect: 1, maxSize: 5242880, protected: false, mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"] },
      created(),
      updated(),
    ],
    {
      list: "",
      view: "",
      create: `${SIGNED_IN} && @request.body.user_id = @request.auth.id`,
      update: OWN(),
      delete: `${OWN()} || ${ADMIN}`,
    },
    { indexes: ["CREATE UNIQUE INDEX `idx_avatar_files_path` ON `avatar_files` (`path`)"] },
  ),
  col(
    "document_files",
    [
      text("path", { required: true }),
      text("user_id", { required: true }),
      { type: "file", name: "file", maxSelect: 1, maxSize: 20971520, protected: true },
      created(),
      updated(),
    ],
    {
      list: `${OWN()} || ${ADMIN}`,
      view: `${OWN()} || ${ADMIN}`,
      create: `${SIGNED_IN} && @request.body.user_id = @request.auth.id`,
      update: OWN(),
      delete: `${OWN()} || ${ADMIN}`,
    },
    { indexes: ["CREATE UNIQUE INDEX `idx_document_files_path` ON `document_files` (`path`)"] },
  ),
];

// The dashboard importer requires an id on every collection.
collections.forEach((c, i) => {
  c.id = `pbc_${String(3000000000 + i + 1)}`;
});

writeFileSync(new URL("./collections.json", import.meta.url), JSON.stringify(collections, null, 2) + "\n");
console.log(`Wrote ${collections.length} collections`);
