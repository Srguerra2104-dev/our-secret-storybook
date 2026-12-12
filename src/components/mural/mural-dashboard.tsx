import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookHeart, BookOpen, CalendarDays, Camera, Check, Copy, Heart, ImagePlus, Loader2, LogOut, Mail, Music2, Play, Plus, Quote, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { usePrivateMedia } from "@/hooks/use-private-media";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MusicPlayer } from "@/components/music-player";
import { AddMemoryDialog } from "@/components/mural/add-memory-dialog";
import { LettersPanel } from "@/components/mural/letters-panel";
import { SongsPanel } from "@/components/mural/songs-panel";
import { ProfileAvatar, ProfileDialog } from "@/components/mural/profile-dialog";
import { AgendaPanel } from "@/components/mural/agenda-panel";

type CoupleData = { couple: Tables<"couples">; profiles: Tables<"profiles">[] };
type Tab = "mural" | "letters" | "songs" | "agenda";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}

function MemoryMedia({ memory, detail = false }: { memory: Tables<"memories">; detail?: boolean }) {
  const { data: url, isLoading } = usePrivateMedia(memory.media_path);
  if (isLoading) return <div className={`grid place-items-center bg-secondary ${detail ? "min-h-64" : "aspect-[4/3]"}`}><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>;
  if (!url) return <div className={`grid place-items-center bg-secondary ${detail ? "min-h-64" : "aspect-[4/3]"}`}><Camera className="size-8 text-muted-foreground" /></div>;
  if (memory.kind === "video") return <video src={url} className={`w-full bg-foreground object-contain ${detail ? "max-h-[60vh]" : "aspect-[4/3]"}`} controls={detail} playsInline preload="metadata" />;
  return <img src={url} alt={memory.title} className={`w-full object-cover ${detail ? "max-h-[65vh] rounded-lg" : "aspect-[4/3]"}`} />;
}

