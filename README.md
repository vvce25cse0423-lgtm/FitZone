# 🏋️ FITZONE – Gym Management System

<p align="center">
  <b>A full-stack Gym Management Web Application engineered to unify membership management, personal trainer coaching, and data-driven workout tracking in one modern athletic platform.</b>
</p>

<p align="center">
  <a href="https://www.fitzone-arena.duckdns.org/"><img src="https://img.shields.io/badge/Live%20Website-fitzone--arena.duckdns.org-B7F34A?style=flat&logo=vercel&logoColor=black" alt="Live Website"/></a>
  <img src="https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?logo=nodedotjs" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Templates-EJS%20%2B%20Bootstrap%205-7952B3?logo=bootstrap" alt="Bootstrap 5"/>
  <img src="https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ECF8E?logo=supabase" alt="Supabase"/>
  <img src="https://img.shields.io/badge/Hosting-Vercel-000000?logo=vercel" alt="Vercel"/>
  <img src="https://img.shields.io/badge/License-MIT-yellow" alt="License"/>
</p>

---

## 📌 Table of Contents
- [Live Demo](#-live-demo)
- [About the Project](#-about-the-project)
- [Key Problem & Solution](#-key-problem--solution)
- [Core Features](#-core-features)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Configuration & Environment Variables](#-configuration--environment-variables)
- [Security & Data Integrity](#-security--data-integrity)
- [Future Enhancements](#-future-enhancements)
- [License](#-license)
- [Project Details & Team](#-project-details--team)

---

## 🌐 Live Demo

- **Live Website:** [https://www.fitzone-arena.duckdns.org/](https://www.fitzone-arena.duckdns.org/)
- **Member Registration:** [https://www.fitzone-arena.duckdns.org/register](https://www.fitzone-arena.duckdns.org/register)
- **Portal Login:** [https://www.fitzone-arena.duckdns.org/login](https://www.fitzone-arena.duckdns.org/login)

---

## 📖 About the Project

**FITZONE** is a modern, full-stack Gym Management System designed for gym members, certified personal trainers, and fitness club administrators. Combining a sleek dark-charcoal and neon-lime athletic interface with a cloud-hosted **Supabase PostgreSQL** backend, FITZONE replaces manual registers and disconnected spreadsheets with a unified digital platform.

Instead of tracking memberships, workout logs, and coaching schedules manually across paper forms, FITZONE provides **role-based portals** for every user:
- Prospective members can explore transparent membership tiers, certified trainers, and gym facilities, and register online.
- Members can activate plans, log sets/reps/weights, monitor total training volume, and follow custom workout plans.
- Trainers can review assigned members' workout logs and author structured training programs.
- Administrators can manage members, trainers, membership tiers, subscriptions, and coach-to-member assignments.

---

## 🎯 Key Problem & Solution

| Traditional Challenge | FITZONE Digital Solution |
| :--- | :--- |
| **Manual Paper Membership Logs** | **Automated Plan Tracking:** Tracks start dates, expiry dates, active/cancelled status, and payment references in PostgreSQL. |
| **Unstructured Workout Progress** | **Smart Workout Tracker:** Logs exercises, weight (kg), sets, reps, and automatically calculates total training volume. |
| **Disconnected Trainer Coaching** | **Role-Based Trainer Portal:** Coaches view assigned members' logs and publish custom multi-level workout plans. |
| **Scattered Admin Operations** | **Unified Admin Control Center:** Real-time KPIs for total members, active trainers, subscriptions, and total revenue. |
| **Serverless Session Persistence** | **Stateless Signed Sessions:** HMAC-SHA256 signed HTTP-only cookies keep user sessions secure across Vercel serverless invocations. |

---

## ✨ Core Features

### 🏠 1. Public Showcase & Onboarding
- **Modern Athletic Landing Page:** Hero section, club overview, dynamic active membership plans (`BASIC`, `STANDARD`, `PREMIUM`), certified trainer cards, training zones, member testimonials, and contact details.
- **Self-Service Registration (`/register`):** Validates member details, checks email uniqueness, hashes passwords with `bcryptjs`, and generates a unique `FZ-XXXXXX` membership number.

### 💪 2. Member Portal (`/member/dashboard`)
- **Dashboard Overview:** Displays active membership plan & expiry, workouts logged, cumulative training volume (kg), assigned coach, and recent sessions.
- **Membership Management (`/member/membership`):** Compare active tiers, activate or switch plans, and review full subscription history.
- **Workout Logger (`/member/workouts`):** Log sessions from the exercise catalog or custom exercise names, edit/delete existing logs, and track total lifted volume.
- **Trainers & Custom Plans (`/member/trainers`):** View assigned coach details, personalized workout schedules, and all active trainers.
- **Profile Settings (`/member/profile`):** Update contact phone and emergency contact details.

### 📋 3. Trainer Portal (`/trainer/dashboard`)
- **Assigned Roster:** View all members actively assigned to the trainer along with assignment dates.
- **Member Workout Inspection (`/trainer/members/:memberId/workouts`):** Authorized access to review assigned members' logged exercises, weights, sets, reps, and session notes.
- **Workout Plan Builder (`/trainer/plans`):** Create and update custom workout plans with goal, difficulty (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`), status (`ACTIVE`, `COMPLETED`, `ARCHIVED`), and schedule details.

### 🛡️ 4. Admin Control Center (`/admin/dashboard`)
- **Live Club Metrics:** Real-time counts of total members, active trainers, active memberships, and total revenue.
- **Member & Trainer CRUD (`/admin/members`, `/admin/trainers`):** Add, edit, or remove members and trainers with specialization, experience, bio, and photo URLs.
- **Plan & Subscription Management (`/admin/plans`, `/admin/memberships`):** Configure membership tiers, pricing, features, and inspect all member subscriptions.
- **Coach Assignments & Workout Audit (`/admin/assignments`, `/admin/workouts`):** Assign trainers to members and monitor recent club-wide workouts.

---

## 🛠️ Technology Stack

- **Backend Runtime:** Node.js (`>= 18.x`), Express.js
- **View Engine & Styling:** EJS Templates, Bootstrap 5.3.3, Lucide Icons, Custom CSS (`public/css/fitzone.css`)
- **Database:** Supabase PostgreSQL (`pg` connection pool with SSL)
- **Authentication:** `bcryptjs` password hashing + stateless HMAC-SHA256 signed HTTP-only cookies (`cookie-parser`)
- **Deployment & DNS:** Vercel Serverless Functions (`vercel.json`, `api/index.js`), DuckDNS (`www.fitzone-arena.duckdns.org`)

---

## 📁 Project Structure

```text
FitZone/
├── api/
│   ├── auth.js                    # Stateless HMAC cookie sessions, flash messages, role guards
│   ├── db.js                      # Supabase PostgreSQL pool, schema bootstrap & demo seeding
│   └── index.js                   # Express app & all Public, Member, Trainer, Admin routes
├── public/
│   ├── css/
│   │   └── fitzone.css            # Dark-charcoal & neon-lime theme styles
│   └── js/
│       └── fitzone.js             # Client-side UI & Lucide icon initialization
├── views/
│   ├── partials/                  # head, navbar, alerts, portal-nav, footer
│   ├── member/                    # dashboard, membership, workouts, trainers, profile
│   ├── trainer/                   # dashboard, member-workouts, plans
│   ├── admin/                     # dashboard, members, trainers, plans, memberships, assignments, workouts
│   ├── index.ejs                  # Public landing page
│   ├── login.ejs                  # Portal sign-in page
│   ├── register.ejs               # Member registration page
│   ├── access-denied.ejs          # 403 Forbidden view
│   └── error.ejs                  # Error handling view
├── gym_management_supabase.sql    # Full PostgreSQL schema, triggers, and seed data
├── package.json                   # Node.js dependencies and scripts
├── vercel.json                    # Vercel rewrites and serverless routing
├── .env.example                   # Environment variable template
└── README.md                      # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (`>= 18.x`)
- A [Supabase](https://supabase.com/) PostgreSQL project

### 1. Clone the Repository
```bash
git clone https://github.com/vvce25cse0423-lgtm/FitZone.git
cd FitZone
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Database
Run `gym_management_supabase.sql` in your **Supabase Dashboard → SQL Editor → New Query** (the app also auto-creates missing tables and seed plans/exercises on startup).

### 4. Run Locally
Create a `.env` file (never commit `.env`) or export environment variables, then start the server:
```bash
npm start
```
Open `http://localhost:3000/` in your browser.

---

## ⚙️ Configuration & Environment Variables

Set these variables in **Vercel → Project Settings → Environment Variables** (or locally in `.env`):

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | Supabase PostgreSQL Session Pooler URL (`postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require`) |
| `SESSION_SECRET` | Random 32+ character secret key used to sign session cookies |
| `FITZONE_SEED_DEMO_DATA` | Set to `true` to seed demo Admin, Trainer, and Member accounts; `false` for production |

---

## 🔒 Security & Data Integrity

- **Password Hashing:** All user passwords are salted and hashed using `bcryptjs` before storage.
- **Role-Based Access Control:** Every `/member/*`, `/trainer/*`, and `/admin/*` route enforces strict role checks via `requireRole(...)`.
- **Stateless Signed Cookies:** Session tokens are signed with HMAC-SHA256 (`httpOnly`, `sameSite: 'lax'`, `secure` in production).
- **Environment Isolation:** Database credentials and session secrets are stored exclusively in environment variables and excluded from Git via `.gitignore`.

---

## 🗺️ Future Enhancements

- 📊 **Interactive Progress Charts:** Visual lift progression and weekly volume analytics per exercise.
- 💳 **Payment Gateway Integration:** Live Razorpay / Stripe checkout for membership renewals.
- 📱 **QR Code Gym Check-In:** Digital member pass scanning at the gym front desk.
- 🔔 **Automated Expiry Reminders:** Email/SMS notifications before membership renewal dates.

---

## 📄 License

This project is licensed under the **MIT License**.

---

## 👨‍💻 Project Details & Team

| Field | Details |
| :--- | :--- |
| **Developer** | **Nitin Mahadev** |
| **Live Website** | [https://www.fitzone-arena.duckdns.org/](https://www.fitzone-arena.duckdns.org/) |
| **Version** | **V1.0** |
| **GitHub** | [vvce25cse0423-lgtm](https://github.com/vvce25cse0423-lgtm) |
| **Repository** | [https://github.com/vvce25cse0423-lgtm/FitZone](https://github.com/vvce25cse0423-lgtm/FitZone) |

---

<p align="center">
  🏋️ <i>Engineered for discipline, built for results — powering modern fitness clubs with FITZONE.</i>
</p>
