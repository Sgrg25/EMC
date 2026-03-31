-- Run this script to add the transactions table to your existing database.
-- Command: psql -U your_user -d your_db -f migration_transactions.sql

CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    amount VARCHAR(50),
    billing_email VARCHAR(255),
    billing_name VARCHAR(255),
    street_address TEXT,
    city VARCHAR(100),
    state VARCHAR(50),
    pincode VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_transactions_event_id ON transactions(event_id);
