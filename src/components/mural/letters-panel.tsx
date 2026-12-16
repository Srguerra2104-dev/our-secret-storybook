import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Feather, Loader2, Mail, MailOpen, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(value));
}

type Props = { coupleId: string; letters: Tables<"letters">[]; profiles: Tables<"profiles">[] };

export function LettersPanel({ coupleId, letters, profiles }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newOpen, setNewOpen] = useState(false);
  const [selected, setSelected] = useState<Tables<"letters"> | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const authorName = (id: string) => profiles.find((profile) => profile.id === id)?.display_name ?? "Meu amor";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setBusy(true); setError("");
    const { error: insertError } = await supabase.from("letters").insert({ couple_id: coupleId, author_id: user.id, title: title.trim(), body: body.trim() });
    if (insertError) setError(insertError.message);
    else {
      await queryClient.invalidateQueries({ queryKey: ["letters", coupleId] });
      toast.success("Sua carta foi deixada entre estas páginas.");
      setTitle(""); setBody(""); setNewOpen(false);
    }
    setBusy(false);
  }

  return (
    <section className="page-enter">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-primary">Correspondência secreta</p><h1 className="font-serif text-4xl font-semibold sm:text-5xl">Cartas entre nós</h1><p className="mt-2 text-sm text-muted-foreground">Palavras que merecem ser relidas com calma.</p></div>
        <Button size="lg" className="w-full sm:w-auto" onClick={() => setNewOpen(true)}><Feather />Escrever uma carta</Button>
      </div>

      {letters.length === 0 ? <div className="letter-card rounded-lg border border-border px-6 py-20 text-center"><Mail className="mx-auto mb-5 size-10 text-primary" /><h2 className="font-serif text-3xl font-semibold">Há um envelope esperando por você</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">Escreva a primeira carta e deixe aqui aquilo que às vezes é difícil dizer em voz alta.</p><Button variant="outline" className="mt-6" onClick={() => setNewOpen(true)}><Plus />Escrever a primeira carta</Button></div>
      : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{letters.map((letter) => <button type="button" key={letter.id} onClick={() => setSelected(letter)} className="letter-card group min-w-0 cursor-pointer rounded-sm border border-border p-5 text-left transition hover:-translate-y-1 hover:shadow-xl sm:p-7"><div className="mb-8 flex flex-wrap items-center justify-between gap-3"><Mail className="size-6 text-primary transition group-hover:hidden" /><MailOpen className="hidden size-6 text-primary group-hover:block" /><span className="text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">{formatDate(letter.created_at)}</span></div><h2 className="break-words font-serif text-3xl font-semibold leading-tight">{letter.title}</h2><p className="mt-4 line-clamp-4 font-serif text-lg leading-7 text-ink-soft">{letter.body}</p><div className="mt-8 border-t border-border pt-4 text-xs text-muted-foreground">Com carinho, <span className="font-semibold text-foreground">{authorName(letter.author_id)}</span></div></button>)}</div>}

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="paper-surface max-w-2xl">
          <div><p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">Palavras para guardar</p><DialogTitle className="font-serif text-3xl font-semibold">Escreva com o coração</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">Esta carta ficará guardada no diário de vocês dois.</DialogDescription></div>
          <form onSubmit={submit} className="space-y-5"><div><label htmlFor="letter-title" className="form-label">Título da carta</label><input id="letter-title" className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Para ler quando sentir saudade" required maxLength={100} /></div><div><label htmlFor="letter-body" className="form-label">Sua mensagem</label><textarea id="letter-body" className="form-textarea min-h-56 bg-card/60 font-serif text-lg leading-8" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Meu amor, hoje eu queria te contar..." required maxLength={10000} /></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex justify-end"><Button type="submit" size="lg" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Send />}Deixar no diário</Button></div></form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="paper-surface max-w-2xl">
          {selected && <article><div className="mb-8 flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-muted-foreground"><MailOpen className="size-5 text-primary" />{formatDate(selected.created_at)}</div><DialogTitle className="break-words pr-8 font-serif text-3xl font-semibold sm:text-4xl">{selected.title}</DialogTitle><DialogDescription className="sr-only">Carta escrita por {authorName(selected.author_id)}</DialogDescription><p className="mt-8 whitespace-pre-wrap font-serif text-xl leading-9 text-ink-soft">{selected.body}</p><footer className="mt-10 border-t border-border pt-5 text-right font-serif text-xl italic">Com todo meu amor,<br /><strong>{authorName(selected.author_id)}</strong></footer></article>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
