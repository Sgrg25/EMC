-- Seed script for real organizer user
-- Password: organizer@123
-- Hash: c527b6a9179923865e4a1b225bcc479ea0c84b4acb42bc65e64b753bf0020134

-- Ensure roles exist
INSERT INTO roles (name, description) VALUES 
    ('admin', 'System Administrator'),
    ('organizer', 'Event Organizer'),
    ('photographer', 'Event Photographer')
ON CONFLICT (name) DO NOTHING;

-- Insert Seed User
INSERT INTO users (username, email, password_hash, full_name, organization, is_active)
VALUES 
    ('organizer_admin', 'organizer@emc.com', 'c527b6a9179923865e4a1b225bcc479ea0c84b4acb42bc65e64b753bf0020134', 'EMC Organizer', 'EMC', TRUE)
ON CONFLICT (email) DO UPDATE 
SET password_hash = EXCLUDED.password_hash,
    username = EXCLUDED.username,
    is_active = TRUE;

-- Associate with organizer role
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id 
FROM users u, roles r 
WHERE u.email = 'organizer@emc.com' AND r.name = 'organizer'
ON CONFLICT DO NOTHING;
