-- ============================================================
-- Seed Data for Event Photography System
-- Users with SHA-256 hashed passwords (matches auth router)
-- ============================================================
-- Passwords:
--   superadmin  → emc@123#
--   organizer   → organizer@123
--   photographer → photo@12#
-- ============================================================

-- Ensure roles exist
INSERT INTO roles (name, description) VALUES
    ('admin', 'System Administrator'),
    ('organizer', 'Event Organizer'),
    ('photographer', 'Event Photographer')
ON CONFLICT (name) DO NOTHING;

-- Insert users
INSERT INTO users (id, username, email, password_hash, full_name, organization, is_active)
VALUES
    (999, 'superadmin', 'superadmin@emc.com',
     'c5ec4b7b0ec534404171c6d105f884f113970a7ddea089a90030e22a5e75840a',
     'Super Admin', 'EMC', TRUE),

    (1, 'organizer1', 'organizer@emc.com',
     'c527b6a9179923865e4a1b225bcc479ea0c84b4acb42bc65e64b753bf0020134',
     'Event Organizer', 'EMC', TRUE),

    (2, 'photographer1', 'photographer@emc.com',
     '0a9f1f1085a41d99d52094be1463b7e7e9d46f1f51cf82ca52fe9a2b076f4989',
     'Event Photographer', 'EMC', TRUE)
ON CONFLICT (id) DO UPDATE SET
    email         = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    full_name     = EXCLUDED.full_name,
    organization  = EXCLUDED.organization;

-- Assign roles
INSERT INTO user_roles (user_id, role_id)
VALUES
    (999, (SELECT id FROM roles WHERE name = 'admin')),
    (1,   (SELECT id FROM roles WHERE name = 'organizer')),
    (2,   (SELECT id FROM roles WHERE name = 'photographer'))
ON CONFLICT DO NOTHING;