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
   | `JWT_SECRET` | Secret key used to sign JWT tokens (long random string) |
   | `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |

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
├── docs/          # Postman collection
├── middlewares/   # auth check, file upload, validation, error handling
├── models/        # Mongoose schemas
├── routes/        # API routes
└── server.js      # entry point
```

## API

Base URL: `http://localhost:5000/api`. All endpoints except `/auth/*` and `/health` need the header
`Authorization: Bearer <token>` (the token comes from register or login).

Images (avatar, post image) are sent as `multipart/form-data` (max 5 MB, JPG/PNG/WEBP/GIF) and stored as Base64.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Sign up: `{ email, fullName, username, password }` |
| POST | `/auth/login` | Log in: `{ login, password }` (login = email or username) |
| GET | `/users/me` | My profile with posts/followers/following counts |
| PUT | `/users/me` | Update profile: `username`, `fullName`, `bio`, `website`, file `avatar` |
| GET | `/users/search?q=` | Search users by username or full name |
| GET | `/users/:id` | Profile of any user |
| GET | `/posts?page=&limit=` | Feed, newest first, paginated |
| POST | `/posts` | Create post: file `image`, `caption` |
| GET | `/posts/explore?limit=` | Random posts |
| GET | `/posts/user/:userId` | Posts of one user |
| GET | `/posts/:id` | One post |
| PUT | `/posts/:id` | Update caption and/or image (author only) |
| DELETE | `/posts/:id` | Delete post with its likes, comments and notifications (author only) |
| POST | `/likes/post/:postId` | Like / unlike (toggle) |
| GET | `/likes/post/:postId` | Users who liked the post |
| GET | `/comments/post/:postId` | Comments of a post |
| POST | `/comments/post/:postId` | Add comment: `{ text }` |
| DELETE | `/comments/:id` | Delete comment (comment author or post author) |
| POST | `/follows/:userId` | Follow a user |
| DELETE | `/follows/:userId` | Unfollow |
| GET | `/follows/:userId/followers` | Followers of a user |
| GET | `/follows/:userId/following` | Who the user follows |
| GET | `/notifications` | My notifications and unread count |
| PATCH | `/notifications/read-all` | Mark all as read |
| PATCH | `/notifications/:id/read` | Mark one as read |

Errors always come as JSON `{ "message": "..." }` with a status code:
`400` invalid data, `401` not logged in, `403` no rights, `404` not found, `409` duplicate, `413` body too large, `500` server error.

### Postman

Import `backend/docs/ICHGRAM.postman_collection.json` into Postman. Run **Auth → Login** (or Register) first:
the token is saved to the `{{token}}` variable automatically and used by all other requests.
