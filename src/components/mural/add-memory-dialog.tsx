import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, FileVideo, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coupleId: string;
  songs: Tables<"songs">[];
};

export function AddMemoryDialog({ open, onOpenChange, coupleId, songs }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [songId, setSongId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function chooseFile(next: File | null) {
    setError("");
    if (!next) { setFile(null); return; }
    if (!next.type.startsWith("image/") && !next.type.startsWith("video/")) {
      setError("Escolha uma foto ou um vídeo.");
      return;
    }
    if (next.size > 100 * 1024 * 1024) {
      setError("O arquivo precisa ter no máximo 100 MB.");
      return;
    }
    setFile(next);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file || !user) { setError("Escolha uma foto ou um vídeo para continuar."); return; }
    setBusy(true);
    setError("");
    const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || (file.type.startsWith("video/") ? "mp4" : "jpg");
    const path = `${coupleId}/${user.id}/${crypto.randomUUID()}.${extension}`;
    const upload = await supabase.storage.from("memorias").upload(path, file, { contentType: file.type });
    if (upload.error) {
      setError("Não conseguimos enviar o arquivo. Tente novamente.");
      setBusy(false);
      return;
    }
    const { error: insertError } = await supabase.from("memories").insert({
      couple_id: coupleId,
      author_id: user.id,
      kind: file.type.startsWith("video/") ? "video" : "photo",
      title: title.trim(),
      caption: caption.trim() || null,
      media_path: path,
      memory_date: date,
      song_id: songId || null,
    });
    if (insertError) {
      await supabase.storage.from("memorias").remove([path]);
      setError(insertError.message);
      setBusy(false);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["memories", coupleId] });
    toast.success("Uma nova página foi guardada no diário.");
    setFile(null); setTitle(""); setCaption(""); setSongId("");
    setBusy(false);
    onOpenChange(false);
  }

  const isVideo = file?.type.startsWith("video/") ?? false;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <div>
          <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">Nova lembrança</p>
          <DialogTitle className="font-serif text-3xl font-semibold">Guarde este momento</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">Uma imagem, algumas palavras e, se quiser, a música daquele instante.</DialogDescription>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <label className="group relative flex min-h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-input bg-background/50 text-center transition hover:border-primary hover:bg-accent/40">
            {preview ? (
              isVideo ? <video src={preview} className="max-h-72 w-full object-contain" controls /> : <img src={preview} alt="Prévia da memória" className="max-h-72 w-full object-contain" />
            ) : <>
              <div className="mb-3 grid size-12 place-items-center rounded-full bg-secondary text-primary"><Upload className="size-5" /></div>
              <span className="text-sm font-semibold">Escolha uma foto ou um vídeo</span>
              <span className="mt-1 text-xs text-muted-foreground">Até 100 MB · a imagem fica visível só para vocês</span>
            </>}
            <input type="file" accept="image/*,video/*" className="sr-only" onChange={(e) => chooseFile(e.target.files?.[0] ?? null)} />
          </label>
          {file && <p className="flex items-center gap-2 text-xs text-muted-foreground">{isVideo ? <FileVideo className="size-4" /> : <Camera className="size-4" />}{file.name}<button type="button" className="ml-auto cursor-pointer text-primary hover:underline" onClick={() => setFile(null)}>Trocar arquivo</button></p>}
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <div className="min-w-0"><label htmlFor="memory-title" className="form-label">Título do momento</label><input id="memory-title" className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Nosso primeiro pôr do sol" required maxLength={100} /></div>
            <div className="min-w-0"><label htmlFor="memory-date" className="form-label">Data</label><input id="memory-date" type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
          </div>
          <div><label htmlFor="memory-caption" className="form-label">Uma legenda para lembrar</label><textarea id="memory-caption" className="form-textarea min-h-24" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="O que esse momento significa para você?" maxLength={1000} /></div>
          <div><label htmlFor="memory-song" className="form-label">Trilha sonora desta memória</label><select id="memory-song" className="form-input" value={songId} onChange={(e) => setSongId(e.target.value)}><option value="">Sem música</option>{songs.map((song) => <option key={song.id} value={song.id}>{song.title}{song.artist ? ` — ${song.artist}` : ""}</option>)}</select>{songs.length === 0 && <p className="mt-2 text-xs text-muted-foreground">Adicione uma música em “Nossa trilha” para poder escolhê-la aqui.</p>}</div>
          {error && <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3"><Button type="button" variant="ghost" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit" className="w-full sm:w-auto" disabled={busy || !file}>{busy ? <Loader2 className="animate-spin" /> : <Camera />}Guardar no diário</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
