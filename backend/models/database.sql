CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    role VARCHAR(50) NOT NULL CHECK(role IN ('Student', 'HOD', 'Principal', 'Admin')),
    branch VARCHAR(100),
    section VARCHAR(50),
    email VARCHAR(150) UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255),
    is_anonymous_session BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS complaints (
    complaint_id UUID PRIMARY KEY,
    category VARCHAR(100) NOT NULL,
    sub_category VARCHAR(100),
    description TEXT NOT NULL,
    branch VARCHAR(100),
    section VARCHAR(50),
    filed_by VARCHAR(255),
    is_anonymous BOOLEAN DEFAULT TRUE,
    proof_urls JSONB,
    status VARCHAR(50) DEFAULT 'Under Review',
    tracking_token UUID NOT NULL,
    filed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    escalated BOOLEAN DEFAULT FALSE,
    voting_closed_at TIMESTAMP,
    final_result VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS votes (
    vote_id SERIAL PRIMARY KEY,
    complaint_id UUID REFERENCES complaints(complaint_id),
    voter_student_id INTEGER REFERENCES users(user_id),
    vote BOOLEAN NOT NULL,
    voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(complaint_id, voter_student_id)
);

CREATE TABLE IF NOT EXISTS hod_actions (
    action_id SERIAL PRIMARY KEY,
    complaint_id UUID REFERENCES complaints(complaint_id),
    hod_id INTEGER REFERENCES users(user_id),
    action_taken VARCHAR(50) NOT NULL,
    internal_note TEXT,
    resolution_note TEXT,
    action_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS escalations (
    escalation_id SERIAL PRIMARY KEY,
    complaint_id UUID REFERENCES complaints(complaint_id),
    escalated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notified_principal BOOLEAN DEFAULT TRUE,
    notified_hod BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS principal_actions (
    principal_action_id SERIAL PRIMARY KEY,
    complaint_id UUID REFERENCES complaints(complaint_id),
    principal_id INTEGER REFERENCES users(user_id),
    action_type VARCHAR(50) NOT NULL,
    unlock_reason TEXT,
    resolution_note TEXT,
    action_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
    notification_id SERIAL PRIMARY KEY,
    complaint_id UUID REFERENCES complaints(complaint_id),
    recipient_role VARCHAR(50),
    recipient_id INTEGER,
    channel VARCHAR(20) CHECK(channel IN ('EMAIL', 'WHATSAPP')),
    message_template TEXT,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    delivery_status VARCHAR(20) DEFAULT 'SENT'
);

CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_created ON complaints(filed_at);
CREATE INDEX IF NOT EXISTS idx_votes_complaint ON votes(complaint_id);
