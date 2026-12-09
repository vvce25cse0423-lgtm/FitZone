const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

let pool;
let initPromise = null;

function buildPoolConfig() {
  let connStr =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.SUPABASE_DB_URL ||
    '';

  if (!connStr) {
    throw new Error('DATABASE_URL environment variable is not set in Vercel.');
  }

  connStr = connStr.trim();
  if (connStr.startsWith('jdbc:')) {
    connStr = connStr.slice(5);
  }

  // Strip query string (?sslmode=..., etc.) and parse credentials safely
  // using lastIndexOf('@') so special characters like '@' in passwords never break parsing.
  const withoutProto = connStr.replace(/^postgres(ql)?:\/\//i, '');
  const queryIdx = withoutProto.indexOf('?');
  const mainPart = queryIdx >= 0 ? withoutProto.slice(0, queryIdx) : withoutProto;

  const atIdx = mainPart.lastIndexOf('@');
  let user = process.env.SUPABASE_DB_USERNAME || 'postgres';
  let password = process.env.SUPABASE_DB_PASSWORD || '';
  let hostPortDb = mainPart;

  if (atIdx >= 0) {
    const credsPart = mainPart.slice(0, atIdx);
    hostPortDb = mainPart.slice(atIdx + 1);
    const colonIdx = credsPart.indexOf(':');
    if (colonIdx >= 0) {
      user = credsPart.slice(0, colonIdx);
      const rawPass = credsPart.slice(colonIdx + 1);
      try {
        password = decodeURIComponent(rawPass);
      } catch {
        password = rawPass;
      }
    } else if (credsPart) {
      user = credsPart;
    }
  }

  const slashIdx = hostPortDb.indexOf('/');
  const hostPort = slashIdx >= 0 ? hostPortDb.slice(0, slashIdx) : hostPortDb;
  const database = slashIdx >= 0 ? (hostPortDb.slice(slashIdx + 1) || 'postgres') : 'postgres';

  const portColonIdx = hostPort.lastIndexOf(':');
  const host = portColonIdx >= 0 ? hostPort.slice(0, portColonIdx) : hostPort;
  const port = portColonIdx >= 0 ? Number(hostPort.slice(portColonIdx + 1)) || 5432 : 5432;

  const isLocal = host === 'localhost' || host === '127.0.0.1';

  return {
    host,
    port,
    database,
    user,
    password,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 15000,
    ssl: isLocal ? false : { rejectUnauthorized: false }
  };
}

function getPool() {
  if (!pool) {
    pool = new Pool(buildPoolConfig());
  }
  return pool;
}

async function query(text, params) {
  await ensureInitialized();
  return getPool().query(text, params);
}

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = initializeDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function initializeDatabase() {
  const p = getPool();

  await p.query(`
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

    CREATE TABLE IF NOT EXISTS trainers (
      user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      specialization VARCHAR(120) NOT NULL,
      experience_years INTEGER NOT NULL DEFAULT 1 CHECK (experience_years >= 0),
      profile_image_url VARCHAR(500),
      bio TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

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
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL UNIQUE,
      category VARCHAR(60) NOT NULL,
      muscle_group VARCHAR(60) NOT NULL,
      equipment VARCHAR(80) NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id BIGSERIAL PRIMARY KEY,
      member_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      exercise_id BIGINT REFERENCES exercises(id) ON DELETE SET NULL,
      exercise_name VARCHAR(100) NOT NULL,
      weight_kg NUMERIC(8, 2) NOT NULL CHECK (weight_kg >= 0),
      sets INTEGER NOT NULL CHECK (sets > 0),
      reps INTEGER NOT NULL CHECK (reps > 0),
      workout_date DATE NOT NULL,
      notes VARCHAR(500),
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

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

    CREATE TABLE IF NOT EXISTS workout_plans (
      id BIGSERIAL PRIMARY KEY,
      trainer_id BIGINT NOT NULL REFERENCES trainers(user_id) ON DELETE CASCADE,
      member_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(120) NOT NULL,
      goal VARCHAR(120) NOT NULL,
      difficulty_level VARCHAR(40) NOT NULL,
      schedule_details TEXT NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const planCount = await p.query('SELECT COUNT(*)::int AS cnt FROM membership_plans');
  if (planCount.rows[0].cnt === 0) {
    await p.query(`
      INSERT INTO membership_plans (name, description, duration_months, price, features, popular, active)
      VALUES
        ('BASIC', 'Essential gym floor access for beginners building a consistent routine.', 1, 999.00,
         'Full Gym Floor Access|Cardio & Strength Zone|Locker Room & Showers|Mobile Workout Tracker', false, true),
        ('STANDARD', 'Our most popular 3-month transformation pass with trainer guidance.', 3, 2499.00,
         'Full 24/7 Gym Access|1 Trainer Assessment/Month|Custom Workout Plan|Progress Analytics Dashboard|Locker & Sauna Access', true, true),
        ('PREMIUM', 'Complete 12-month elite performance membership with dedicated coaching.', 12, 7999.00,
         'Unlimited 24/7 Elite Access|Dedicated Personal Trainer|Weekly Progress Reviews|Nutrition & Recovery Guidance|Priority Group Classes|Guest Passes Included', false, true)
      ON CONFLICT (name) DO NOTHING;
    `);
  }

  const exCount = await p.query('SELECT COUNT(*)::int AS cnt FROM exercises');
  if (exCount.rows[0].cnt === 0) {
    await p.query(`
      INSERT INTO exercises (name, category, muscle_group, equipment, description)
      VALUES
        ('Barbell Bench Press', 'Strength', 'Chest', 'Barbell & Bench', 'Compound horizontal push movement.'),
        ('Barbell Back Squat', 'Strength', 'Legs', 'Squat Rack', 'Primary lower-body compound lift.'),
        ('Conventional Deadlift', 'Strength', 'Back', 'Barbell', 'Full posterior chain pull.'),
        ('Overhead Shoulder Press', 'Strength', 'Shoulders', 'Barbell', 'Vertical push for deltoid strength.'),
        ('Lat Pulldown', 'Hypertrophy', 'Back', 'Cable Machine', 'Vertical pull for latissimus dorsi.'),
        ('Dumbbell Bicep Curl', 'Hypertrophy', 'Arms', 'Dumbbells', 'Isolation movement for biceps.'),
        ('Plank Hold', 'Core', 'Abdominals', 'Bodyweight', 'Isometric core stability hold.'),
        ('Treadmill HIIT Sprint', 'Cardio', 'Full Body', 'Treadmill', 'High-intensity interval conditioning.')
      ON CONFLICT (name) DO NOTHING;
    `);
  }

  if (String(process.env.FITZONE_SEED_DEMO_DATA).toLowerCase() === 'true') {
    await seedDemoAccounts(p);
  }
}

async function seedDemoAccounts(p) {
  const adminHash = await bcrypt.hash('Admin@123', 10);
  await p.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, admin_level, active)
     VALUES ($1, $2, $3, $4, 'ADMIN', 'SUPER_ADMIN', true)
     ON CONFLICT (email) DO NOTHING`,
    ['FitZone Director', 'admin@fitzone.local', '+91 98765 00001', adminHash]
  );

  const trainerHash = await bcrypt.hash('Trainer@123', 10);
  const t1Res = await p.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, active)
     VALUES ($1, $2, $3, $4, 'TRAINER', true)
     ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING id`,
    ['Arjun Rathore', 'trainer@fitzone.local', '+91 98765 00002', trainerHash]
  );
  const t1Id = t1Res.rows[0].id;
  await p.query(
    `INSERT INTO trainers (user_id, specialization, experience_years, profile_image_url, bio)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO NOTHING`,
    [
      t1Id,
      'Strength & Hypertrophy',
      7,
      'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=700&q=80',
      'CSCS certified strength specialist focused on progressive overload and athletic conditioning.'
    ]
  );

  const t2Res = await p.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, active)
     VALUES ($1, $2, $3, $4, 'TRAINER', true)
     ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING id`,
    ['Maya Deshmukh', 'maya@fitzone.local', '+91 98765 00003', trainerHash]
  );
  const t2Id = t2Res.rows[0].id;
  await p.query(
    `INSERT INTO trainers (user_id, specialization, experience_years, profile_image_url, bio)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO NOTHING`,
    [
      t2Id,
      'HIIT, Mobility & Fat Loss',
      5,
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=700&q=80',
      'Functional conditioning coach helping members build endurance, mobility, and sustainable habits.'
    ]
  );

  const existingMember = await p.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', ['member@fitzone.local']);
  if (existingMember.rows.length === 0) {
    const memberHash = await bcrypt.hash('Member@123', 10);
    const mRes = await p.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, membership_number, emergency_contact, active)
       VALUES ($1, $2, $3, $4, 'MEMBER', 'FZ-DEMO0001', '+91 98765 00099', true)
       RETURNING id`,
      ['Rohan Sharma', 'member@fitzone.local', '+91 98765 00004', memberHash]
    );
    const memberId = mRes.rows[0].id;

    const stdPlan = await p.query("SELECT id, duration_months, price FROM membership_plans WHERE UPPER(name) = 'STANDARD' LIMIT 1");
    if (stdPlan.rows.length > 0) {
      const plan = stdPlan.rows[0];
      await p.query(
        `INSERT INTO memberships (member_id, plan_id, start_date, end_date, status, amount_paid, payment_reference, payment_note)
         VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 || ' months')::interval, 'ACTIVE', $4, 'FZ-PAY-DEMO01', 'Demo seeded membership')`,
        [memberId, plan.id, plan.duration_months, plan.price]
      );
    }

    await p.query(
      `INSERT INTO trainer_assignments (member_id, trainer_id, assigned_date, status, notes)
       VALUES ($1, $2, CURRENT_DATE, 'ACTIVE', 'Demo strength coaching assignment')`,
      [memberId, t1Id]
    );

    const bench = await p.query("SELECT id, name FROM exercises WHERE name = 'Barbell Bench Press' LIMIT 1");
    const squat = await p.query("SELECT id, name FROM exercises WHERE name = 'Barbell Back Squat' LIMIT 1");
    if (bench.rows.length > 0) {
      await p.query(
        `INSERT INTO workouts (member_id, exercise_id, exercise_name, weight_kg, sets, reps, workout_date, notes)
         VALUES ($1, $2, $3, 75, 4, 8, CURRENT_DATE - INTERVAL '2 days', 'Solid chest session')`,
        [memberId, bench.rows[0].id, bench.rows[0].name]
      );
    }
    if (squat.rows.length > 0) {
      await p.query(
        `INSERT INTO workouts (member_id, exercise_id, exercise_name, weight_kg, sets, reps, workout_date, notes)
         VALUES ($1, $2, $3, 100, 4, 6, CURRENT_DATE - INTERVAL '1 day', 'Deep controlled squats')`,
        [memberId, squat.rows[0].id, squat.rows[0].name]
      );
    }
  }
}

module.exports = { query, getPool };
