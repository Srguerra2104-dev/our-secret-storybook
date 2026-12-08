import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha — O diário da Catita" },
      { name: "description", content: "Crie uma nova senha para voltar ao diário privado do casal." },
      { property: "og:title", content: "Recuperar acesso ao diário da Catita" },
      { property: "og:description", content: "Defina uma nova senha para continuar sua história." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (hash.get("type") === "recovery") setStatus("ready");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setStatus("ready");
    });
    const timer = window.setTimeout(() => setStatus((current) => current === "checking" ? "invalid" : current), 4000);
    return () => { data.subscription.unsubscribe(); window.clearTimeout(timer); };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirmation) { setError("As senhas precisam ser iguais."); return; }
    setBusy(true); setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError(updateError.message);
    else { toast.success("Nova senha salva. Bem-vindo de volta ao diário!"); await navigate({ to: "/" }); }
    setBusy(false);
  }

  return <main className="book-cover flex min-h-screen items-center justify-center p-5 text-sidebar-foreground"><section className="relative z-10 w-full max-w-md rounded-xl border border-gold/35 bg-sidebar-accent/80 p-8 shadow-2xl backdrop-blur sm:p-10"><KeyRound className="mb-6 size-8 text-gold" /><p className="text-[0.62rem] uppercase tracking-[0.24em] text-gold">Recuperar a chave</p><h1 className="mt-3 font-serif text-4xl font-semibold">Uma nova senha</h1>{status === "checking" ? <div className="py-10 text-center"><Loader2 className="mx-auto size-6 animate-spin text-gold" /><p className="mt-3 text-sm text-sidebar-foreground/60">Abrindo seu link seguro...</p></div> : status === "invalid" ? <div><p className="mt-4 text-sm leading-6 text-sidebar-foreground/65">Este link é inválido ou já expirou. Volte ao início e peça uma nova recuperação de senha.</p><Button asChild variant="gold" className="mt-6 w-full"><Link to="/">Voltar ao diário</Link></Button></div> : <form onSubmit={submit} className="mt-7 space-y-5"><div><label htmlFor="new-password" className="mb-2 block text-xs font-medium text-sidebar-foreground/70">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" className="form-input border-sidebar-border bg-sidebar text-sidebar-foreground placeholder:text-sidebar-foreground/40" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required placeholder="Mínimo de 6 caracteres" /></div><div><label htmlFor="confirm-password" className="mb-2 block text-xs font-medium text-sidebar-foreground/70">Repita a nova senha</label><input id="confirm-password" type="password" autoComplete="new-password" className="form-input border-sidebar-border bg-sidebar text-sidebar-foreground placeholder:text-sidebar-foreground/40" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} minLength={6} required /></div>{error && <p role="alert" className="text-sm text-primary-foreground">{error}</p>}<Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <KeyRound />}Salvar e abrir o diário</Button></form>}</section></main>;
}
