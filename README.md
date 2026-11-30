# Cloud-Based To-Do List

A full-stack task management web application built for **IT 1381 - Cloud Computing Fundamentals**,
College of Computer and Information Sciences, Al Imam Mohammad Ibn Saud Islamic University.

Users can sign up, log in, and manage their tasks (add, edit, delete, mark complete) with due
dates, priority levels, search and filters. Tasks are stored in a cloud MongoDB database and
sync in real time across all open devices and browser tabs.

## Tech Stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 18 (Vite), Socket.IO client, plain CSS (responsive) |
| Backend   | Node.js, Express, Socket.IO |
| Database  | MongoDB (Mongoose ODM) - MongoDB Atlas in the cloud |
| Auth      | JWT (JSON Web Tokens) + bcrypt password hashing |

## Project Structure

```
cloud-todo/
  backend/
    src/
      index.js            - server entry: Express API + Socket.IO + static frontend
      config/db.js        - MongoDB connection (Atlas or local in-memory fallback)
      models/User.js      - user schema (email + bcrypt password hash)
      models/Task.js      - task schema (title, description, dueDate, priority, completed)
      middleware/auth.js  - JWT verification for REST and WebSocket
      routes/auth.js      - register / login / me
      routes/tasks.js     - task CRUD + search + filters
    test/smoke.test.js    - end-to-end API test suite (npm test)
  frontend/
    src/
      App.jsx             - session handling, login vs dashboard
      api.js              - fetch wrapper that attaches the JWT
      socket.js           - authenticated Socket.IO connection
      components/         - AuthPage, Dashboard, TaskForm, TaskItem, FilterBar
      styles.css          - responsive styling (mobile + desktop)
```

## Prerequisites

- Node.js 18 or newer (includes npm)

## Quick Start (local, zero setup)

The app runs out of the box with a built-in in-memory MongoDB, no database install needed.
Data resets when the server stops.

```bash
# Terminal 1 - backend API on http://localhost:5000
cd backend
npm install
npm start

# Terminal 2 - frontend dev server on http://localhost:5173
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Using a Real Cloud Database (MongoDB Atlas)

1. Create a free account at https://www.mongodb.com/atlas and create a free M0 cluster.
2. In **Database Access**, create a database user with a password.
3. In **Network Access**, allow access from anywhere (`0.0.0.0/0`) or your IP.
4. Click **Connect > Drivers > Node.js** and copy the connection string.
5. Create `backend/.env` from `backend/.env.example` and set:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/cloud-todo?retryWrites=true&w=majority
JWT_SECRET=<any-long-random-string>
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

6. Restart the backend. Data now persists in the cloud and syncs across devices.

## Running Tests

```bash
cd backend
npm test
```

The suite starts a real server with a temporary in-memory database and verifies
registration, login, password hashing, task CRUD, search, filters, per-user data
isolation, and real-time WebSocket events.

## Production Build (single server)

```bash
cd frontend && npm install && npm run build   # outputs frontend/dist
cd ../backend && npm start                    # serves API + built frontend on :5000
```

## Deployment (free tiers)

**Backend + database:**
1. Push this folder to a GitHub repository.
2. On https://render.com create a **Web Service** from the repo, root directory `backend`,
   build command `npm install`, start command `npm start`.
3. Add the environment variables `MONGODB_URI` (Atlas string) and `JWT_SECRET` in the Render dashboard.

**Frontend (Firebase Hosting):**
1. In `frontend/`, copy `.env.example` to `.env` and set `VITE_API_URL` to the Render backend URL.
2. `npm run build`, then `firebase init hosting` (public directory `dist`, single-page app: yes) and `firebase deploy`.
3. Set `CLIENT_ORIGIN` on Render to the Firebase Hosting URL (CORS).
4. Set `NODE_ENV=production` and a long random `JWT_SECRET` on Render (the server refuses to start without it).
   (Alternatively serve the built frontend from the backend for a single-service deployment.)

See the project report for a full step-by-step deployment guide with screenshots.

## Features

- User registration, login and logout (JWT, bcrypt password hashing)
- Add, edit, delete and complete tasks
- Due dates with overdue highlighting, High/Medium/Low priority badges
- Search by title/description and filter by status and priority
- Cloud persistence in MongoDB and real-time sync over WebSockets
- Responsive UI for mobile and desktop
