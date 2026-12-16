import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Disc3, Link2, Loader2, Music2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { parseSongUrl, providerLabel } from "@/lib/music";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MusicPlayer } from "@/components/music-player";

type Props = { coupleId: string; songs: Tables<"songs">[]; onChanged: () => Promise<void> };

export function SongsPanel({ coupleId, songs, onChanged }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setBusy(true); setError("");
    try {
      const parsed = parseSongUrl(url);
      const { error: insertError } = await supabase.from("songs").insert({ couple_id: coupleId, added_by: user.id, title: title.trim(), artist: artist.trim() || null, url: parsed.url, provider: parsed.provider });
      if (insertError) throw insertError;
      await queryClient.invalidateQueries({ queryKey: ["songs", coupleId] });
      toast.success("Mais uma canção entrou na trilha de vocês.");
      setTitle(""); setArtist(""); setUrl(""); setOpen(false);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível adicionar a música."); }
    setBusy(false);
  }

  async function remove(song: Tables<"songs">) {
    if (!window.confirm(`Remover “${song.title}” da trilha?`)) return;
    const { error } = await supabase.from("songs").delete().eq("id", song.id);
    if (error) { toast.error(error.message); return; }
    await onChanged();
    toast.success("Música removida.");
  }

  return (
    <section className="page-enter">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-primary">Trilha do nosso romance</p><h1 className="font-serif text-4xl font-semibold sm:text-5xl">Nossa trilha sonora</h1><p className="mt-2 text-sm text-muted-foreground">YouTube, Spotify ou arquivo de áudio — tudo reunido aqui.</p></div><Button size="lg" className="w-full sm:w-auto" onClick={() => setOpen(true)}><Plus />Adicionar música</Button></div>
      {songs.length === 0 ? <div className="rounded-xl border border-dashed border-input bg-card/50 px-6 py-20 text-center"><Disc3 className="mx-auto mb-5 size-12 text-primary" /><h2 className="font-serif text-3xl font-semibold">Qual é a música de vocês?</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">Cole um link do YouTube, Spotify ou MP3. Depois, você poderá escolhê-la para tocar junto de uma foto.</p><Button variant="outline" className="mt-6" onClick={() => setOpen(true)}><Link2 />Adicionar a primeira música</Button></div>
      : <div className="grid items-start gap-5 lg:grid-cols-2">{songs.map((song) => <div key={song.id} className="relative min-w-0 rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4"><div className="mb-3 flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.18em] text-muted-foreground"><Music2 className="size-3 text-gold" />{providerLabel(song.provider)}{song.added_by === user?.id && <button type="button" className="ml-auto cursor-pointer rounded-md p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" onClick={() => remove(song)} aria-label={`Remover ${song.title}`}><Trash2 className="size-4" /></button>}</div><MusicPlayer song={song} /></div>)}</div>}

      <Dialog open={open} onOpenChange={setOpen}><DialogContent><div><p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">Nova faixa</p><DialogTitle className="font-serif text-3xl font-semibold">Uma música, uma lembrança</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">O player aparece aqui e também nas fotos que usarem esta canção.</DialogDescription></div><form onSubmit={submit} className="space-y-5"><div><label htmlFor="song-url" className="form-label">Link da música</label><div className="relative"><Link2 className="absolute left-3 top-3.5 size-4 text-muted-foreground" /><input id="song-url" type="url" className="form-input pl-10" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." required /></div><p className="mt-2 text-xs leading-5 text-muted-foreground">Aceita YouTube, Spotify e links diretos para MP3, M4A, WAV ou OGG.</p></div><div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="song-title" className="form-label">Nome da música</label><input id="song-title" className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nossa música" required maxLength={100} /></div><div><label htmlFor="song-artist" className="form-label">Artista</label><input id="song-artist" className="form-input" value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Opcional" maxLength={100} /></div></div>{error && <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}<div className="flex justify-end"><Button type="submit" size="lg" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Disc3 />}Adicionar à trilha</Button></div></form></DialogContent></Dialog>
    </section>
  );
}
