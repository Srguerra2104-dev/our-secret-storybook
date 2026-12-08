import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { usePrivateMedia } from "@/hooks/use-private-media";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function ProfileAvatar({ profile, className = "size-9" }: { profile?: Tables<"profiles"> | undefined; className?: string }) {
  const { data: url } = usePrivateMedia(profile?.avatar_path);
  return <div className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary font-serif font-semibold text-primary ${className}`}>{url ? <img src={url} alt="" className="h-full w-full object-cover" /> : profile?.display_name ? profile.display_name.slice(0, 1).toUpperCase() : <UserRound className="size-4" />}</div>;
}

type Props = { open: boolean; onOpenChange: (open: boolean) => void; profile: Tables<"profiles">; coupleId: string };

export function ProfileDialog({ open, onOpenChange, profile, coupleId }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile.display_name);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) { setName(profile.display_name); setFile(null); setError(""); }
  }, [open, profile.display_name]);
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    let avatarPath = profile.avatar_path;
    if (file) {
      const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
      avatarPath = `${coupleId}/avatars/${profile.id}/${crypto.randomUUID()}.${extension}`;
      const upload = await supabase.storage.from("memorias").upload(avatarPath, file, { contentType: file.type });
      if (upload.error) { setError("Não foi possível enviar a imagem."); setBusy(false); return; }
    }
    const { error: updateError } = await supabase.from("profiles").update({ display_name: name.trim(), avatar_path: avatarPath, updated_at: new Date().toISOString() }).eq("id", profile.id);
    if (updateError) setError(updateError.message);
    else {
      await queryClient.invalidateQueries({ queryKey: ["couple"] });
      toast.success("Seu perfil foi atualizado.");
      onOpenChange(false);
    }
    setBusy(false);
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-md"><div><DialogTitle className="font-serif text-3xl font-semibold">Sua assinatura no diário</DialogTitle><DialogDescription className="mt-2 text-sm text-muted-foreground">Esse nome e avatar aparecem nas páginas que você criar.</DialogDescription></div><form onSubmit={submit} className="space-y-6"><label className="group relative mx-auto block size-28 cursor-pointer rounded-full">{preview ? <img src={preview} alt="Prévia do avatar" className="h-full w-full rounded-full object-cover" /> : <ProfileAvatar profile={profile} className="size-28 text-4xl" />}<span className="absolute bottom-0 right-0 grid size-9 place-items-center rounded-full border-4 border-card bg-primary text-primary-foreground"><Camera className="size-4" /></span><input type="file" accept="image/*" className="sr-only" onChange={(e) => { const next = e.target.files?.[0] ?? null; if (next && next.size > 5 * 1024 * 1024) setError("A foto do avatar precisa ter no máximo 5 MB."); else { setError(""); setFile(next); } }} /></label><div><label htmlFor="profile-name" className="form-label">Nome ou apelido</label><input id="profile-name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} /></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" className="w-full" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <UserRound />}Salvar perfil</Button></form></DialogContent></Dialog>;
}
