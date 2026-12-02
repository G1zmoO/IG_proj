# ICHGRAM

A mini Instagram clone: users sign up, publish photo posts, like and comment, follow each other, search for users, get notifications and chat.

## Stack

- **Backend:** Node.js, Express, MongoDB + Mongoose
- **Frontend:** React (coming later)

## Backend: getting started

1. Install [Node.js](https://nodejs.org/) and MongoDB (local install or MongoDB Atlas).
2. Install dependencies:

   ```bash
   cd backend
   npm install
   ```

3. Copy `.env.example` to `.env` and fill in your values:

   | Variable | Meaning |
   |---|---|
   | `PORT` | Port the API listens on (default `5000`) |
   | `MONGO_URI` | MongoDB connection string |
   | `CLIENT_URL` | Frontend address allowed by CORS |

4. Start the server:

   ```bash
   npm run dev   # with auto-restart (nodemon)
   npm start     # plain node
   ```

5. Check it works: `GET http://localhost:5000/api/health` returns `{ "status": "ok" }`.

## Backend structure

```
backend/
├── config/        # settings, database connection
├── controllers/   # request handling logic
├── middlewares/   # middleware, e.g. auth check
├── models/        # Mongoose schemas
├── routes/        # API routes
└── server.js      # entry point
```
