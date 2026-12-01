# 🌱 HabitFlow

<div align="center">

  <h3>Build better habits. Stay consistent. Track your progress.</h3>

  <p>
    A full-stack habit tracker designed to help you build routines,
    stay accountable, and visualize your personal growth.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
    <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
    <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white" />
    <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" />
    <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
    <img src="https://img.shields.io/badge/Neon-00E599?style=for-the-badge&logo=neon&logoColor=black" />
  </p>

  <p>
    <a href="https://habit-flow-roan-one.vercel.app">
      <strong>🌐 Live Demo</strong>
    </a>
    &nbsp; • &nbsp;
    <a href="https://github.com/Suhaib-Mustafe/Habit-Flow">
      <strong>📂 Repository</strong>
    </a>
  </p>

</div>

---

## 📖 About

HabitFlow is a full-stack habit tracking application that helps users create meaningful habits, manage flexible schedules, track daily completions, and monitor their consistency over time.

The goal is simple: make building better habits easier through structured routines, progress tracking, and a clean user experience.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🎯 Habit Management | Create and manage personal habits |
| 📅 Flexible Scheduling | Set specific weekdays for each habit |
| ⏳ Custom Durations | Choose 7 days, 30 days, forever, or a custom duration |
| ✅ Daily Tracking | Track habit completions by date |
| 🔥 Streak Tracking | Monitor consistency and consecutive progress |
| 💤 Rest Days | Exclude rest days from missed counts and streak breaks |
| 📈 Progress Analytics | Monitor habit performance and progress |
| 🗓️ Schedule History | Preserve previous schedules when updating habits |
| 💾 Persistent Database | Store application data using PostgreSQL |
| 🔄 REST API | Communicate between frontend and backend |

---

## 📸 Screenshots

<div align="center">

<!-- Replace these paths with your actual screenshots -->

<img src="client/public/screenshots/dashboard.png" width="90%" alt="HabitFlow Dashboard" />

<br />

<em>Dashboard — Track your habits and daily progress</em>

</div>

<details>
<summary>📷 View More Screenshots</summary>

<br />

<div align="center">

<img src="client/public/screenshots/habits.png" width="85%" alt="Habits Page" />

**Habits Management**

<br /><br />

<img src="client/public/screenshots/calendar.png" width="85%" alt="Calendar View" />

**Calendar View**

<br /><br />

<img src="client/public/screenshots/analytics.png" width="85%" alt="Analytics Dashboard" />

**Analytics**

</div>

</details>

---

## 🛠️ Tech Stack

### Frontend
- ⚛️ React
- ⚡ Vite
- 🟨 JavaScript
- 🎨 CSS

### Backend
- 🟢 Node.js
- 🚂 Express.js
- 🔗 REST API

### Database
- 🐘 PostgreSQL
- ☁️ Neon

### Deployment
- ▲ Vercel — Frontend
- 🚀 Render — Backend
- 🐘 Neon — Database

---

## 🏗️ Architecture

HabitFlow follows a client-server architecture.

The frontend communicates with the Express REST API, which handles application logic and database operations.

The client never connects directly to PostgreSQL.

```mermaid
flowchart TD
    A["⚛️ React + Vite Frontend"] --> B["🚀 Express REST API"]
    B --> C["🐘 Neon PostgreSQL Database"]
```

---

## 📂 Project Structure

```text
HabitFlow/
│
├── client/
│   └── React + Vite frontend
│
├── server/
│   └── Express backend and API
│
├── package.json
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
- npm
- PostgreSQL database hosted on [Neon](https://neon.tech/)

### 1️⃣ Clone the repository

```bash
git clone https://github.com/Suhaib-Mustafe/Habit-Flow.git

cd Habit-Flow
```

### 2️⃣ Install dependencies

```bash
npm install

npm install --prefix server

npm install --prefix client
```

### 3️⃣ Configure the backend

Create your backend environment file:

```bash
cp server/.env.example server/.env
```

Add your Neon database connection string:

```env
DATABASE_URL=your_neon_database_connection_string
```

> ⚠️ The database must already contain the required schema and demo user. The server does not create or modify tables.

### 4️⃣ Configure the frontend (Optional)

Create `client/.env` if you need to customize the API URL:

```env
VITE_API_URL=http://localhost:3001/api
```

### 5️⃣ Run the application

From the project root:

```bash
npm run dev
```

Alternatively, start the frontend and backend separately:

```bash
npm run dev --prefix server

