-- Seed script for real organizer user
-- Password: organizer@123
-- Hash: 6791932338ed4e9d7d1306b3e7bc234a74797087612f01712a233b49de4b7890

INSERT INTO users (username, email, password_hash, full_name, organization, is_active)
VALUES 
    ('organizer_admin', 'organizer@emc.com', '6791932338ed4e9d7d1306b3e7bc234a74797087612f01712a233b49de4b7890', 'EMC Organizer', 'EMC', TRUE)
ON CONFLICT (email) DO NOTHING;

-- Associate with organizer role
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id 
FROM users u, roles r 
WHERE u.email = 'organizer@emc.com' AND r.name = 'organizer'
ON CONFLICT DO NOTHING;
