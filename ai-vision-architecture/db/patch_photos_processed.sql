-- Add photos_processed column to training_jobs table
ALTER TABLE training_jobs ADD COLUMN IF NOT EXISTS photos_processed INTEGER DEFAULT 0;