npm run dev --prefix client
```

---

## 🗄️ Database Schema

HabitFlow uses an existing PostgreSQL database.

The application expects the following tables:

- `users`
- `user_settings`
- `categories`
- `habits`
- `habit_schedules`
- `habit_completions`

No migrations or table creation are included in the application.

---

## 📅 Scheduling System

HabitFlow uses JavaScript weekday values:

| Day | Value |
|---|---:|
| Sunday | 0 |
| Monday | 1 |
| Tuesday | 2 |
| Wednesday | 3 |
| Thursday | 4 |
| Friday | 5 |
| Saturday | 6 |

### Schedule Versioning

When a habit schedule is updated, the application creates a new schedule version instead of overwriting the previous one.

This helps preserve historical completion records.

### Rest Days

Rest days are excluded from:

- Missed habit counts
- Streak breaks

### Habit Durations

Habits can have the following durations:

- 7 days
- 30 days
- Forever
- Custom duration

Custom durations use positive calendar-day values. Finite durations include the start date and are managed through the schedule's `effective_to` date.

---

## 🌐 Deployment

### Backend — Render

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Build Command | `npm install` |
| Start Command | `npm start` |

Environment variables:

```env
DATABASE_URL=your_neon_database_connection_string
CLIENT_ORIGIN=https://habit-flow-roan-one.vercel.app
GEMINI_API_KEY=your_google_ai_studio_api_key
GEMINI_MODEL=gemini-3.8-flash
```

Render automatically provides the `PORT` environment variable.

### Frontend — Vercel

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Environment variable:

```env
VITE_API_URL=https://habit-flow-notl.onrender.com/api
```

> Redeploy the frontend after updating environment variables because Vite embeds them during the build process.

### AI Habit Coach

The AI Coach is available at `/coach`. The Express API provides `POST /api/ai/chat`, `POST /api/ai/analyze`, and `POST /api/ai/weekly-report`. The backend loads the signed-in (currently demo) user's scheduled habit totals from PostgreSQL; the browser never receives the Gemini key. Requests are limited to 10 per minute per user/IP in each backend process.

Set `GEMINI_API_KEY` in `server/.env` for local work and in Render's backend environment settings for deployment. Generate a key in Google AI Studio. `GEMINI_MODEL` defaults to `gemini-3.8-flash`, which Google lists as a stable model with free-tier input/output pricing; model availability and quotas can change. Do not put either variable in Vercel or a `VITE_` variable. Chat history only exists in the open page and is not stored; no database migration is needed. Habit names and completion counts for the last 30 days (7 days for the weekly report) are sent to Gemini; completion notes are not sent. Google's free tier may use submitted content to improve its products, so avoid sending sensitive details. See [Gemini model details](https://aistudio.google.com/docs/models/gemini-3.8-flash) and [API pricing](https://aistudio.google.com/docs/pricing).

Run the backend tests with `npm test --prefix server` and build the frontend with `npm run build --prefix client`. To try the coach locally, configure both `DATABASE_URL` and `GEMINI_API_KEY`, then run `npm run dev`. For production, add the key to Render and deploy the backend, then deploy the frontend to Vercel as usual; no new frontend environment variable is required.

The existing server middleware currently assigns every request to the configured demo user (`demo@habitflow.app`) and is not a multi-account authentication system. Coach queries are explicitly scoped by `req.userId`, but production per-user privacy requires replacing that existing demo middleware with real authentication before enabling multiple users.

---

## 🧪 Testing

Run the backend tests:

```bash
npm test --prefix server
```

Focused tests cover scheduling and date-related logic.

---

## 🔐 Security

- Database credentials are stored in environment variables.
- `.env` files are excluded from version control.
- The frontend does not access PostgreSQL directly.
- Database operations are handled by the backend API.

---

## 🌍 Live Application

<p align="center">

🌐 **Frontend**

https://habit-flow-roan-one.vercel.app

<br />

⚙️ **Backend API**

https://habit-flow-notl.onrender.com

</p>

---

## 👨‍💻 Author

<div align="center">

### Suhaib Mustafe

Full-Stack Developer | Student

<a href="https://github.com/Suhaib-Mustafe">
  GitHub Profile
</a>

</div>

---

<div align="center">

### ⭐ If you find HabitFlow useful, consider giving the repository a star!

<sub>Built with 💚 and a commitment to consistency.</sub>

</div>
