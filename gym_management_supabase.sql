-- ============================================================================
-- FITZONE GYM MANAGEMENT SYSTEM - SUPABASE POSTGRESQL SCHEMA
-- Compatible with Supabase SQL Editor (PostgreSQL 15+)
-- ============================================================================

-- 1. Trigger function for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TABLE 1: users
-- Stores all system users (Admin, Trainer, Member) using Single Table Inheritance
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'TRAINER', 'MEMBER')),
    membership_number VARCHAR(40) UNIQUE,
    emergency_contact VARCHAR(120),
    admin_level VARCHAR(40),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- TABLE 2: trainers
-- Stores trainer-specific profile attributes linked 1:1 with users(id)
-- ============================================================================
CREATE TABLE IF NOT EXISTS trainers (
    user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    specialization VARCHAR(120) NOT NULL,
    experience_years INTEGER NOT NULL DEFAULT 1 CHECK (experience_years >= 0),
    profile_image_url VARCHAR(500),
    bio TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS trg_trainers_updated_at ON trainers;
CREATE TRIGGER trg_trainers_updated_at
    BEFORE UPDATE ON trainers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- TABLE 3: membership_plans
-- Stores available gym membership tiers
-- ============================================================================
CREATE TABLE IF NOT EXISTS membership_plans (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    duration_months INTEGER NOT NULL CHECK (duration_months > 0),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    features TEXT NOT NULL,
    popular BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS trg_membership_plans_updated_at ON membership_plans;
CREATE TRIGGER trg_membership_plans_updated_at
    BEFORE UPDATE ON membership_plans
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- TABLE 4: memberships
-- Stores member subscriptions, start/expiry dates, status, and simulated payment ref
-- ============================================================================
CREATE TABLE IF NOT EXISTS memberships (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id BIGINT NOT NULL REFERENCES membership_plans(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'EXPIRED', 'CANCELLED')),
    amount_paid NUMERIC(10, 2) NOT NULL CHECK (amount_paid >= 0),
    payment_reference VARCHAR(80) NOT NULL,
    payment_note VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_membership_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_memberships_member_id ON memberships(member_id);
CREATE INDEX IF NOT EXISTS idx_memberships_status ON memberships(status);
CREATE INDEX IF NOT EXISTS idx_memberships_end_date ON memberships(end_date);

DROP TRIGGER IF EXISTS trg_memberships_updated_at ON memberships;
CREATE TRIGGER trg_memberships_updated_at
    BEFORE UPDATE ON memberships
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- TABLE 5: exercises
-- Master catalog of exercises for workout tracking
-- ============================================================================
CREATE TABLE IF NOT EXISTS exercises (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    category VARCHAR(60) NOT NULL,
    muscle_group VARCHAR(80) NOT NULL,
    equipment VARCHAR(80),
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_exercises_category ON exercises(category);

-- ============================================================================
-- TABLE 6: workouts
-- Stores member workout logs (exercise, weight, sets, reps, date)
-- ============================================================================
CREATE TABLE IF NOT EXISTS workouts (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id BIGINT REFERENCES exercises(id) ON DELETE SET NULL,
    exercise_name VARCHAR(120) NOT NULL,
    weight_kg NUMERIC(6, 2) NOT NULL CHECK (weight_kg >= 0),
    sets INTEGER NOT NULL CHECK (sets > 0),
    reps INTEGER NOT NULL CHECK (reps > 0),
    workout_date DATE NOT NULL,
    notes VARCHAR(300),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_workouts_member_id ON workouts(member_id);
CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(workout_date DESC);

DROP TRIGGER IF EXISTS trg_workouts_updated_at ON workouts;
CREATE TRIGGER trg_workouts_updated_at
    BEFORE UPDATE ON workouts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- TABLE 7: trainer_assignments
-- Maps trainers to members
-- ============================================================================
CREATE TABLE IF NOT EXISTS trainer_assignments (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    trainer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    notes VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trainer_assignments_member ON trainer_assignments(member_id);
CREATE INDEX IF NOT EXISTS idx_trainer_assignments_trainer ON trainer_assignments(trainer_id);

DROP TRIGGER IF EXISTS trg_trainer_assignments_updated_at ON trainer_assignments;
CREATE TRIGGER trg_trainer_assignments_updated_at
    BEFORE UPDATE ON trainer_assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- TABLE 8: workout_plans
-- Stores structured workout plans created by trainers for assigned members
-- ============================================================================
CREATE TABLE IF NOT EXISTS workout_plans (
    id BIGSERIAL PRIMARY KEY,
    trainer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(140) NOT NULL,
    goal VARCHAR(160) NOT NULL,
    difficulty_level VARCHAR(30) NOT NULL DEFAULT 'INTERMEDIATE',
    schedule_details TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED', 'ARCHIVED')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_workout_plans_trainer ON workout_plans(trainer_id);
CREATE INDEX IF NOT EXISTS idx_workout_plans_member ON workout_plans(member_id);

DROP TRIGGER IF EXISTS trg_workout_plans_updated_at ON workout_plans;
CREATE TRIGGER trg_workout_plans_updated_at
    BEFORE UPDATE ON workout_plans
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SAMPLE DATA: Membership Plans (Required Tiers)
-- ============================================================================
INSERT INTO membership_plans (name, description, duration_months, price, features, popular, active)
VALUES
    ('BASIC', 'Essential gym floor access for beginners building a consistent routine.', 1, 999.00,
     'Full Gym Floor Access|Cardio & Strength Zone|Locker Room & Showers|Mobile Workout Tracker', FALSE, TRUE),
    ('STANDARD', 'Our most popular 3-month transformation pass with trainer guidance.', 3, 2499.00,
     'Full 24/7 Gym Access|1 Trainer Assessment/Month|Custom Workout Plan|Progress Analytics Dashboard|Locker & Sauna Access', TRUE, TRUE),
    ('PREMIUM', 'Complete 12-month elite performance membership with dedicated coaching.', 12, 7999.00,
     'Unlimited 24/7 Elite Access|Dedicated Personal Trainer|Weekly Progress Reviews|Nutrition & Recovery Guidance|Priority Group Classes|Guest Passes Included', FALSE, TRUE)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- SAMPLE DATA: Exercise Catalog
-- ============================================================================
INSERT INTO exercises (name, category, muscle_group, equipment, description)
VALUES
    ('Barbell Bench Press', 'Strength', 'Chest', 'Barbell & Bench', 'Compound horizontal push targeting pectorals, anterior delts, and triceps.'),
    ('Barbell Back Squat', 'Strength', 'Legs', 'Squat Rack & Barbell', 'Primary lower-body compound lift targeting quads, glutes, and core.'),
    ('Conventional Deadlift', 'Strength', 'Back', 'Barbell', 'Full posterior chain pull targeting hamstrings, glutes, and spinal erectors.'),
    ('Overhead Shoulder Press', 'Strength', 'Shoulders', 'Barbell', 'Vertical push movement for deltoid strength and stability.'),
    ('Lat Pulldown', 'Hypertrophy', 'Back', 'Cable Machine', 'Vertical pull targeting latissimus dorsi and biceps.'),
    ('Dumbbell Bicep Curl', 'Hypertrophy', 'Arms', 'Dumbbells', 'Isolation movement for biceps brachii.'),
    ('Plank Hold', 'Core', 'Abdominals', 'Bodyweight', 'Isometric core stability exercise.'),
    ('Treadmill HIIT Sprint', 'Cardio', 'Full Body', 'Treadmill', 'High-intensity interval conditioning.')
ON CONFLICT (name) DO NOTHING;
