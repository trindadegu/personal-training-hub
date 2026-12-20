-- Check-in com origem da academia e precisão do GPS; arquivos de treino PDF/CSV/Excel.
ALTER TABLE public.checkins
  ADD COLUMN IF NOT EXISTS academia_id uuid REFERENCES public.academias(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS gym_source text NOT NULL DEFAULT 'mapa' CHECK (gym_source IN ('cadastrada','mapa')),
  ADD COLUMN IF NOT EXISTS accuracy_m numeric CHECK (accuracy_m IS NULL OR accuracy_m >= 0);

CREATE INDEX IF NOT EXISTS checkins_academia_idx ON public.checkins(academia_id);

-- Bucket privado já usado pelos PDFs. Garante existência e amplia tipos aceitos.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'treino-pdfs', 'treino-pdfs', false, 12582912,
  ARRAY[
    'application/pdf',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
