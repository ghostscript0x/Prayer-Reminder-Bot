-- For PostgreSQL: Run these commands to add CASCADE delete
ALTER TABLE prayers DROP CONSTRAINT IF EXISTS prayers_user_id_fkey;
ALTER TABLE prayers ADD CONSTRAINT prayers_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE logs DROP CONSTRAINT IF EXISTS logs_user_id_fkey;
ALTER TABLE logs ADD CONSTRAINT logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;