function MemoryCard({ memory, author, song, onOpen }: { memory: Tables<"memories">; author?: Tables<"profiles"> | undefined; song?: Tables<"songs"> | undefined; onOpen: () => void }) {
  return <button type="button" onClick={onOpen} className="memory-card cursor-pointer p-3 text-left"><span className="memory-tape" /><div className="relative overflow-hidden bg-secondary"><MemoryMedia memory={memory} />{memory.kind === "video" && <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-card/90 text-card-foreground shadow-lg"><Play className="size-4" /></span>}</div><div className="px-2 pb-3 pt-4"><div className="flex items-start justify-between gap-3"><h2 className="font-serif text-2xl font-semibold leading-tight">{memory.title}</h2>{memory.kind === "video" ? <Video className="mt-1 size-4 shrink-0 text-muted-foreground" /> : <Camera className="mt-1 size-4 shrink-0 text-muted-foreground" />}</div>{memory.caption && <p className="mt-2 line-clamp-2 font-serif text-lg leading-6 text-ink-soft">{memory.caption}</p>}{song && <div className="mt-4 flex items-center gap-2 rounded-md bg-secondary/65 px-3 py-2 text-xs text-secondary-foreground"><Music2 className="size-3 shrink-0 text-primary" /><span className="truncate">{song.title}</span></div>}<div className="mt-4 flex items-center gap-2 border-t border-border/70 pt-3"><ProfileAvatar profile={author} className="size-6 text-xs" /><span className="text-[0.65rem] font-medium text-muted-foreground">{author?.display_name ?? "Nós dois"}</span><time className="ml-auto text-[0.62rem] uppercase tracking-wide text-muted-foreground">{formatDate(memory.memory_date)}</time></div></div></button>;
}

export function MuralDashboard({ data }: { data: CoupleData }) {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const { couple, profiles } = data;
  const [tab, setTab] = useState<Tab>("mural");
  const [addOpen, setAddOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selected, setSelected] = useState<Tables<"memories"> | null>(null);
  const [copied, setCopied] = useState(false);
  const currentProfile = profiles.find((profile) => profile.id === user?.id);

  const memoriesQuery = useQuery({ queryKey: ["memories", couple.id], queryFn: async () => { const { data, error } = await supabase.from("memories").select("*").eq("couple_id", couple.id).order("memory_date", { ascending: false }); if (error) throw error; return data; } });
  const songsQuery = useQuery({ queryKey: ["songs", couple.id], queryFn: async () => { const { data, error } = await supabase.from("songs").select("*").eq("couple_id", couple.id).order("created_at", { ascending: false }); if (error) throw error; return data; } });
  const lettersQuery = useQuery({ queryKey: ["letters", couple.id], queryFn: async () => { const { data, error } = await supabase.from("letters").select("*").eq("couple_id", couple.id).order("created_at", { ascending: false }); if (error) throw error; return data; } });
  const memories = memoriesQuery.data ?? [];
  const songs = songsQuery.data ?? [];
  const letters = lettersQuery.data ?? [];
  const profileById = (id: string) => profiles.find((profile) => profile.id === id);
  const songById = (id: string | null) => songs.find((song) => song.id === id);
  const selectedSong = selected ? songById(selected.song_id) : undefined;
  const refreshAll = async () => { await Promise.all(["memories", "songs", "letters"].map((key) => queryClient.invalidateQueries({ queryKey: [key, couple.id] }))); };

  async function copyInvite() {
    try { await navigator.clipboard.writeText(couple.invite_code); setCopied(true); toast.success("Código copiado. Envie para seu amor!"); setTimeout(() => setCopied(false), 2000); }
    catch { toast.error(`Seu código é ${couple.invite_code}`); }
  }

  async function removeMemory(memory: Tables<"memories">) {
    if (!window.confirm(`Remover “${memory.title}” do diário?`)) return;
    const { error } = await supabase.from("memories").delete().eq("id", memory.id);
    if (error) { toast.error(error.message); return; }
    await supabase.storage.from("memorias").remove([memory.media_path]);
    setSelected(null);
    await queryClient.invalidateQueries({ queryKey: ["memories", couple.id] });
    toast.success("Memória removida.");
  }

  const navItems = [
    { id: "mural" as const, label: "Nosso mural", icon: BookOpen, count: memories.length },
    { id: "letters" as const, label: "Cartinhas", icon: Mail, count: letters.length },
    { id: "songs" as const, label: "Nossa trilha", icon: Music2, count: songs.length },
    { id: "agenda" as const, label: "Nossa agenda", icon: CalendarDays, count: null },
  ];

  return <main className="min-h-screen bg-background lg:grid lg:grid-cols-[270px_1fr]">
    <aside className="relative flex flex-col overflow-hidden bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen">
      <div className="flex items-center gap-4 border-b border-sidebar-border px-6 py-6 lg:px-7 lg:py-8"><div className="grid size-11 shrink-0 place-items-center rounded-sm border border-gold/50 text-gold"><BookHeart className="size-5" /></div><div><p className="font-serif text-xl leading-5">{couple.name}</p><p className="mt-1 text-[0.55rem] uppercase tracking-[0.24em] text-sidebar-foreground/50">Garoto Bobo + Pedra de Açúcar</p></div></div>
      <nav className="flex gap-2 overflow-x-auto px-4 py-4 lg:flex-col lg:px-5 lg:py-8" aria-label="Seções do diário">{navItems.map((item) => <button type="button" key={item.id} onClick={() => setTab(item.id)} className={`flex shrink-0 cursor-pointer items-center gap-3 rounded-md px-4 py-3 text-sm transition lg:w-full ${tab === item.id ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm" : "text-sidebar-foreground/60 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"}`}><item.icon className="size-4" /><span>{item.label}</span>{item.count !== null && <span className="ml-auto hidden rounded-full bg-sidebar-border px-2 py-0.5 text-[0.6rem] lg:block">{item.count}</span>}</button>)}</nav>
      <div className="hidden px-7 lg:block"><div className="border-t border-sidebar-border pt-6"><p className="text-[0.6rem] uppercase tracking-[0.2em] text-sidebar-foreground/50">Convite para o diário</p><button type="button" onClick={copyInvite} className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-md border border-dashed border-gold/40 bg-sidebar-accent/50 px-4 py-3 text-left"><span className="font-mono text-sm tracking-[0.18em] text-gold">{couple.invite_code}</span>{copied ? <Check className="size-4 text-gold" /> : <Copy className="size-4 text-gold" />}</button><p className="mt-3 text-[0.68rem] leading-5 text-sidebar-foreground/45">Compartilhe somente com seu amor. O diário comporta vocês dois.</p></div></div>
      <div className="mt-auto hidden px-5 pb-6 pt-8 lg:block"><div className="mb-6 flex items-start gap-3 px-2 text-sidebar-foreground/45"><Quote className="mt-1 size-4 shrink-0 text-gold" /><p className="font-serif text-base italic leading-6">“E no fim, todas as pistas levavam a você.”</p></div><div className="flex items-center gap-3 border-t border-sidebar-border pt-5"><button type="button" onClick={() => setProfileOpen(true)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"><ProfileAvatar profile={currentProfile} /><span className="min-w-0"><span className="block truncate text-xs font-semibold">{currentProfile?.display_name ?? "Meu perfil"}</span><span className="text-[0.6rem] text-sidebar-foreground/45">Editar perfil</span></span></button><button type="button" onClick={signOut} className="cursor-pointer rounded-md p-2 text-sidebar-foreground/50 transition hover:bg-sidebar-accent hover:text-sidebar-foreground" aria-label="Sair do diário"><LogOut className="size-4" /></button></div></div>
      <div className="flex items-center justify-between border-t border-sidebar-border px-5 py-3 lg:hidden"><button type="button" className="flex cursor-pointer items-center gap-2 text-xs" onClick={copyInvite}><Copy className="size-3 text-gold" /> Convite: <span className="font-mono text-gold">{couple.invite_code}</span></button><div className="flex"><button type="button" onClick={() => setProfileOpen(true)} className="cursor-pointer p-2" aria-label="Editar perfil"><ProfileAvatar profile={currentProfile} className="size-7" /></button><button type="button" onClick={signOut} className="cursor-pointer p-2" aria-label="Sair"><LogOut className="size-4" /></button></div></div>
    </aside>

    <div className="paper-surface min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-10"><div className="mx-auto max-w-[1400px]">
      {tab === "mural" && <section className="page-enter">
        <header className="relative mb-9 overflow-hidden rounded-xl border border-border bg-card/70 px-6 py-8 shadow-sm sm:px-9 sm:py-10"><div className="chapter-number pointer-events-none absolute -right-2 bottom-0">01</div><div className="relative z-10 max-w-2xl"><p className="mb-3 flex items-center gap-2 text-[0.62rem] font-semibold uppercase tracking-[0.25em] text-primary"><Heart className="size-3" /> Nosso arquivo de momentos</p><h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">Cada pista leva até você.</h1><p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">Fotografias, vídeos e canções que contam o que só nós dois sabemos.</p><div className="mt-7 flex flex-wrap items-center gap-3"><Button size="lg" onClick={() => setAddOpen(true)}><ImagePlus />Adicionar memória</Button><span className="text-xs text-muted-foreground">{memories.length} {memories.length === 1 ? "memória" : "memórias"} · {letters.length} {letters.length === 1 ? "carta" : "cartas"} · {songs.length} {songs.length === 1 ? "canção" : "canções"}</span></div></div></header>
        {memoriesQuery.isLoading ? <div className="grid min-h-72 place-items-center"><Loader2 className="size-7 animate-spin text-primary" /></div> : memoriesQuery.isError ? <div className="rounded-lg border border-destructive/25 bg-card p-8 text-center text-sm text-destructive">Não foi possível abrir as memórias. Atualize a página para tentar novamente.</div> : memories.length === 0 ? <div className="rounded-xl border border-dashed border-input bg-card/60 px-6 py-20 text-center"><Camera className="mx-auto mb-5 size-11 text-primary" /><h2 className="font-serif text-3xl font-semibold">O primeiro capítulo começa aqui</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">Escolha uma foto ou um vídeo especial. Se quiser, dê uma trilha sonora a esse instante.</p><Button variant="outline" className="mt-6" onClick={() => setAddOpen(true)}><Plus />Guardar a primeira memória</Button></div> : <div className="memory-grid">{memories.map((memory) => <MemoryCard key={memory.id} memory={memory} author={profileById(memory.author_id)} song={songById(memory.song_id)} onOpen={() => setSelected(memory)} />)}</div>}
      </section>}
      {tab === "letters" && <LettersPanel coupleId={couple.id} letters={letters} profiles={profiles} />}
      {tab === "songs" && <SongsPanel coupleId={couple.id} songs={songs} onChanged={refreshAll} />}
      {tab === "agenda" && <AgendaPanel coupleId={couple.id} />}
    </div></div>

    <AddMemoryDialog open={addOpen} onOpenChange={setAddOpen} coupleId={couple.id} songs={songs} />
    {currentProfile && <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} profile={currentProfile} coupleId={couple.id} />}
    <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}><DialogContent className="max-w-3xl">{selected && <article><div className="pr-8"><p className="mb-2 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-primary">{formatDate(selected.memory_date)}</p><DialogTitle className="font-serif text-4xl font-semibold">{selected.title}</DialogTitle><DialogDescription className="mt-2 text-sm text-muted-foreground">Guardado por {profileById(selected.author_id)?.display_name ?? "nós dois"}</DialogDescription></div><div className="overflow-hidden rounded-lg bg-secondary"><MemoryMedia memory={selected} detail /></div>{selected.caption && <p className="font-serif text-xl leading-8 text-ink-soft">{selected.caption}</p>}{selectedSong && <div><p className="form-label">Trilha deste momento</p><MusicPlayer song={selectedSong} compact /></div>}<footer className="flex items-center justify-between border-t border-border pt-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ProfileAvatar profile={profileById(selected.author_id)} className="size-7" />{profileById(selected.author_id)?.display_name}</div>{selected.author_id === user?.id && <Button type="button" variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => removeMemory(selected)}><Trash2 />Remover</Button>}</footer></article>}</DialogContent></Dialog>
  </main>;
}
