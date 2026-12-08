import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, BadgeDollarSign, Check, CheckCircle2, Clock, FileCheck2, GraduationCap, Leaf, Loader2, ShieldCheck, Users } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { useSubmitEmployerInquiry } from "@/hooks/useEmployerInquiry";
import { toast } from "@/hooks/use-toast";
import heroNurse from "@/assets/employer-hero-nurse.jpg";

// Google Apps Script web app that appends each inquiry to the
// "Employer Inquiries - Landing Page (globalparo.com)" Google Sheet.
// See scripts/employer-inquiry-sheet.gs. Leave empty to skip the sheet copy.
const SHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbyBYjMqWrxg-drJH9pMitrDz4PG0CFb4jvWUPJNaqfYEzJNk967pnpNwT8M8-ypgK_W/exec";

// Resolves once the request has reached Apps Script; rejects on a network error.
// text/plain + no-cors avoids a CORS preflight that Apps Script can't answer.
function sendToSheet(payload: Record<string, string>) {
  return fetch(SHEET_WEBHOOK_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
    keepalive: true,
  });
}

const reasons = [
  { icon: FileCheck2, title: "Pre-Screened Talent", desc: "Verified profiles with licences & experience" },
  { icon: GraduationCap, title: "Comprehensive Preparation", desc: "Licensing, English & job readiness courses" },
  { icon: Users, title: "Ready-to-Work Pipeline", desc: "Connect with job-ready nurses, globally" },
  { icon: ShieldCheck, title: "Cost-Effective Solution", desc: "Reduce recruitment costs by at least 35%" },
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
  institution_name: string;
  institutional_email: string;
  contact_mobile: string;
  nurse_type: string;
  headcount: string;
};

const empty: FormState = { contact_name: "", institution_name: "", institutional_email: "", contact_mobile: "", nurse_type: "", headcount: "" };

const inputCls =
  "w-full rounded-[9px] border-[1.5px] bg-white px-3 py-2.5 text-[15px] text-[#0C2531] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#03989E]/20 focus-visible:border-[#03989E]";

const statCell = "flex items-center gap-[18px] px-[22px] py-4 md:px-7 md:py-1";
const statDivider = "border-t md:border-t-0 md:border-l border-[#DAE2E6]";

