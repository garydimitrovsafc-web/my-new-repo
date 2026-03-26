# BrightSwap 🔄
**Student Buy & Sell Marketplace — University of Brighton**

A full-stack web application built with React + Node.js/Express + SQLite.

---

## Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | React 18, React Router, Axios, Vite |
| Backend    | Node.js, Express                    |
| Database   | SQLite via better-sqlite3           |
| Auth       | JWT (jsonwebtoken) + bcryptjs       |
| Uploads    | Multer (local filesystem)           |
| Styling    | Custom CSS (no framework)           |

---

## Quick Start

### 1. Install dependencies

```bash
# Root (concurrently for dev)
npm install

# Backend
cd server && npm install && cd ..

# Frontend
cd client && npm install && cd ..
```

### 2. Run in development

```bash
npm run dev
```

This starts:
- **API server** at `http://localhost:5000`
- **React dev server** at `http://localhost:5173`

The Vite proxy forwards all `/api` and `/uploads` requests to the Express server, so no CORS issues during dev.

---

## Demo Accounts

| Email                          | Password    | Role  |
|--------------------------------|-------------|-------|
| `admin@brighton.ac.uk`         | `Admin1234` | Admin |
| `alex.chen@brighton.ac.uk`     | `Password1` | User  |
| `priya.k@brighton.ac.uk`       | `Password1` | User  |
| `tom.w@brighton.ac.uk`         | `Password1` | User  |
| `sara.n@brighton.ac.uk`        | `Password1` | User  |

You can also register your own `@brighton.ac.uk` account.

---

## Features

- ✅ University email (`@brighton.ac.uk`) gated registration
- ✅ JWT authentication with httpOnly-safe token storage
- ✅ bcrypt password hashing (10 salt rounds)
- ✅ Browse listings with search, category, condition, price filters
- ✅ Listing creation (3-step form) with image upload (up to 4 photos)
- ✅ Listing detail with view counter, favourite, flag/report
- ✅ In-app messaging with conversation threads (5s polling)
- ✅ My Listings dashboard (active / sold / saved tabs)
- ✅ Admin panel: flagged listing moderation, user management, platform stats
- ✅ Rate limiting on all API routes
- ✅ SQL injection protection via parameterised queries
- ✅ Input validation on all endpoints (express-validator)
- ✅ MIME type validation on image uploads

---

## API Reference

### Auth
| Method | Endpoint              | Auth | Description        |
|--------|-----------------------|------|--------------------|
| POST   | `/api/auth/register`  | No   | Create account     |
| POST   | `/api/auth/login`     | No   | Login              |
| GET    | `/api/auth/me`        | Yes  | Get current user   |
| DELETE | `/api/auth/account`   | Yes  | Delete own account |

### Listings
| Method | Endpoint                          | Auth     | Description             |
|--------|-----------------------------------|----------|-------------------------|
| GET    | `/api/listings`                   | Optional | Browse with filters     |
| GET    | `/api/listings/:id`               | Optional | Get single listing      |
| POST   | `/api/listings`                   | Yes      | Create listing          |
| PATCH  | `/api/listings/:id`               | Yes      | Update listing          |
| DELETE | `/api/listings/:id`               | Yes      | Delete listing          |
| POST   | `/api/listings/:id/favourite`     | Yes      | Toggle favourite        |
| POST   | `/api/listings/:id/flag`          | Yes      | Report listing          |
| GET    | `/api/listings/user/me`           | Yes      | Your listings           |
| GET    | `/api/listings/user/favourites`   | Yes      | Your saved listings     |

### Messages
| Method | Endpoint                                    | Auth | Description           |
|--------|---------------------------------------------|------|-----------------------|
| GET    | `/api/messages`                             | Yes  | All conversations     |
| GET    | `/api/messages/:listingId/:otherUserId`     | Yes  | Thread               |
| POST   | `/api/messages`                             | Yes  | Send message          |
| GET    | `/api/messages/unread/count`               | Yes  | Unread count          |

### Admin
| Method | Endpoint                          | Admin | Description           |
|--------|-----------------------------------|-------|-----------------------|
| GET    | `/api/admin/stats`                | Yes   | Platform stats        |
| GET    | `/api/admin/flags`                | Yes   | Open flags            |
| POST   | `/api/admin/flags/:id/approve`    | Yes   | Dismiss flag          |
| POST   | `/api/admin/flags/:id/remove`     | Yes   | Remove listing        |
| GET    | `/api/admin/users`                | Yes   | All users             |
| DELETE | `/api/admin/users/:id`            | Yes   | Delete user           |

---

## Project Structure

```
brightswap/
├── package.json              # Root scripts (dev, install:all)
├── server/
│   ├── server.js             # Express app entry point
│   ├── .env                  # Environment variables
│   ├── package.json
│   ├── db/
│   │   └── database.js       # SQLite init + seed data
│   ├── middleware/
│   │   └── auth.js           # JWT middleware
│   ├── routes/
│   │   ├── auth.js
│   │   ├── listings.js
│   │   ├── messages.js
│   │   ├── admin.js
│   │   └── categories.js
│   └── uploads/              # Uploaded images (gitignored)
└── client/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── utils/api.js          # Axios instance + interceptors
        ├── context/AuthContext.jsx
        ├── hooks/useToast.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ListingCard.jsx
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Browse.jsx
            ├── ListingDetail.jsx
            ├── CreateListing.jsx
            ├── Messages.jsx
            ├── Chat.jsx
            ├── MyListings.jsx
            └── Admin.jsx
```

---

## Environment Variables (`server/.env`)

```
PORT=5000
JWT_SECRET=change_this_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DB_PATH=./db/brightswap.db
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880
```

---

## Production Build

```bash
# Build frontend
cd client && npm run build

# Serve everything from Express
cd ../server && NODE_ENV=production node server.js
```

In production mode, Express will serve the built React files from `client/dist`.
Add this to `server.js` for production static serving:

```js
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (_, res) => res.sendFile(path.join(__dirname, '../client/dist/index.html')));
}
```
