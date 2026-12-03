import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Globe2, HeartHandshake, Loader2, Repeat, UserCheck, Workflow } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { useSubmitEmployerInquiry } from "@/hooks/useEmployerInquiry";
import { toast } from "@/hooks/use-toast";

const TEAL = "#03989E";
const BLUE = "#015779";

// Google Apps Script web app that appends each inquiry to the
// "Employer Inquiries - Landing Page (globalparo.com)" Google Sheet.
// See scripts/employer-inquiry-sheet.gs. Leave empty to skip the sheet copy.
const SHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbyBYjMqWrxg-drJH9pMitrDz4PG0CFb4jvWUPJNaqfYEzJNk967pnpNwT8M8-ypgK_W/exec";

function sendToSheet(payload: Record<string, string>) {
  if (!SHEET_WEBHOOK_URL) return;
  // text/plain + no-cors avoids a CORS preflight that Apps Script can't answer
  fetch(SHEET_WEBHOOK_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}

const benefits = [
  { icon: UserCheck, title: "Ready-to-work talent", desc: "Candidates are screened and prepared before you meet them: medical English, credential readiness, clinical and interview readiness." },
  { icon: Clock, title: "Faster hiring", desc: "Hiring timelines cut from 6–12 months to just 3–6 months." },
  { icon: Workflow, title: "Less recruitment burden", desc: "Your team focuses on care, not sourcing and screening." },
  { icon: Globe2, title: "Access to experienced & specialty nurses", desc: "A broader pool of qualified nurses from Indonesia and Southeast Asia." },
  { icon: HeartHandshake, title: "Better fit, longer stays", desc: "Stronger communication and cultural fit, so prepared nurses stay longer." },
  { icon: Repeat, title: "A predictable talent pipeline", desc: "Move from case-by-case hiring to a steady, repeatable channel." },
];

const stats = [
  { value: "2,000+", label: "healthcare professionals in our community" },
  { value: "up to 50%", label: "less time spent hiring" },
  { value: "3–6 mo", label: "hiring timeline, down from 6–12" },
];

const nurseTypes = ["Registered Nurse (RN)", "Enrolled Nurse (EN)", "Healthcare Assistant (HCA)", "Nursing Aide", "Specialty nurse", "Mix of roles"];
// label -> number stored in employer_inquiries.nurses_needed (upper bound of the range)
const headcounts: { label: string; value: number }[] = [
  { label: "1–5", value: 5 },
  { label: "6–15", value: 15 },
  { label: "16–30", value: 30 },
  { label: "30+", value: 31 },
];

type FormState = {
  contact_name: string;
  title: string;
  institution_name: string;
  institutional_email: string;
  contact_mobile: string;
  nurse_type: string;
  headcount: string;
  notes: string;
};

const empty: FormState = {
  contact_name: "",
  title: "",
  institution_name: "",
  institutional_email: "",
  contact_mobile: "",
  nurse_type: "",
  headcount: "",
  notes: "",
};

const inputCls =
  "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03989E]/40 focus-visible:border-[#03989E]";

export default function WhatWeDoForEmployers() {
  const navigate = useNavigate();
  const submitInquiry = useSubmitEmployerInquiry();
  const [form, setForm] = useState<FormState>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const validate = () => {
    const e: Partial<Record<keyof FormState, string>> = {};
    const required: (keyof FormState)[] = ["contact_name", "title", "institution_name", "institutional_email", "contact_mobile", "nurse_type", "headcount"];
    required.forEach((k) => {
      if (!form[k].trim()) e[k] = "Required";
    });
    if (form.institutional_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.institutional_email)) e.institutional_email = "Enter a valid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const hc = headcounts.find((h) => h.label === form.headcount);
    const summary = [`Nurse type: ${form.nurse_type}`, `Nurses needed: ${form.headcount}`, form.notes.trim() && `Notes: ${form.notes.trim()}`]
      .filter(Boolean)
      .join("\n");
    sendToSheet({
      contact_name: form.contact_name.trim(),
      title: form.title.trim(),
      institution_name: form.institution_name.trim(),
      institutional_email: form.institutional_email.trim(),
      contact_mobile: form.contact_mobile.trim(),
      nurse_type: form.nurse_type,
      headcount: form.headcount,
      notes: form.notes.trim(),
      page: window.location.href,
    });
    submitInquiry.mutate(
      {
        contact_name: form.contact_name.trim(),
        title: form.title.trim(),
        institution_name: form.institution_name.trim(),
        institutional_email: form.institutional_email.trim(),
        contact_mobile: form.contact_mobile.trim(),
        nurses_needed: hc?.value,
        workforce_needs: summary,
      },
      {
        onSuccess: () => navigate("/employer/thanks"),
        onError: () => toast({ title: "Submission failed", description: "Please try again.", variant: "destructive" }),
      }
    );
  };

  const field = (k: keyof FormState, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, full = false) => (
    <div className={`space-y-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <label htmlFor={k} className="text-sm font-bold text-foreground">{label} *</label>
      <input id={k} value={form[k]} onChange={set(k)} maxLength={255} className={`${inputCls} ${errors[k] ? "border-destructive" : "border-input"}`} {...props} />
      {errors[k] && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors[k]}</p>}
    </div>
  );

  const select = (k: keyof FormState, label: string, options: string[]) => (
    <div className="space-y-1.5">
      <label htmlFor={k} className="text-sm font-bold text-foreground">{label} *</label>
      <select id={k} value={form[k]} onChange={set(k)} className={`${inputCls} ${errors[k] ? "border-destructive" : "border-input"}`}>
        <option value="">Select…</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      {errors[k] && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors[k]}</p>}
    </div>
  );

  return (
    <Layout>
      <section className="py-12 lg:py-20 text-white" style={{ background: TEAL }}>
        <div className="container max-w-6xl grid lg:grid-cols-[1.05fr_.95fr] gap-10 lg:gap-12 items-start">
          {/* Left: benefits */}
          <div>
            <p className="text-xs font-bold tracking-[0.16em] uppercase opacity-90">For hospital &amp; nursing home HR teams</p>
            <h1 className="font-heading font-black text-4xl lg:text-5xl leading-[1.06] tracking-tight mt-3 mb-4">
              Fill your nursing vacancies with pre-screened talent.
            </h1>
            <p className="text-lg opacity-95 max-w-xl mb-8">
              A prepared talent pipeline, not just a candidate list. We source, screen and prepare nurses so your team only interviews candidates ready for your requirements.
            </p>

            <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-4 mb-8">
              {benefits.map((b) => (
                <li key={b.title} className="flex gap-4 items-start">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <b.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold leading-snug">{b.title}</p>
                    <p className="text-sm opacity-90">{b.desc}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl bg-white/15 px-4 py-3">
                  <p className="font-heading font-black text-2xl leading-none">{s.value}</p>
                  <p className="text-xs opacity-90 mt-1">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: short form */}
          <div id="inquiry" className="bg-card text-foreground rounded-2xl p-6 lg:p-8 shadow-2xl">
            <h2 className="font-heading font-extrabold text-2xl">Tell us what you need</h2>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-2 mb-6">
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" style={{ color: TEAL }} />Takes 1 minute</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" style={{ color: TEAL }} />We reply within 24 hours</span>
            </div>

            <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-4">
              {field("contact_name", "Full name", { autoComplete: "name" })}
              {field("title", "Job title", { autoComplete: "organization-title", placeholder: "e.g. HR Manager" })}
              {field("institution_name", "Hospital / facility name", { autoComplete: "organization" }, true)}
              {field("institutional_email", "Work email", { type: "email", autoComplete: "email" })}
              {field("contact_mobile", "Phone / WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+65 …" })}
              {select("nurse_type", "Nurse type", nurseTypes)}
              {select("headcount", "Nurses needed", headcounts.map((h) => h.label))}
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="notes" className="text-sm font-bold text-foreground">
                  Anything we should know? <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <textarea id="notes" value={form.notes} onChange={set("notes")} maxLength={2000} placeholder="Specialty, units, start date…" className={`${inputCls} border-input min-h-[80px] resize-y`} />
              </div>
              <button
                type="submit"
                disabled={submitInquiry.isPending}
                className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ background: BLUE }}
              >
                {submitInquiry.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Get my shortlist <ArrowRight className="h-4 w-4" /></>}
              </button>
              <p className="sm:col-span-2 text-center text-xs text-muted-foreground">Your details are used only to respond to this inquiry.</p>
            </form>
          </div>
        </div>
      </section>
    </Layout>
  );
}
