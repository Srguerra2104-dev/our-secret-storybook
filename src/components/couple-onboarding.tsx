import { useState, type FormEvent } from "react";
import { BookHeart, KeyRound, Loader2, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function CoupleOnboarding() {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"create" | "join">("create");
  const [name, setName] = useState("O diário da “Catita”");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = tab === "create"
      ? await supabase.rpc("create_couple", { p_name: name })
      : await supabase.rpc("join_couple", { p_invite_code: code });
    if (result.error) setError(result.error.message);
    else await queryClient.invalidateQueries({ queryKey: ["couple", user?.id] });
    setBusy(false);
  }

  return (
    <main className="paper-surface flex min-h-screen items-center justify-center p-5">
      <section className="w-full max-w-xl rounded-xl border border-border bg-card p-7 text-center shadow-xl sm:p-10">
        <div className="mx-auto mb-6 grid size-14 place-items-center rounded-full bg-secondary text-primary"><BookHeart className="size-7" /></div>
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-primary">Primeira página</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold">Onde a história começa?</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">Crie o diário e convide seu amor, ou use o código que você recebeu para entrar no mesmo exemplar.</p>
        <div className="my-8 grid grid-cols-2 rounded-lg bg-secondary p-1">
          <button type="button" onClick={() => { setTab("create"); setError(""); }} className={`cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition ${tab === "create" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Criar o diário</button>
          <button type="button" onClick={() => { setTab("join"); setError(""); }} className={`cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition ${tab === "join" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Tenho um convite</button>
        </div>
        <form onSubmit={submit} className="text-left">
          {tab === "create" ? <div><label htmlFor="couple-name" className="form-label">Nome do diário</label><input id="couple-name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} /></div> : <div><label htmlFor="invite-code" className="form-label">Código do convite</label><input id="invite-code" className="form-input text-center font-mono text-lg uppercase tracking-[0.3em]" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC12345" required maxLength={8} /><p className="mt-2 text-xs text-muted-foreground">Peça o código de 8 caracteres para quem criou o diário.</p></div>}
          {error && <p role="alert" className="mt-4 rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : tab === "create" ? <Plus /> : <KeyRound />}{tab === "create" ? "Criar nosso diário" : "Entrar no diário"}</Button>
        </form>
        <button type="button" onClick={signOut} className="mt-6 cursor-pointer text-xs text-muted-foreground hover:text-foreground">Entrar com outra conta</button>
      </section>
    </main>
  );
}
