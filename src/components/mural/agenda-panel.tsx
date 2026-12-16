import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, format, parseISO, startOfMonth, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Loader2, MapPin, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { agendaRange, moveAgenda, type AgendaPeriod } from "@/lib/agenda";

type Event = Tables<"agenda_events">;
type Draft = { title: string; event_date: string; event_time: string; location: string; notes: string };
const dateLabel = (date: string) => format(parseISO(date), "EEEE, d 'de' MMMM", { locale: ptBR });

export function AgendaPanel({ coupleId }: { coupleId: string }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [date, setDate] = useState(() => new Date());
  const [period, setPeriod] = useState<AgendaPeriod>("week");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [draft, setDraft] = useState<Draft>({ title: "", event_date: "", event_time: "", location: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const range = agendaRange(date, period);
  const query = useQuery({ queryKey: ["agenda", coupleId, range.start, range.end], queryFn: async () => {
    const { data, error } = await supabase.from("agenda_events").select("*").eq("couple_id", coupleId).gte("event_date", range.start).lt("event_date", range.end).order("event_date").order("event_time", { nullsFirst: true }).order("created_at");
    if (error) throw error;
    return data;
  } });
  const events = query.data ?? [];
  const refresh = () => client.invalidateQueries({ queryKey: ["agenda", coupleId] });
  const heading = period === "month" ? format(date, "MMMM 'de' yyyy", { locale: ptBR }) : period === "day" ? dateLabel(range.start) : `${format(parseISO(range.start), "d MMM", { locale: ptBR })} — ${format(addDays(parseISO(range.end), -1), "d MMM yyyy", { locale: ptBR })}`;

  function edit(event?: Event, eventDate = format(date, "yyyy-MM-dd")) {
    setEditing(event ?? null);
    setDraft(event ? { title: event.title, event_date: event.event_date, event_time: event.event_time?.slice(0, 5) ?? "", location: event.location, notes: event.notes } : { title: "", event_date: eventDate, event_time: "", location: "", notes: "" });
    setError(""); setOpen(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!user || busy) return;
    if (!draft.title.trim()) { setError("Escreva um título para o compromisso."); return; }
    setBusy(true); setError("");
    try {
      const values = { ...draft, title: draft.title.trim(), location: draft.location.trim(), notes: draft.notes.trim(), event_time: draft.event_time || null };
      const result = editing ? await supabase.from("agenda_events").update(values).eq("id", editing.id).eq("couple_id", coupleId).select("id").single() : await supabase.from("agenda_events").insert({ ...values, couple_id: coupleId, author_id: user.id }).select("id").single();
      if (result.error) throw result.error;
      setDate(parseISO(draft.event_date));
      await refresh(); setOpen(false); toast.success("Compromisso salvo na agenda de vocês.");
    } catch { setError("Não foi possível salvar. Tente novamente."); }
    finally { setBusy(false); }
  }

  async function change(event: Event, remove = false) {
    if (pending || (remove && !window.confirm(`Excluir “${event.title}” da agenda?`))) return;
    setPending(event.id);
    try {
      const result = remove ? await supabase.from("agenda_events").delete().eq("id", event.id).eq("couple_id", coupleId).select("id").single() : await supabase.from("agenda_events").update({ completed: !event.completed }).eq("id", event.id).eq("couple_id", coupleId).select("id").single();
      if (result.error) throw result.error;
      await refresh(); toast.success(remove ? "Compromisso excluído." : event.completed ? "Compromisso reaberto." : "Compromisso concluído.");
    } catch { toast.error("Não foi possível alterar o compromisso. Tente novamente."); }
    finally { setPending(null); }
  }

  const calendarStart = startOfWeek(startOfMonth(date), { weekStartsOn: 1 });
  return <section className="page-enter">
    <header className="mb-6 flex flex-col justify-between gap-5 sm:mb-8 sm:flex-row sm:items-end"><div className="min-w-0"><p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-primary sm:tracking-[0.25em]">Os próximos capítulos</p><h1 className="font-serif text-4xl font-semibold sm:text-5xl">Nossa agenda</h1></div><Button size="lg" className="w-full sm:w-auto" onClick={() => edit()}><Plus />Novo compromisso</Button></header>
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-y border-border py-4 max-sm:grid-cols-1"><div className="grid grid-cols-3 gap-1" role="group" aria-label="Período da agenda">{([{ id: "day", label: "Dia" }, { id: "week", label: "Semana" }, { id: "month", label: "Mês" }] as const).map((item) => <Button key={item.id} variant={period === item.id ? "default" : "ghost"} aria-pressed={period === item.id} onClick={() => setPeriod(item.id)}>{item.label}</Button>)}</div><div className="flex items-center gap-1"><Button variant="outline" size="sm" onClick={() => setDate(new Date())}>Hoje</Button><Button variant="ghost" size="icon" aria-label="Período anterior" title="Período anterior" onClick={() => setDate(moveAgenda(date, period, -1))}><ChevronLeft /></Button><Button variant="ghost" size="icon" aria-label="Próximo período" title="Próximo período" onClick={() => setDate(moveAgenda(date, period, 1))}><ChevronRight /></Button></div></div>
    <h2 className="mb-5 font-serif text-2xl font-semibold capitalize">{heading}</h2>
    {query.isPending ? <div className="grid min-h-48 place-items-center"><Loader2 className="size-6 animate-spin text-primary" aria-label="Carregando agenda" /></div> : query.isError ? <div role="alert" className="py-10 text-center"><p className="mb-4 text-destructive">Não foi possível abrir a agenda.</p><Button variant="outline" onClick={() => query.refetch()}>Tentar novamente</Button></div> : <>
      {period === "month" && <div className="mb-8" aria-label="Calendário mensal"><div className="grid grid-cols-7 text-center text-xs text-muted-foreground">{["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => <span className="py-3" key={day}>{day}</span>)}</div><div className="grid grid-cols-7 border-l border-t border-border">{Array.from({ length: 42 }, (_, i) => { const cell = addDays(calendarStart, i); const key = format(cell, "yyyy-MM-dd"); const inMonth = cell.getMonth() === date.getMonth(); const count = events.filter((event) => event.event_date === key).length; return <Button key={key} variant="ghost" aria-label={`${dateLabel(key)}, ${count} compromissos`} onClick={() => { setDate(cell); setPeriod("day"); }} className={`h-16 min-w-0 flex-col gap-1 rounded-none border-b border-r border-border px-1 sm:h-20 ${inMonth ? "" : "text-muted-foreground/50"} ${key === format(new Date(), "yyyy-MM-dd") ? "bg-secondary font-bold text-primary" : ""}`}><span>{cell.getDate()}</span><span className="h-4 text-[0.6rem] text-primary">{count ? `${count} ·` : ""}</span></Button>; })}</div></div>}
      {events.length === 0 ? <div className="py-14 text-center"><CalendarDays className="mx-auto mb-4 size-9 text-primary" /><h3 className="font-serif text-2xl font-semibold">Uma página livre para vocês</h3><Button variant="outline" className="mt-5" onClick={() => edit()}><Plus />Planejar um momento</Button></div> : <div className="space-y-6">{Array.from(new Set(events.map((event) => event.event_date))).map((day) => <section key={day}><h3 className="mb-3 text-xs font-semibold capitalize text-muted-foreground">{dateLabel(day)}</h3><div className="divide-y divide-border border-y border-border">{events.filter((event) => event.event_date === day).map((event) => <article key={event.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-5 sm:flex"><Button variant={event.completed ? "secondary" : "outline"} size="icon" className="shrink-0" disabled={pending !== null} aria-label={event.completed ? `Reabrir ${event.title}` : `Concluir ${event.title}`} aria-pressed={event.completed} title={event.completed ? "Reabrir compromisso" : "Concluir compromisso"} onClick={() => change(event)}>{pending === event.id ? <Loader2 className="animate-spin" /> : <Check className={event.completed ? "" : "opacity-25"} />}</Button><div className="min-w-0 flex-1"><h4 className={`break-words font-serif text-2xl font-semibold ${event.completed ? "text-muted-foreground line-through" : ""}`}>{event.title}</h4><div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><Clock className="size-3" />{event.event_time?.slice(0, 5) ?? "Dia inteiro"}</span>{event.location && <span className="flex min-w-0 items-start gap-1.5"><MapPin className="size-3 shrink-0" /><span className="break-words">{event.location}</span></span>}</div>{event.notes && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-ink-soft">{event.notes}</p>}</div><div className="col-start-2 flex flex-row sm:col-auto sm:shrink-0"><Button size="icon" variant="ghost" aria-label={`Editar ${event.title}`} title="Editar compromisso" onClick={() => edit(event)} disabled={pending !== null}><Pencil /></Button><Button size="icon" variant="ghost" className="text-destructive" aria-label={`Excluir ${event.title}`} title="Excluir compromisso" onClick={() => change(event, true)} disabled={pending !== null}><Trash2 /></Button></div></article>)}</div></section>)}</div>}
    </>}
    <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}><DialogContent className="paper-surface max-w-lg"><div><DialogTitle className="font-serif text-3xl font-semibold">{editing ? "Editar compromisso" : "Um novo plano"}</DialogTitle><DialogDescription className="mt-2">Na agenda de vocês dois.</DialogDescription></div><form onSubmit={save} className="space-y-4"><div><label htmlFor="agenda-title" className="form-label">Título</label><input id="agenda-title" className="form-input" required maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></div><div className="grid grid-cols-2 gap-4"><div className="min-w-0"><label htmlFor="agenda-date" className="form-label">Data</label><input id="agenda-date" type="date" className="form-input min-w-0" required value={draft.event_date} onChange={(e) => setDraft({ ...draft, event_date: e.target.value })} /></div><div className="min-w-0"><label htmlFor="agenda-time" className="form-label">Horário (opcional)</label><input id="agenda-time" type="time" className="form-input min-w-0" value={draft.event_time} onChange={(e) => setDraft({ ...draft, event_time: e.target.value })} /></div></div><div><label htmlFor="agenda-location" className="form-label">Local (opcional)</label><input id="agenda-location" className="form-input" maxLength={200} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></div><div><label htmlFor="agenda-notes" className="form-label">Observações</label><textarea id="agenda-notes" className="form-textarea" maxLength={3000} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="ghost" className="w-full sm:w-auto" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" className="w-full sm:w-auto" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save />}Salvar compromisso</Button></div></form></DialogContent></Dialog>
  </section>;
}