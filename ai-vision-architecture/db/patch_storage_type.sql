-- Patch for adding storage_type column to production database 
ALTER TABLE photos ADD COLUMN storage_type VARCHAR(20) DEFAULT 'local';
