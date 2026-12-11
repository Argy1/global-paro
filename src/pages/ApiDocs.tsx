import { Layout } from "@/components/layout/Layout";

const API = "https://globalparo.com/api";

const collections: { name: string; read: string; write: string; notes: string }[] = [
  { name: "candidates", read: "Admin, or the candidate who owns the record", write: "Anyone can submit; admin or owner can edit", notes: "Registration form. Owners cannot change their own journey stage or status." },
  { name: "candidate_documents", read: "Admin or owner", write: "Signed-in owner", notes: "Metadata for files in document_files (private)." },
  { name: "employer_inquiries", read: "Admin", write: "Anyone can submit", notes: "Employer landing page form." },
  { name: "webinars", read: "Public when is_published = true", write: "Admin", notes: "Webinar pages and listings." },
  { name: "webinar_registrations", read: "Admin", write: "Anyone can submit", notes: "Webinar sign-ups." },
  { name: "quickstart_chapters / content_items", read: "Public when published", write: "Admin", notes: "Quickstart guide content." },
  { name: "faq_items, site_settings, social_links", read: "Public", write: "Admin", notes: "Help center and site configuration." },
  { name: "whatsapp_groups, pathways", read: "Public when active", write: "Admin", notes: "Community groups and country pathways." },
  { name: "chat_messages, chat_escalation_tickets", read: "Admin", write: "Anyone can submit", notes: "Chat hand-off to the support team." },
  { name: "profiles, user_roles", read: "Owner (admin for roles)", write: "Owner / admin", notes: "User profile and admin role." },
  { name: "avatar_files, document_files", read: "avatar_files public; document_files owner/admin", write: "Signed-in owner", notes: "File storage (profile pictures, candidate documents)." },
];

const examples: { title: string; code: string }[] = [
  {
    title: "List published webinars",
    code: `curl "${API}/collections/webinars/records?filter=(is_published=true)&sort=order_index"`,
  },
  {
    title: "Submit an employer inquiry",
    code: `curl -X POST "${API}/collections/employer_inquiries/records" \\
  -H "Content-Type: application/json" \\
  -d '{"institution_name":"Example Hospital","institutional_email":"hr@example.com","contact_name":"Jane Tan","contact_mobile":"+6590000000","nurses_needed":10}'`,
  },
  {
    title: "Sign in",
    code: `curl -X POST "${API}/collections/users/auth-with-password" \\
  -H "Content-Type: application/json" \\
  -d '{"identity":"you@example.com","password":"your-password"}'`,
  },
  {
    title: "Ask the AI assistant",
    code: `curl -X POST "https://globalparo.com/chat-api.php" \\
  -H "Content-Type: application/json" \\
  -d '{"messages":[{"role":"user","content":"How do I register?"}],"lang":"en"}'`,
  },
];

export default function ApiDocs() {
  return (
    <Layout>
      <section className="container max-w-4xl py-12 space-y-10">
        <header className="space-y-3">
          <h1 className="text-3xl font-extrabold text-foreground">API Documentation</h1>
          <p className="text-muted-foreground">
            Global PARO runs on <a className="underline" href="https://pocketbase.io/docs/api-records/" target="_blank" rel="noopener noreferrer">PocketBase</a>.
            Every collection below follows the standard PocketBase records API. Access is decided by the rules of each collection; protected
            endpoints need an <code>Authorization</code> header with the token returned by sign-in.
          </p>
          <div className="rounded-lg border border-border bg-card px-4 py-3 font-mono text-sm break-all">{API}</div>
        </header>

        <div className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">Collections and access</h2>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">Collection</th>
                  <th className="px-4 py-3 font-semibold">Read</th>
                  <th className="px-4 py-3 font-semibold">Write</th>
                  <th className="px-4 py-3 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {collections.map((c) => (
                  <tr key={c.name} className="border-t border-border align-top">
                    <td className="px-4 py-3 font-mono text-xs">{c.name}</td>
                    <td className="px-4 py-3">{c.read}</td>
                    <td className="px-4 py-3">{c.write}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">Examples</h2>
          {examples.map((e) => (
            <div key={e.title} className="space-y-2">
              <h3 className="font-semibold text-foreground">{e.title}</h3>
              <pre className="overflow-x-auto rounded-lg bg-[#0C2531] p-4 text-xs text-white">{e.code}</pre>
            </div>
          ))}
        </div>
      </section>
    </Layout>
  );
}
