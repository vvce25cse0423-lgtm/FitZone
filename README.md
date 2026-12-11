# FITZONE – Gym Management System

**Live Website:** [https://www.fitzone-arena.duckdns.org/](https://www.fitzone-arena.duckdns.org/)

A full-stack Gym Management Web Application built with **Node.js**, **Express**, **EJS**, **Bootstrap 5**, and **Supabase PostgreSQL**, deployed on **Vercel**.

---

## Features

- **Public Portal:** Landing page with active membership plans, certified trainer showcase, facilities, and member registration.
- **Member Portal (`/member/dashboard`):** View active membership, activate/upgrade plans, log and edit workouts with total volume tracking, view assigned trainer and custom workout plans, and update profile.
- **Trainer Portal (`/trainer/dashboard`):** View assigned members, inspect member workout logs, and create or update custom workout plans.
- **Admin Portal (`/admin/dashboard`):** Manage members, trainers, membership plans, subscriptions, trainer-to-member assignments, and workout logs.

---

## Tech Stack

- **Backend:** Node.js, Express, `bcryptjs`, stateless HMAC-signed cookie sessions
- **Frontend:** EJS Templates, Bootstrap 5, Lucide Icons, custom dark-charcoal & neon-lime UI (`public/css/fitzone.css`)
- **Database:** Supabase PostgreSQL (`pg`)
- **Hosting:** Vercel Serverless Functions (`vercel.json`, `api/index.js`)

---

## Setup & Deployment

1. **Database Schema:** Run `gym_management_supabase.sql` in your Supabase **SQL Editor**.
2. **Environment Variables:** Set the following in Vercel (or `.env` locally, never commit `.env`):
   - `DATABASE_URL` — Supabase PostgreSQL Session Pooler connection string
   - `SESSION_SECRET` — Random 32+ character secret for signing session cookies
   - `FITZONE_SEED_DEMO_DATA` — `true` (optional, seeds demo Admin/Trainer/Member accounts) or `false`
3. **Run Locally:**
   ```bash
   npm install
   npm start
   ```
