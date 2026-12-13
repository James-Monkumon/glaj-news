# GLAJ News — Project Structure

## Application architecture

The project is organised as two independently installable applications:

- `frontend/`: React, TypeScript and Vite website.
- `backend/`: Express, TypeScript and PostgreSQL API.

### Frontend source map

- `src/pages/`: route-level screens (home, article, category, search, contact).
- `src/pages/admin/`: login and administration screens.
- `src/components/layout/`: shared site header, footer, shell and story cards.
- `src/services/`: API client, request caching and Cloudinary upload helper.
- `src/utils/`: category and story-type normalisation.
- `src/styles/`: global site styles and article reading typography.
- `src/App.tsx`: route table only.
- `src/main.tsx`: React application entrypoint.

`src/api.ts` remains as a compatibility re-export. Existing imports can continue to work while new code imports from `src/services/api.ts`.

### Backend source map

- `src/app.ts`: Express middleware, CORS, rate limiting and error handling.
- `src/server.ts`: serverless entrypoint re-export used by Vercel.
- `src/dev.ts`: local/Render HTTP server entrypoint.
- `src/routes/api.routes.ts`: existing API endpoint registration and response behaviour.
- `src/config/database.ts`: PostgreSQL connection pool.
- `src/db.ts`: compatibility re-export for the database pool.
- `sql/`: database schema and migration assets.

The existing API paths, JSON response shapes, authentication roles, PostgreSQL schema and Cloudinary direct-upload flow are preserved in this organisational refactor.

## Local development

Run the backend in one terminal:

```bash
cd backend
npm install
npm run dev
```

Run the frontend in another terminal:

```bash
cd frontend
npm install
npm run dev
```

The local frontend environment should use:

```env
VITE_API_URL=http://localhost:4000/api
```

For the deployed frontend, set `VITE_API_URL` in the Vercel project environment variables to the deployed API base URL ending in `/api`. Do not use `localhost` in Vercel production settings.

Build both applications before deployment:

```bash
cd backend
npm run build

cd ../frontend
npm run build
```

# GLAJ News — Firebase to TypeScript migration

This is a replacement application split into a **Vercel frontend**, **Vercel-hosted Express API**, **Neon PostgreSQL database**, and **Cloudinary media storage**. It is based on the uploaded `glajnews-master.zip` source and retains its public navigation/category structure, editorial news layout, featured/trending story, latest-news list, article page, video category, contact form and admin content workflow. Original image assets from `public/image/` and `newpac.jpg` are retained.

## What was found in the source

