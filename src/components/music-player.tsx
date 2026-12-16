import { useMemo, useState } from "react";
import { ExternalLink, Music2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseSongUrl, providerLabel } from "@/lib/music";
import type { Tables } from "@/integrations/supabase/types";
import { cn } from "@/lib/utils";

export function MusicPlayer({ song, compact = false }: { song: Tables<"songs">; compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const parsed = useMemo(() => {
    try { return parseSongUrl(song.url); } catch { return null; }
  }, [song.url]);

  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-secondary/55", compact && "bg-secondary/35")}>
      <div className="flex min-w-0 items-center gap-2 p-3 sm:gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <Music2 className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{song.title}</p>
          <p className="truncate text-xs text-muted-foreground">{song.artist || providerLabel(song.provider)}</p>
        </div>
        {!playing && parsed?.embedUrl && (
          <Button type="button" size="sm" variant="outline" className="shrink-0 max-sm:px-2.5" aria-label={`Tocar ${song.title}`} onClick={() => setPlaying(true)}>
            <Play /> <span className="max-sm:hidden">Tocar</span>
          </Button>
        )}
        <Button asChild type="button" size="icon" variant="ghost" className="size-8">
          <a href={song.url} target="_blank" rel="noreferrer" aria-label={`Abrir ${song.title} em uma nova aba`}><ExternalLink /></a>
        </Button>
      </div>
      {parsed?.provider === "audio" && (
        <audio className="h-12 w-full px-3 pb-3" controls preload="none" src={parsed.url}>
          Seu navegador não consegue tocar este áudio.
        </audio>
      )}
      {playing && parsed?.embedUrl && (
        <iframe
          src={`${parsed.embedUrl}${parsed.provider === "youtube" ? "?autoplay=1" : ""}`}
          title={`${song.title} — ${song.artist || providerLabel(song.provider)}`}
          className={cn("w-full border-0", parsed.provider === "spotify" ? "h-20" : "aspect-video")}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      )}
      {!parsed && <p className="px-3 pb-3 text-xs text-muted-foreground">Abra o link original para ouvir esta faixa.</p>}
    </div>
  );
}
