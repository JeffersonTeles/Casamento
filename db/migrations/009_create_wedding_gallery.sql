-- ============================================================
-- MIGRAÇÃO 009 — Galeria de Fotos do Casamento (QR Code)
-- ============================================================

-- 1. Função que valida a janela oficial da galeria no servidor:
--    Liberada no dia do casamento (06/02/2027 00:00 BRT) até o fim do dia seguinte (07/02/2027 23:59:59 BRT).
CREATE OR REPLACE FUNCTION public.is_gallery_open()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT now() >= timestamptz '2027-02-06 00:00:00-03'
     AND now() <= timestamptz '2027-02-07 23:59:59-03';
$$;

-- 2. Tabela de metadados das fotos enviadas pelos convidados
CREATE TABLE IF NOT EXISTS public.wedding_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_path text NOT NULL,
  public_url text NOT NULL,
  guest_name text,
  caption text,
  file_size integer,
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wedding_photos_created_at_idx
  ON public.wedding_photos (created_at DESC);

ALTER TABLE public.wedding_photos ENABLE ROW LEVEL SECURITY;

-- Leitura: apenas durante a janela do evento ou para admins
DROP POLICY IF EXISTS "wedding_photos_select_window" ON public.wedding_photos;
CREATE POLICY "wedding_photos_select_window" ON public.wedding_photos
  FOR SELECT TO anon, authenticated
  USING (public.is_gallery_open() OR public.is_admin());

-- Inserção: apenas durante a janela do evento ou para admins (para testes)
DROP POLICY IF EXISTS "wedding_photos_insert_window" ON public.wedding_photos;
CREATE POLICY "wedding_photos_insert_window" ON public.wedding_photos
  FOR INSERT TO anon, authenticated
  WITH CHECK (public.is_gallery_open() OR public.is_admin());

-- Exclusão e atualização: somente admins
DROP POLICY IF EXISTS "wedding_photos_delete_admin" ON public.wedding_photos;
CREATE POLICY "wedding_photos_delete_admin" ON public.wedding_photos
  FOR DELETE TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "wedding_photos_update_admin" ON public.wedding_photos;
CREATE POLICY "wedding_photos_update_admin" ON public.wedding_photos
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Bucket no Supabase Storage (imagens comprimidas até 2 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wedding-photos',
  'wedding-photos',
  true,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Políticas de Storage
DROP POLICY IF EXISTS "wedding_photos_storage_select" ON storage.objects;
CREATE POLICY "wedding_photos_storage_select" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'wedding-photos' AND (public.is_gallery_open() OR public.is_admin()));

DROP POLICY IF EXISTS "wedding_photos_storage_insert" ON storage.objects;
CREATE POLICY "wedding_photos_storage_insert" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'wedding-photos' AND (public.is_gallery_open() OR public.is_admin()));

DROP POLICY IF EXISTS "wedding_photos_storage_delete" ON storage.objects;
CREATE POLICY "wedding_photos_storage_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'wedding-photos' AND public.is_admin());
