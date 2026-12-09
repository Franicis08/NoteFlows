# NoteFlow

## Storage and authentication
- MongoDB Atlas stores user accounts and note records.
- Cloudinary stores uploaded note images. MongoDB stores the Cloudinary secure URLs and public IDs.
- The browser does not store notes or JWT tokens in localStorage. Authentication uses an HttpOnly cookie.
- Passwords are hashed with bcrypt. OTP values are hashed before storage.

## Setup
1. Install Node.js and pnpm.
2. In `server`, run `pnpm install`.
3. Edit `server/.env` and enter your own Atlas, JWT, Mailtrap and Cloudinary values.
4. In `server`, run `pnpm dev`.
5. In `client`, run `pnpm install`, edit `client/.env` if needed, then run `pnpm dev`.

The client defaults to `http://localhost:5000/api`. The backend CORS origin must match the Vite URL.

## MongoDB Atlas
Use the Atlas driver's connection string. Replace the username, password and cluster host with your own values. URL-encode special characters in the database password. In Atlas Network Access, allow your development IP address.

## Cloudinary
Set the Cloudinary cloud name, API key and API secret in `server/.env`. Image files are uploaded by the backend; only Cloudinary URLs and public IDs are saved in MongoDB.

## API routes
- `POST /api/auth/register`
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-otp`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/me`
- `PATCH /api/auth/profile`
- `PATCH /api/auth/change-password`
- `GET /api/notes`
- `POST /api/notes` (multipart form fields: `title`, `content`, repeated `images`)
- `GET /api/notes/:id`
- `PATCH /api/notes/:id` (multipart form fields: `title`, `content`, `removeImageIds`, repeated `images`)
- `DELETE /api/notes/:id`

## Postman
For login, send a POST request to `/api/auth/login`. Postman should retain the `noteflow_token` HttpOnly cookie for subsequent protected requests. For the browser, `fetch` sends credentials automatically through `credentials: "include"`.

Never commit `.env`. Rotate credentials if they have ever been shared publicly.

\n## Guest notes and image access\n\nVisitors can create, view, edit, search and delete text notes without signing in. Guest notes are stored in that browser only. Signing in enables account-backed notes in MongoDB and image attachments stored in Cloudinary. Guest notes are not automatically merged into an account.\n\n## Environment file\n\nThe backend environment file is `server/.env`. It was renamed from `.env.example` without changing its contents. Keep it private and do not commit it.\n\n## Install backend dependencies\n\nFrom `server`, run `pnpm install` and then `pnpm dev`. The password hashing dependency is `bcryptjs`, which does not require a native build script.\n