# Job Application Tracker

A MERN app that helps students and job seekers track applications, instead of losing them across emails and spreadsheets.

## Features
- Register and log in (bcrypt password hashing, JWT)
- Add, view, edit and delete applications
- Status board with drag-and-drop or a dropdown
- Login rate limiting (5 failed attempts per 15 minutes)
- Search by company or role, with interview dates and notes
- Dashboard cards for total applications, response rate, interviews and offers
- Pop-up form for adding and editing applications
- Responsive layout with light and dark mode

**Workflow:** sign up, add an application, move it as it progresses, edit or delete it.

## Technologies
MongoDB, Mongoose, Express, React, Vite, Node.js, node:test

## Architecture
    React (client) -> REST API with JWT (server) -> MongoDB

- `client/src`: `api.js` (requests), `Auth.jsx`, `Board.jsx`
- `server`: `app.js` (routes, errors), `models.js` (schemas), `index.js` (startup)

## Setup and run
Needs Node.js 20.19+ and MongoDB (local or Atlas).

    cd server
    npm install
    cp .env.example .env     # Windows: copy .env.example .env
    npm run dev

Set JWT_SECRET (and MONGO_URI for Atlas) in `.env`. In a second terminal:

    cd client
    npm install
    npm run dev

Open http://localhost:5173

If the server fails with `querySrv ECONNREFUSED`, your network's DNS could not look up the Atlas address. Add these lines at the top of `server/index.js` (and `server/api.test.js` for tests):

    import dns from 'node:dns';
    dns.setServers(['8.8.8.8', '1.1.1.1']);

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Sign up, log in |
| GET, POST | /api/jobs | List, create |
| PUT, DELETE | /api/jobs/:id | Update, delete |

## Testing
With local MongoDB running: `cd server && npm test`. For Atlas, set TEST_MONGO_URI first.
Result: 3 tests passed, 0 failed.

## Known limitations
- Token is kept in localStorage, so an XSS flaw could expose it
- Search runs in the browser
- No automated frontend tests
- Rate limit counts are held in memory and reset when the server restarts; behind a hosting proxy, Express `trust proxy` must be set

## Screenshots

### Login page
![Login page](pics/homepage.png)

### Empty dashboard
![Empty dashboard](pics/dashboard.png)

### Adding an application
![Add application form](pics/add-jobs.png)

### Dashboard with an application and search
![Dashboard with an application](pics/dashboard-filled.png)

## AI development experience with Code0
I used Code0 (CodeZero AI IDE) in VS Code for these development tasks.

| Task | How Code0 helped | What was verified | Outcome |
|---|---|---|---|
| Understand login and JWT protection | Explained how registration, login and protected routes work | Compared with `server/app.js` | Clear picture of the authentication flow |
| Add login rate limiting | Added the `express-rate-limit` package and import | Review showed the limiter was not yet applied to the route | Completed: login is blocked after 5 failures, covered by an API test |
| Test invalid interview dates | Added test cases for badly formed and impossible dates | Impossible dates such as 30 February passed the original format check, and a test block was duplicated | Validator now checks real calendar dates; duplicate removed |
