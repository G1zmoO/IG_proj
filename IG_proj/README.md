# ICHGRAM

A mini Instagram clone: users sign up, publish photo posts, like and comment, follow each other, search for users, get notifications and chat.

## Stack

- **Backend:** Node.js, Express, MongoDB + Mongoose, JWT, bcrypt, multer, Socket.io, Nodemailer
- **Frontend:** React (Vite), Redux Toolkit, React Router, axios, Socket.io client, CSS Modules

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
   | `CLIENT_URL` | Frontend address: allowed by CORS and used in reset-password links |
   | `JWT_SECRET` | Secret key used to sign JWT tokens (long random string) |
   | `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Mail server for password reset emails (optional, e.g. Gmail with an app password). If `SMTP_HOST`, `SMTP_USER` or `SMTP_PASS` is empty, the email is printed to the server console |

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

## Frontend: getting started

The backend must be running first.

```bash
cd frontend
npm install
cp .env.example .env   # API address, default http://localhost:5000/api
npm run dev            # http://localhost:5173
```

| Variable | Meaning |
|---|---|
| `VITE_API_URL` | Backend API address |
| `VITE_SOCKET_URL` | Socket.io server address (backend without `/api`) |

Other scripts: `npm run build` (production build to `dist/`), `npm run lint`.

## Frontend structure

```
frontend/src/
├── api/          # axios instance: base URL, token interceptor, 401 handling
├── assets/       # logo
├── components/   # reusable components: Layout, Sidebar, Footer, Modal, Avatar, icons...
├── context/      # SocketContext: Socket.io connection; turns socket events into Redux actions
├── hooks/        # custom hooks: notifications panel, image upload, Escape key
├── store/        # Redux store and slices: auth, posts, notifications, chat
├── pages/        # one component per page
├── utils/        # dates, number format, validation
├── App.jsx       # routes
└── main.jsx      # entry point
```

## API

Base URL: `http://localhost:5000/api`. All endpoints except `/auth/*` and `/health` need the header
`Authorization: Bearer <token>` (the token comes from register or login).

Images (avatar, post image) are sent as `multipart/form-data` (max 5 MB, JPG/PNG/WEBP/GIF) and stored as Base64.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Sign up: `{ email, fullName, username, password }` |
| POST | `/auth/login` | Log in: `{ login, password }` (login = email or username) |
| POST | `/auth/forgot-password` | Request a password reset link: `{ login }` (see note below) |
| POST | `/auth/reset-password/:token` | Set a new password by the link token: `{ password }`, returns `{ token, user }` |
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
| POST | `/likes/comment/:commentId` | Like / unlike a comment (toggle) |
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
| GET | `/messages/conversations` | My chats: other user, last message, unread count |
| GET | `/messages/:userId?limit=&before=` | Chat history with a user (older pages via `before`) |
| POST | `/messages/:userId` | Send a message over REST: `{ text }` (also delivered via socket) |
| PATCH | `/messages/:userId/read` | Mark all messages from this user as read |

Password reset: the backend emails the link `CLIENT_URL/reset/<token>` to the account address (Nodemailer, SMTP settings in `.env`). The link is valid for 1 hour and works once. Without SMTP settings the email is printed to the server console instead.

Errors always come as JSON `{ "message": "..." }` with a status code:
`400` invalid data, `401` not logged in, `403` no rights, `404` not found, `409` duplicate, `413` body too large, `500` server error.

### Real-time (Socket.io)

Socket.io runs on the same port as the API. Connect with the JWT token:

```js
import { io } from 'socket.io-client';
const socket = io('http://localhost:5000', { auth: { token } });
```

Each user automatically joins a private room named after their id.

| Direction | Event | Data |
|---|---|---|
| client → server | `sendMessage` | `{ to: userId, text }`, optional callback gets `{ ok, message }` or `{ ok: false, error }` |
| client → server | `typing` | `{ to: userId }` |
| server → client | `receiveMessage` | saved message (sent to both sender and recipient) |
| server → client | `typing` | `{ from: userId }` |
| server → client | `messagesRead` | `{ by: userId }`: the other user has read your messages |
| server → client | `newNotification` | new like / comment / follow notification, or a new post by someone you follow |
| server → client | `onlineUsers` | ids of users online (sent once on connect) |
| server → client | `userOnline` / `userOffline` | id of the user who came online / went offline |

### Postman

Import `backend/docs/ICHGRAM.postman_collection.json` into Postman. Run **Auth → Login** (or Register) first:
the token is saved to the `{{token}}` variable automatically and used by all other requests.
