CREATE TABLE public.agenda_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
 author_id uuid NOT NULL,
 title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
 event_date date NOT NULL,
 event_time time,
 location text NOT NULL DEFAULT '' CHECK (char_length(location) <= 200),
 notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 3000),
 completed boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agenda_events TO authenticated;
GRANT ALL ON public.agenda_events TO service_role;
ALTER TABLE public.agenda_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Couple members read agenda" ON public.agenda_events FOR SELECT TO authenticated USING (public.is_couple_member(couple_id));
CREATE POLICY "Couple members create agenda" ON public.agenda_events FOR INSERT TO authenticated WITH CHECK (public.is_couple_member(couple_id) AND author_id = (select auth.uid()));
CREATE POLICY "Couple members edit agenda" ON public.agenda_events FOR UPDATE TO authenticated USING (public.is_couple_member(couple_id)) WITH CHECK (public.is_couple_member(couple_id));
CREATE POLICY "Couple members delete agenda" ON public.agenda_events FOR DELETE TO authenticated USING (public.is_couple_member(couple_id));
CREATE INDEX agenda_events_couple_date_idx ON public.agenda_events(couple_id, event_date, event_time);
CREATE INDEX agenda_events_author_idx ON public.agenda_events(author_id);
CREATE FUNCTION public.keep_agenda_identity() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF NEW.couple_id IS DISTINCT FROM OLD.couple_id OR NEW.author_id IS DISTINCT FROM OLD.author_id THEN RAISE EXCEPTION 'O diário e o autor do compromisso não podem ser alterados.'; END IF; RETURN NEW; END; $$;
CREATE TRIGGER keep_agenda_identity BEFORE UPDATE ON public.agenda_events FOR EACH ROW EXECUTE FUNCTION public.keep_agenda_identity();