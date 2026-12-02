# GLAJ News — Firebase to TypeScript migration

This is a replacement application split into a **Vercel frontend**, **Render Express API**, and **Neon PostgreSQL database**. It is based on the uploaded `glajnews-master.zip` source and retains its public navigation/category structure, editorial news layout, featured/trending story, latest-news list, article page, video category, contact form and admin content workflow. Original image assets from `public/image/` and `newpac.jpg` are retained.

## What was found in the source

- Original frontend: Create React App + React 18, JavaScript/JSX, React Router and Bootstrap.
- Firebase project config in `src/firebase.js`; Firestore collections used by the app: `posts`, `user`, and `contact`.
- Firebase Authentication was imported, but the existing login flow actually looked up a user record and stored its document ID in localStorage. It did not verify the submitted password. **Do not carry this authentication behavior into production.**
- Firestore post fields used by the UI include `title`, `content`, `imageUrl`, `PublishBy`, `category`, `Blogtype`, `fileType`, `blogid`, `is_eye_witness`, `is_active`, `is_Approved`, and `createdAt`.
- Firebase Storage was used for post media. The replacement uses Cloudinary for durable media storage (Render's local filesystem is ephemeral).
- The source includes admin screens for create/view/delete posts, view users and support/contact messages.

## Project layout

```text
frontend/   Vite + React + TypeScript; deploy this directory to Vercel
backend/    Express + TypeScript API; deploy this directory to Render
backend/sql/schema.sql   Neon PostgreSQL schema
```

## 1. Neon database

1. Create a Neon project and copy its pooled or direct connection string.
2. Set `DATABASE_URL` in the backend environment. Keep `?sslmode=require` on the connection string.
3. From `backend/`, run `npm install`, then `npm run db:migrate`.
4. Create the first administrator: `npm run admin:create -- "GLAJ Admin" admin@example.com "Use-A-Long-Random-Password!"`.

The admin creation command is run locally against the configured Neon database. Do not expose database credentials in the frontend.

## 2. Render backend

- Create a new **Web Service** from this repository.
- Root directory: `backend`
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Add environment variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET` (long random secret), and `FRONTEND_URL` (your deployed Vercel origin; comma-separated origins are supported).
- Configure Cloudinary variables `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` and optionally `CLOUDINARY_FOLDER` to enable media uploads.
- Health check path: `/api/health`.

## 3. Vercel frontend

- Import the repository into Vercel.
- Root directory: `frontend`.
- Framework preset: Vite.
- Build command: `npm run build`; output directory: `dist`.
- Add `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`.
- Redeploy after setting the environment variable.

The Vite config does not need a special rewrite for the SPA on Vercel; Vercel's Vite preset handles client-side routes. If deploying with a custom configuration, ensure routes such as `/posts/:id` and `/auth/login` fall back to `index.html`.

## API

- `GET /api/health`
- `POST /api/auth/login` `{email,password}`
- `GET /api/auth/me` (Bearer token)
- `GET /api/posts?category=politics&type=video&limit=50&offset=0`
- `GET /api/posts/:id`
- `POST /api/posts` (Bearer token)
- `PATCH /api/posts/:id` (Bearer token)
- `DELETE /api/posts/:id` (Bearer token; soft delete)
- `POST /api/uploads` (Bearer token; multipart field `file`, requires Cloudinary)
- `POST /api/contact`
- `GET /api/admin/messages` (Bearer token)
- `GET /api/admin/users` (admin token)

## Firestore data migration — important

The replacement code does **not** automatically copy live Firestore records. Export the old Firestore data before shutting down Firebase. Map the `posts` collection into the PostgreSQL `posts` columns in `backend/sql/schema.sql`; convert Firestore Timestamp values to ISO timestamps; preserve the old document ID in `legacy_id`; map `imageUrl` to `image_url`, `Blogtype` to `blog_type`, `PublishBy` to `publish_by`, `fileType` to `file_type`, `blogid` to `blog_id`, `is_Approved` to `is_approved`, and `createdAt` to `created_at`. Only migrate records that should remain public as `is_active=true` and `is_approved=true`.

For users, do not copy old password-like fields or trust the old localStorage token. The old login code did not validate passwords. Create new admin/editor accounts with fresh bcrypt password hashes using a controlled admin-provisioning process. Contact messages map from `contact` to `contact_messages`.

Media URLs: existing Firebase Storage download URLs can continue to be read during a transition, but new uploads should use `/api/uploads` and Cloudinary. Move the media to Cloudinary before removing Firebase Storage if you want to fully retire Firebase.

## Local development

Terminal 1:
```bash
cd backend && cp .env.example .env && npm install
npm run db:migrate
npm run admin:create -- "GLAJ Admin" admin@example.com "Use-A-Long-Random-Password!"
npm run dev
```

Terminal 2:
```bash
cd frontend && cp .env.example .env && npm install && npm run dev
```

Frontend defaults to `http://localhost:4000/api` for the API and Vite runs on `http://localhost:5173`.

## Scope / follow-up work

This is a clean TypeScript replacement foundation, not a byte-for-byte transpilation of every legacy screen. The key public and editorial workflows are recreated; the legacy view-user/support admin screens, rich-text editor, full-text search, video player behavior, and automated Firestore export/import still need to be ported or verified against production data. The admin UI supports media file uploads through the Cloudinary-backed `/api/uploads` endpoint, or an existing media URL. Review all HTML article content before rendering it from untrusted sources; add sanitization (e.g. DOMPurify) before enabling arbitrary public submissions.