- Original frontend: Create React App + React 18, JavaScript/JSX, React Router and Bootstrap.
- Firebase project config in `src/firebase.js`; Firestore collections used by the app: `posts`, `user`, and `contact`.
- Firebase Authentication was imported, but the existing login flow actually looked up a user record and stored its document ID in localStorage. It did not verify the submitted password. **Do not carry this authentication behavior into production.**
- Firestore post fields used by the UI include `title`, `content`, `imageUrl`, `PublishBy`, `category`, `Blogtype`, `fileType`, `blogid`, `is_eye_witness`, `is_active`, `is_Approved`, and `createdAt`.
- Firebase Storage was used for post media. The replacement uses Cloudinary for durable media storage (Render's local filesystem is ephemeral).
- The source includes admin screens for create/view/delete posts, view users and support/contact messages.

## Project layout

```text
frontend/   Vite + React + TypeScript; deploy this directory to one Vercel project
backend/    Express + TypeScript API; deploy this directory to a second Vercel project
backend/sql/schema.sql   Neon PostgreSQL schema
```

## 1. Neon database

1. Create a Neon project and copy its pooled or direct connection string.
2. Set `DATABASE_URL` in the backend environment. Keep `?sslmode=require` on the connection string.
3. From `backend/`, run `npm install`, then `npm run db:migrate`.
4. Create the first administrator: `npm run admin:create -- "GLAJ Admin" admin@example.com "Use-A-Long-Random-Password!"`.

The admin creation command is run locally against the configured Neon database. Do not expose database credentials in the frontend.

## 2. Deploy the Express backend to Vercel

Use the **same GitHub repository** as the frontend, but create a separate Vercel project for the backend.

1. In Vercel, choose **Add New → Project** and import `James-Monkumon/glaj-news`.
2. Set the project name to `glajnews-api` (or another name you choose).
3. Set **Root Directory** to `backend`.
4. Keep the detected Node.js / Express framework settings. The Express app is exported from `src/server.ts`; Vercel runs it as a Function.
5. Add these environment variables to Production and Preview as needed:
   - `NODE_ENV=production`
   - `DATABASE_URL` — use the Neon **pooled** connection string, with SSL enabled.
   - `JWT_SECRET` — use the same strong secret as your existing backend so existing tokens remain valid until they expire.
   - `FRONTEND_URL` — comma-separated exact origins, e.g. `https://YOUR-FRONTEND-DOMAIN.vercel.app,https://glajnews.com`.
   - `SITE_URL` — your public website origin, e.g. `https://glajnews.com`.
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_FOLDER=glajnews`
6. Deploy. The API health endpoint is `https://YOUR-API-PROJECT.vercel.app/api/health`.

Do not run the database migration or create a new admin account as part of this hosting move. The existing Neon database and its records are retained.

### Vercel backend notes

- Vercel detects the default-exported Express app in `backend/src/server.ts`.
- Local development still runs a normal HTTP listener from `backend/src/dev.ts`.
- The API reuses a small PostgreSQL pool across warm function invocations. A Neon pooled connection string is recommended.
- Admin media uploads are signed by the API and sent directly from the browser to Cloudinary. This avoids routing large media files through a Vercel Function request body.
- The `/api/health` endpoint checks database connectivity as well as API availability.

## 3. Connect the Vercel frontend

The existing frontend Vercel project remains in place.

1. Open the existing frontend project in Vercel.
2. Go to **Settings → Environment Variables**.
3. Set `VITE_API_URL` to `https://YOUR-API-PROJECT.vercel.app/api` (replace with the actual backend deployment domain).
4. Save and redeploy the frontend.
5. In `frontend/vercel.json`, update the social-preview rewrite destination from the old Render URL to `https://YOUR-API-PROJECT.vercel.app/social/posts/:id`, then commit and push that change. This keeps social sharing previews working for crawlers.

For local development, `frontend/.env.example` continues to use `http://localhost:4000/api`. Create a local `frontend/.env` from that example. For a production build, set the Vercel environment variable instead.

### Safe cutover

Keep the Render service running until all checks pass on the new Vercel API. Test:

- `GET /api/health` returns `status: "ok"` and `database: "connected"`.
- `GET /api/posts` returns the expected published stories.
- Admin login and `/api/auth/me`.
- Create, edit and soft-delete a test article.
- Upload an image and a video to Cloudinary.
- Contact form submission and admin message listing.
- Article links and social preview metadata.

Only after those checks pass should you update all production frontend references to the new API and consider retiring Render. Do not delete Neon or Cloudinary resources.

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

Frontend defaults to `http://localhost:4000/api` for the API and Vite runs on `http://localhost:5173`. The backend runs locally on `http://localhost:4000`.

## Scope / follow-up work

This is a clean TypeScript replacement foundation, not a byte-for-byte transpilation of every legacy screen. The key public and editorial workflows are recreated; the legacy view-user/support admin screens, rich-text editor, full-text search, video player behavior, and automated Firestore export/import still need to be ported or verified against production data. The admin UI supports media file uploads through the Cloudinary-backed `/api/uploads` endpoint, or an existing media URL. Review all HTML article content before rendering it from untrusted sources; add sanitization (e.g. DOMPurify) before enabling arbitrary public submissions.
