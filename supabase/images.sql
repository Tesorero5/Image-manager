CREATE TABLE IF NOT EXISTS public.images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  public_id TEXT NOT NULL UNIQUE,
  asset_id TEXT,
  format TEXT NOT NULL,
  size BIGINT NOT NULL CHECK (size >= 0),
  width INTEGER CHECK (width > 0),
  height INTEGER CHECK (height > 0),
  status TEXT NOT NULL DEFAULT 'success',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS images_created_at_idx
  ON public.images (created_at DESC);

ALTER TABLE public.images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon select on images"
  ON public.images
  FOR SELECT
  TO anon
  USING (true);
