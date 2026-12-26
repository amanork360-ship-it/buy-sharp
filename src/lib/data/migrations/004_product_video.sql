-- Product films: owners can attach a video alongside the poster image.
ALTER TABLE products ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS video_key text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS video_duration_sec numeric;
ALTER TABLE products ADD COLUMN IF NOT EXISTS video_orientation text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS video_tone text;
