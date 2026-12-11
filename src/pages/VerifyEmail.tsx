import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/i18n/LanguageContext";

type Status = "working" | "ok" | "failed";

// The verification email links to /verify-email?token=...
export default function VerifyEmail() {
  const { lang } = useTranslation();
  const [status, setStatus] = useState<Status>("working");
  const id = lang === "id";

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setStatus("failed");
      return;
    }
    supabase.auth.confirmVerification(token).then(({ error }) => setStatus(error ? "failed" : "ok"));
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted p-4">
      <div className="w-full max-w-md bg-card rounded-xl p-8 shadow-card border border-border text-center space-y-3">
        {status === "working" && <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />}
        {status === "ok" && (
          <>
            <CheckCircle className="h-12 w-12 text-primary mx-auto" />
            <h1 className="text-2xl font-extrabold text-foreground">{id ? "Email terverifikasi" : "Email verified"}</h1>
            <p className="text-sm text-muted-foreground">
              {id ? "Terima kasih. Silakan masuk untuk membuka portal kandidat." : "Thank you. Sign in to open your candidate portal."}
            </p>
          </>
        )}
        {status === "failed" && (
          <>
            <XCircle className="h-12 w-12 text-destructive mx-auto" />
            <h1 className="text-2xl font-extrabold text-foreground">{id ? "Tautan tidak valid" : "Link not valid"}</h1>
            <p className="text-sm text-muted-foreground">
              {id ? "Tautan verifikasi ini sudah kedaluwarsa atau tidak valid." : "This verification link has expired or is not valid."}
            </p>
          </>
        )}
        {status !== "working" && (
          <Button asChild variant="cta" className="mt-2">
            <Link to="/auth?redirect=portal">{id ? "Masuk" : "Sign in"}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
