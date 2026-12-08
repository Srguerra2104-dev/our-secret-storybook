CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.couples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Nossa História',
  invite_code TEXT NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.couples TO authenticated;
GRANT ALL ON public.couples TO service_role;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.couple_members (
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (couple_id, user_id)
);
GRANT SELECT ON public.couple_members TO authenticated;
GRANT ALL ON public.couple_members TO service_role;
ALTER TABLE public.couple_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.songs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  added_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist TEXT,
  url TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('youtube', 'spotify', 'audio')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.songs TO authenticated;
GRANT ALL ON public.songs TO service_role;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'video')),
  title TEXT NOT NULL,
  caption TEXT,
  media_path TEXT NOT NULL,
  memory_date DATE NOT NULL DEFAULT CURRENT_DATE,
  song_id UUID REFERENCES public.songs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memories TO authenticated;
GRANT ALL ON public.memories TO service_role;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.letters TO authenticated;
GRANT ALL ON public.letters TO service_role;
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_couple_member(_couple_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.couple_members
    WHERE couple_id = _couple_id AND user_id = auth.uid()
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_couple_member(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_couple_member(UUID) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_couple_storage_member(_folder TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.couple_members
    WHERE user_id = auth.uid() AND couple_id::text = _folder
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_couple_storage_member(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_couple_storage_member(TEXT) TO authenticated, service_role;

CREATE POLICY "Members can view their couple profiles" ON public.profiles
FOR SELECT TO authenticated USING (
  id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.couple_members mine
    JOIN public.couple_members theirs ON theirs.couple_id = mine.couple_id
    WHERE mine.user_id = auth.uid() AND theirs.user_id = profiles.id
  )
);
CREATE POLICY "Users can update own profile" ON public.profiles
FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "Members can view their couple" ON public.couples
FOR SELECT TO authenticated USING (public.is_couple_member(id));
CREATE POLICY "Members can update their couple" ON public.couples
FOR UPDATE TO authenticated USING (public.is_couple_member(id)) WITH CHECK (public.is_couple_member(id));

CREATE POLICY "Members can view their couple membership" ON public.couple_members
FOR SELECT TO authenticated USING (public.is_couple_member(couple_id));

CREATE POLICY "Members can view couple songs" ON public.songs
FOR SELECT TO authenticated USING (public.is_couple_member(couple_id));
CREATE POLICY "Members can add songs" ON public.songs
FOR INSERT TO authenticated WITH CHECK (public.is_couple_member(couple_id) AND added_by = auth.uid());
CREATE POLICY "Authors can update own songs" ON public.songs
FOR UPDATE TO authenticated USING (added_by = auth.uid() AND public.is_couple_member(couple_id)) WITH CHECK (added_by = auth.uid() AND public.is_couple_member(couple_id));
CREATE POLICY "Authors can delete own songs" ON public.songs
FOR DELETE TO authenticated USING (added_by = auth.uid() AND public.is_couple_member(couple_id));

CREATE POLICY "Members can view couple memories" ON public.memories
FOR SELECT TO authenticated USING (public.is_couple_member(couple_id));
CREATE POLICY "Members can add memories" ON public.memories
FOR INSERT TO authenticated WITH CHECK (public.is_couple_member(couple_id) AND author_id = auth.uid());
CREATE POLICY "Authors can update own memories" ON public.memories
FOR UPDATE TO authenticated USING (author_id = auth.uid() AND public.is_couple_member(couple_id)) WITH CHECK (author_id = auth.uid() AND public.is_couple_member(couple_id));
CREATE POLICY "Authors can delete own memories" ON public.memories
FOR DELETE TO authenticated USING (author_id = auth.uid() AND public.is_couple_member(couple_id));

CREATE POLICY "Members can read couple letters" ON public.letters
FOR SELECT TO authenticated USING (public.is_couple_member(couple_id));
CREATE POLICY "Members can write letters" ON public.letters
FOR INSERT TO authenticated WITH CHECK (public.is_couple_member(couple_id) AND author_id = auth.uid());
CREATE POLICY "Authors can delete own letters" ON public.letters
FOR DELETE TO authenticated USING (author_id = auth.uid() AND public.is_couple_member(couple_id));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''), split_part(COALESCE(NEW.email, 'Nosso amor'), '@', 1)));
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.create_couple(p_name TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_couple_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'É preciso entrar para criar um mural.'; END IF;
  IF EXISTS (SELECT 1 FROM public.couple_members WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Você já participa de um mural.';
  END IF;
  INSERT INTO public.couples (name, created_by) VALUES (NULLIF(trim(p_name), ''), auth.uid()) RETURNING id INTO new_couple_id;
  INSERT INTO public.couple_members (couple_id, user_id) VALUES (new_couple_id, auth.uid());
  RETURN new_couple_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_couple(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_couple(TEXT) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.join_couple(p_invite_code TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_couple_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'É preciso entrar para usar um convite.'; END IF;
  IF EXISTS (SELECT 1 FROM public.couple_members WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Você já participa de um mural.';
  END IF;
  SELECT id INTO target_couple_id FROM public.couples WHERE upper(invite_code) = upper(trim(p_invite_code)) FOR UPDATE;
  IF target_couple_id IS NULL THEN RAISE EXCEPTION 'Código de convite não encontrado.'; END IF;
  IF (SELECT count(*) FROM public.couple_members WHERE couple_id = target_couple_id) >= 2 THEN
    RAISE EXCEPTION 'Este mural já tem duas pessoas.';
  END IF;
  INSERT INTO public.couple_members (couple_id, user_id) VALUES (target_couple_id, auth.uid());
  RETURN target_couple_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.join_couple(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_couple(TEXT) TO authenticated, service_role;

ALTER TABLE public.songs ADD CONSTRAINT songs_couple_author_must_match CHECK (couple_id IS NOT NULL AND added_by IS NOT NULL);
ALTER TABLE public.memories ADD CONSTRAINT memories_couple_author_must_match CHECK (couple_id IS NOT NULL AND author_id IS NOT NULL);
ALTER TABLE public.letters ADD CONSTRAINT letters_couple_author_must_match CHECK (couple_id IS NOT NULL AND author_id IS NOT NULL);

CREATE POLICY "Couple members can view private files" ON storage.objects
FOR SELECT TO authenticated USING (bucket_id = 'memorias' AND public.is_couple_storage_member((storage.foldername(name))[1]));
CREATE POLICY "Couple members can upload private files" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (bucket_id = 'memorias' AND public.is_couple_storage_member((storage.foldername(name))[1]));
CREATE POLICY "Couple members can update private files" ON storage.objects
FOR UPDATE TO authenticated USING (bucket_id = 'memorias' AND public.is_couple_storage_member((storage.foldername(name))[1])) WITH CHECK (bucket_id = 'memorias' AND public.is_couple_storage_member((storage.foldername(name))[1]));
CREATE POLICY "Couple members can delete private files" ON storage.objects
FOR DELETE TO authenticated USING (bucket_id = 'memorias' AND public.is_couple_storage_member((storage.foldername(name))[1]));