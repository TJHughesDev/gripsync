-- +goose Up

CREATE TABLE gyms (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);


CREATE TABLE gym_users (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('member', 'owner', 'instructor')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, gym_id)
);

-- Only one owner per gym
CREATE UNIQUE INDEX one_owner_per_gym 
ON gym_users (gym_id) 
WHERE role = 'owner';

-- Only one owner role per user (your rule: 1 gym per owner)
CREATE UNIQUE INDEX one_owner_per_user 
ON gym_users (user_id) 
WHERE role = 'owner';


CREATE TABLE class_templates (
    id UUID PRIMARY KEY,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,

    name TEXT NOT NULL,
    description TEXT,

    day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    duration_minutes INT NOT NULL,

    capacity INT NOT NULL CHECK (capacity > 0),

    instructor_user_id UUID,
    FOREIGN KEY (instructor_user_id, gym_id)
        REFERENCES gym_users(user_id, gym_id),

    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);


CREATE TABLE class_sessions (
    id UUID PRIMARY KEY,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    template_id UUID REFERENCES class_templates(id) ON DELETE SET NULL,

    start_datetime TIMESTAMP NOT NULL,
    end_datetime TIMESTAMP NOT NULL,

    capacity INT NOT NULL,
    is_cancelled BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    -- prevents duplicate session generation
    UNIQUE (gym_id, start_datetime)
);


CREATE TABLE bookings (
    id UUID PRIMARY KEY,

    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id UUID NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,

    status TEXT NOT NULL CHECK (status IN ('booked', 'cancelled')),

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, session_id)
);

-- Helpful indexes
CREATE INDEX idx_classes_gym_id ON class_templates(gym_id);
CREATE INDEX idx_sessions_gym_id ON class_sessions(gym_id);
CREATE INDEX idx_bookings_session_id ON bookings(session_id);
CREATE INDEX idx_bookings_user_id ON bookings(user_id);

-- +goose Down

DROP TABLE bookings;
DROP TABLE class_sessions;
DROP TABLE class_templates;
DROP TABLE gym_users;
DROP TABLE users;
DROP TABLE gyms;