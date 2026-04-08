-- Supabase SQL: Shop state persistence (wallet, owned items, equipped outfit)
-- Run in Supabase SQL editor after 001 and 002 migrations.

CREATE TABLE IF NOT EXISTS public.shop_state (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  wallet INTEGER NOT NULL DEFAULT 0,
  owned_items TEXT[] NOT NULL DEFAULT ARRAY['outfit-none'],
  equipped_outfit TEXT NOT NULL DEFAULT 'outfit-none',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_state_user_id ON public.shop_state(user_id);

ALTER TABLE public.shop_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own shop state"
  ON public.shop_state FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own shop state"
  ON public.shop_state FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own shop state"
  ON public.shop_state FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_shop_state_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_shop_state_updated_at ON public.shop_state;

CREATE TRIGGER trigger_shop_state_updated_at
  BEFORE UPDATE ON public.shop_state
  FOR EACH ROW
  EXECUTE FUNCTION public.update_shop_state_updated_at();
