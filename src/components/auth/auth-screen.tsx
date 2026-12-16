import { useState, type FormEvent } from "react";
import { BookOpen, Heart, KeyRound, Loader2, Mail } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Mode = "signin" | "signup" | "forgot";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function friendlyError(message: string) {
  if (message.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
  if (message.includes("User already registered")) return "Este e-mail já tem uma conta. Tente entrar.";
  if (message.includes("at least 6")) return "A senha precisa ter pelo menos 6 caracteres.";
  return message;
}

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("Enviamos um link para você criar uma nova senha. Confira também o spam.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) setNotice("Sua conta foi criada! Abra o e-mail de confirmação para entrar no diário.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (caught) {
      setError(friendlyError(caught instanceof Error ? caught.message : "Não foi possível continuar. Tente novamente."));
    } finally {
      setBusy(false);
    }
  }

  async function socialSignIn(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) setError(friendlyError(result.error.message));
    if (!result.redirected) setBusy(false);
  }

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setNotice("");
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="book-cover relative flex min-h-[300px] items-center justify-center overflow-hidden px-6 py-10 text-center text-sidebar-foreground sm:py-16 lg:min-h-screen lg:px-16">
        <div className="relative z-10 flex max-w-lg flex-col items-center page-enter">
          <p className="mb-7 text-[0.6rem] font-medium uppercase tracking-[0.25em] text-sidebar-foreground/60 sm:mb-10 sm:text-[0.65rem] sm:tracking-[0.4em]">Edição especial · Nº 01</p>
          <div className="book-ornament mb-8 sm:mb-12"><BookOpen className="size-7" strokeWidth={1.2} /></div>
          <p className="mb-3 font-serif text-xl italic text-gold">Um romance escrito a quatro mãos</p>
          <h1 className="font-serif text-4xl leading-[0.95] font-medium tracking-tight sm:text-6xl lg:text-7xl">O diário da<br /><em className="text-gold">“Catita”</em></h1>
          <div className="my-8 h-px w-24 bg-gold/60" />
          <p className="max-w-sm font-serif text-lg leading-7 text-sidebar-foreground/70">Toda grande história guarda pistas. As nossas estão entre fotografias, cartas e canções.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-center text-[0.55rem] uppercase tracking-[0.16em] text-sidebar-foreground/50 sm:mt-12 sm:gap-3 sm:text-[0.6rem] sm:tracking-[0.28em]"><Heart className="size-3 shrink-0 text-gold" /><span>Garoto Bobo + Pedra de Açúcar</span><Heart className="size-3 shrink-0 text-gold" /></div>
        </div>
      </section>

      <section className="paper-surface flex items-center justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="w-full max-w-md page-enter">
          <div className="mb-9">
            <p className="mb-3 text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-primary">Arquivo reservado</p>
            <h2 className="font-serif text-4xl font-semibold tracking-tight">{mode === "signup" ? "Abra o seu exemplar" : mode === "forgot" ? "Recuperar a chave" : "Entre na nossa história"}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{mode === "signup" ? "Crie sua conta para começar a preencher estas páginas." : mode === "forgot" ? "Enviaremos um link seguro para o seu e-mail." : "Este livro só pode ser aberto por vocês dois."}</p>
          </div>

          {notice ? (
            <div className="rounded-lg border border-gold/50 bg-secondary p-6 text-center">
              <Mail className="mx-auto mb-4 size-8 text-primary" />
              <h3 className="font-serif text-2xl font-semibold">Verifique seu e-mail</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{notice}</p>
              <Button variant="outline" className="mt-6" onClick={() => switchMode("signin")}>Voltar para entrar</Button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-5">
                {mode === "signup" && <div><label className="form-label" htmlFor="name">Como quer ser chamado(a)</label><input id="name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome ou apelido" required maxLength={60} /></div>}
                <div><label className="form-label" htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" required /></div>
                {mode !== "forgot" && <div><div className="flex items-center justify-between"><label className="form-label" htmlFor="password">Senha</label>{mode === "signin" && <button type="button" onClick={() => switchMode("forgot")} className="mb-2 cursor-pointer text-xs text-primary hover:underline">Esqueci a senha</button>}</div><input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" minLength={6} required /></div>}
                {error && <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : mode === "forgot" ? <KeyRound /> : <BookOpen />}{mode === "signup" ? "Criar minha conta" : mode === "forgot" ? "Enviar link de recuperação" : "Abrir o diário"}</Button>
              </form>

              {mode !== "forgot" && <>
                <div className="my-6 flex items-center gap-4"><span className="h-px flex-1 bg-border" /><span className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">ou continue com</span><span className="h-px flex-1 bg-border" /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button type="button" variant="provider" onClick={() => socialSignIn("google")} disabled={busy}><GoogleLogo />Google</Button>
                  <Button type="button" variant="outline" onClick={() => socialSignIn("lovable")} disabled={busy}><LovableMark className="size-[18px]" />Lovable</Button>
                </div>
              </>}

              <p className="mt-7 text-center text-sm text-muted-foreground">
                {mode === "signin" ? "Ainda não tem sua chave?" : mode === "signup" ? "Já tem uma conta?" : "Lembrou da senha?"}{" "}
                <button type="button" className="cursor-pointer font-semibold text-primary hover:underline" onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Criar conta" : "Entrar"}</button>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