export default function WhatWeDoForEmployers() {
  const navigate = useNavigate();
  const submitInquiry = useSubmitEmployerInquiry();
  const [form, setForm] = useState<FormState>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const validate = () => {
    const e: Partial<Record<keyof FormState, string>> = {};
    (Object.keys(empty) as (keyof FormState)[]).forEach((k) => {
      if (!form[k].trim()) e[k] = "Required";
    });
    if (form.institutional_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.institutional_email)) e.institutional_email = "Enter a valid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<{ name: string; email: string } | null>(null);
  const [countdown, setCountdown] = useState(5);

  // After a successful submit, show the thank-you message for a few seconds,
  // then move on to the thank-you page.
  useEffect(() => {
    if (!sentTo) return;
    if (countdown <= 0) {
      navigate("/employer/thanks");
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [sentTo, countdown, navigate]);

  // The Google Sheet is the record of truth for inquiries. The Supabase copy
  // (admin dashboard) is best-effort, so its failure never blocks the visitor.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || sending) return;
    const hc = headcounts.find((h) => h.label === form.headcount);
    const data = {
      contact_name: form.contact_name.trim(),
      institution_name: form.institution_name.trim(),
      institutional_email: form.institutional_email.trim(),
      contact_mobile: form.contact_mobile.trim(),
    };
    setSending(true);
    submitInquiry.mutate({ ...data, nurses_needed: hc?.value, workforce_needs: `Nurse type: ${form.nurse_type}\nNurses needed: ${form.headcount}` });
    try {
      await sendToSheet({ ...data, nurse_type: form.nurse_type, headcount: form.headcount, page: window.location.href });
      setSending(false);
      setSentTo({ name: data.contact_name.split(" ")[0], email: data.institutional_email });
      document.getElementById("inquiry")?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      setSending(false);
      toast({ title: "Submission failed", description: "Please check your connection and try again.", variant: "destructive" });
    }
  };

  const errorText = (k: keyof FormState) =>
    errors[k] && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors[k]}</p>;

  const field = (k: keyof FormState, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, full = false) => (
    <div className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <label htmlFor={k} className="text-sm font-bold">{label} *</label>
      <input id={k} value={form[k]} onChange={set(k)} maxLength={255} className={`${inputCls} ${errors[k] ? "border-destructive" : "border-[#DAE2E6]"}`} {...props} />
      {errorText(k)}
    </div>
  );

  const select = (k: keyof FormState, label: string, options: string[]) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={k} className="text-sm font-bold">{label} *</label>
      <select id={k} value={form[k]} onChange={set(k)} className={`${inputCls} ${errors[k] ? "border-destructive" : "border-[#DAE2E6]"}`}>
        <option value="">Select…</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      {errorText(k)}
    </div>
  );

  return (
    <Layout>
      <div className="bg-[#F9F8F5] text-[#0C2531]">
        {/* Hero */}
        <section
          className="relative bg-white bg-no-repeat bg-cover bg-[position:78%_center] md:bg-right pb-[90px] md:pb-[110px]"
          style={{ backgroundImage: `url(${heroNurse})` }}
        >
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,.96)_0%,rgba(255,255,255,.92)_62%,rgba(255,255,255,.55)_100%)] md:bg-[linear-gradient(90deg,#fff_0%,rgba(255,255,255,.97)_30%,rgba(255,255,255,.75)_44%,rgba(255,255,255,0)_58%)]" />
          <div className="relative container max-w-6xl">
            <div className="max-w-[600px] pt-12 md:pt-16">
              <p className="flex items-center gap-3.5 text-sm font-bold tracking-[0.12em] uppercase text-[#03989E] after:content-[''] after:w-14 after:h-[1.5px] after:bg-[#03989E]">
                For Singapore Hospitals
              </p>
              <h1 className="font-heading font-extrabold text-[38px] sm:text-5xl lg:text-[62px] leading-[1.04] tracking-tight mt-[18px] mb-[22px]">
                Hire Faster.<br />Onboard Better.<br /><span className="text-[1em] leading-[inherit] text-[#03989E]">Build a Sustainable</span><br />Talent Pipeline.
              </h1>
              <p className="text-lg max-w-[44ch] mb-[30px]">
                Global PARO enables Singapore hospitals to access pre-screened, qualified international nurses, and delivers a cost-effective workforce solution.
              </p>
              <a href="#inquiry" className="inline-flex items-center gap-2 rounded-full bg-[#03989E] hover:bg-[#027a7f] px-[30px] py-[15px] text-[17px] font-bold text-white transition-colors">
                Get a Demo <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>

        <div className="container max-w-6xl">
          {/* Stats card */}
          <section aria-label="Results" className="relative z-10 -mt-[62px] grid md:grid-cols-3 rounded-[22px] border border-[#DAE2E6] bg-white py-2 md:py-[22px] md:px-2.5 shadow-[0_14px_36px_rgba(1,87,121,.10)]">
            <div className={statCell}>
              <Clock className="h-[52px] w-[52px] shrink-0 text-[#03989E]" strokeWidth={1.6} />
              <div>
                <p className="font-heading font-extrabold text-[38px] leading-none text-[#03989E]">50%</p>
                <p className="mt-1">Faster Hiring Time</p>
              </div>
            </div>
            <div className={`${statCell} ${statDivider}`}>
              <BadgeDollarSign className="h-[52px] w-[52px] shrink-0 text-[#03989E]" strokeWidth={1.6} />
              <div>
                <p className="font-heading font-extrabold text-[38px] leading-none text-[#03989E]">≥35%</p>
                <p className="mt-1">Lower Recruitment Cost</p>
              </div>
            </div>
            <div className={`${statCell} ${statDivider}`}>
              <Leaf className="h-[52px] w-[52px] shrink-0 text-[#03989E]" strokeWidth={1.6} />
              <p className="font-heading font-extrabold text-[21px] leading-[1.2] text-[#015779]">Sustainable<br />Talent Pipeline</p>
            </div>
          </section>

          {/* Why + form */}
          <div className="grid lg:grid-cols-[1fr_420px] gap-12 items-start pt-[52px] pb-[72px]">
            <section id="why">
              <h2 className="font-heading font-extrabold text-[32px] leading-tight tracking-tight after:content-[''] after:block after:w-14 after:h-0.5 after:bg-[#03989E] after:mt-3.5">
                Why Global PARO?
              </h2>
              <p className="text-[17px] max-w-[46ch] mt-[18px] mb-7">An AI-powered HealthEdTech platform to attract, prepare and match globally-ready nurses.</p>
              <ul className="grid grid-cols-2 md:grid-cols-4 gap-y-[26px] md:gap-y-0">
                {reasons.map((r, i) => (
                  <li key={r.title} className={`text-center px-3.5 border-[#DAE2E6] ${i % 2 === 1 ? "border-l" : ""} ${i === 2 ? "md:border-l" : ""}`}>
                    <div className="mx-auto mb-3.5 grid h-[72px] w-[72px] place-items-center rounded-2xl bg-[#E3F2F1] text-[#03989E]">
                      <r.icon className="h-[34px] w-[34px]" />
                    </div>
                    <h3 className="font-heading font-bold text-base leading-snug mb-1.5">{r.title}</h3>
                    <p className="text-[13.5px] leading-normal text-[#5C7A8A]">{r.desc}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section id="inquiry" className="scroll-mt-24 rounded-[18px] border border-[#DAE2E6] bg-white p-5 sm:p-[26px] shadow-[0_12px_30px_rgba(1,87,121,.08)]">
              {sentTo ? (
                <div role="status" aria-live="polite" className="flex flex-col items-center text-center py-8 sm:py-10">
                  <div className="grid h-[72px] w-[72px] place-items-center rounded-full bg-[#E3F2F1] text-[#03989E] mb-5">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <h2 className="font-heading font-extrabold text-2xl tracking-tight">Thank you, {sentTo.name}!</h2>
                  <p className="text-[15px] text-[#5C7A8A] mt-3 max-w-[34ch]">
                    Your request has been received. Our partnerships team will review your hiring needs and contact you at <span className="text-[15px] font-bold text-[#0C2531] break-words">{sentTo.email}</span> within 24 hours to discuss suitable candidates and next steps.
                  </p>
                  <div className="w-full max-w-[260px] h-1 rounded-full bg-[#E3F2F1] overflow-hidden mt-7">
                    <div className="h-full bg-[#03989E] transition-[width] duration-1000 ease-linear" style={{ width: `${((5 - countdown) / 5) * 100}%` }} />
                  </div>
                  <p className="text-xs text-[#5C7A8A] mt-2.5">Redirecting in {countdown}s…</p>
                  <button type="button" onClick={() => navigate("/employer/thanks")} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#015779] hover:underline">
                    Continue now <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
              <>
              <h2 className="font-heading font-extrabold text-2xl tracking-tight">Tell us what you need</h2>
              <div className="flex flex-wrap gap-[18px] text-[13.5px] text-[#5C7A8A] mt-2 mb-5">
                <span className="flex items-center gap-1.5"><Clock className="h-[15px] w-[15px] text-[#03989E]" />Takes 1 minute</span>
                <span className="flex items-center gap-1.5"><Check className="h-[15px] w-[15px] text-[#03989E]" />We reply within 24 hours</span>
              </div>

              <form onSubmit={handleSubmit} noValidate className="grid sm:grid-cols-2 gap-3.5">
                {field("contact_name", "Full name", { autoComplete: "name" }, true)}
                {field("institution_name", "Hospital / facility name", { autoComplete: "organization" }, true)}
                {field("institutional_email", "Work email", { type: "email", autoComplete: "email" })}
                {field("contact_mobile", "Phone / WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+65 …" })}
                {select("nurse_type", "Nurse type", nurseTypes)}
                {select("headcount", "Nurses needed", headcounts.map((h) => h.label))}
                <button
                  type="submit"
                  disabled={sending}
                  className="sm:col-span-2 mt-1 inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#015779] hover:bg-[#014764] py-[15px] font-bold text-white transition-colors disabled:opacity-60"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Get my shortlist <ArrowRight className="h-4 w-4" /></>}
                </button>
                <p className="sm:col-span-2 text-center text-xs text-[#5C7A8A]">Your details are used only to respond to this inquiry.</p>
              </form>
              </>
              )}
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}
