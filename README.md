# Cognifyz Full Stack Development Internship (Tasks 1–8)

All 8 tasks across Levels 1–4 are organized into separate folders by level and task, matching the Cognifyz submission guidelines.

## Project Structure

- `Level-1-Beginner/`
  - `Task-1/` — HTML form structure, Express server, and EJS server-side rendering (`http://localhost:3001`)
  - `Task-2/` — Inline CSS styles, inline JS client validation, Express server-side validation, and temporary in-memory storage (`http://localhost:3002`)
- `Level-2-Intermediate/`
  - `Task-3/` — Multi-section responsive UI with Bootstrap 5, custom CSS3 animations/transitions, and dark mode toggle (`http://localhost:3003`)
  - `Task-4/` — Complex password strength & validation rules, dynamic DOM skill chips/filtering, and History API client-side routing (`http://localhost:3004`)
- `Level-3-Advanced/`
  - `Task-5/` — RESTful CRUD API (`/api/tasks`) integrated with a `fetch()` front-end (`http://localhost:3005`)
  - `Task-6/` — Persistent SQLite database (`node:sqlite`), `scrypt` password hashing, JWT authentication, and ownership authorization (`http://localhost:3006`)
- `Level-4-Expert/`
  - `Task-7/` — OAuth 2.0 + PKCE flow, external GitHub & Open-Meteo API integration, `express-rate-limit`, and structured error handling (`http://localhost:3007`)
  - `Task-8/` — Request ID & timing logger middleware, async background job queue, and server-side TTL cache (`http://localhost:3008`)

## Quick Start

### Option 1: Unified Full Stack Portal App (All 8 Tasks in One App)

```bash
npm start
```

Open **http://localhost:3000** to browse the Portal Dashboard and launch Tasks 1–8 (`/task1/` through `/task8/`).

### Option 2: Run Any Task Standalone

```bash
npm run task1
npm run task2
npm run task3
npm run task4
npm run task5
npm run task6
npm run task7
npm run task8
```

Or run directly inside any task directory (e.g. `cd Level-1-Beginner/Task-1 && npm start`).

## Run Automated Verification

```bash
npm test
```
