# GLAJ News restructuring notes

## What changed

### Frontend
- Split route-level screens out of the former monolithic `App.tsx`.
- `App.tsx` now contains only the route table.
- Added separate Home, Listing, Article, Search, Contact, Login and Admin page modules.
- Extracted shared site layout, news card and social sharing components.
- Moved the API client to `services/api.ts`; `api.ts` remains a compatibility re-export.
- Moved global CSS into `styles/global.css`.
- Added more readable article paragraph spacing and line-height.

### Backend
- Added `app.ts` for Express middleware, CORS, rate limiting and error handling.
- Kept `server.ts` as the default-export entrypoint and `dev.ts` as the local/Render listener.
- Moved API endpoint registration to `routes/api.routes.ts`.
- Moved PostgreSQL pool configuration to `config/database.ts`; `db.ts` remains a compatibility re-export.
- Moved Cloudinary setup to `config/cloudinary.ts`.
- Existing endpoint paths, response shapes, auth role checks, schema and upload flow are intended to remain unchanged.

## Environment settings

Frontend local development:
`frontend/.env`
```env
VITE_API_URL=http://localhost:4000/api
```

Frontend production:
Set `VITE_API_URL` in the Vercel project's Environment Variables to the actual deployed backend API URL ending in `/api`. Never use `localhost` in production.

Backend:
Copy `backend/.env.example` to `backend/.env` locally and fill in real values. Do not commit `.env` files or share secrets.

If the backend is moved from Render to Vercel, update the social-crawler rewrite destination in `frontend/vercel.json` to the new backend's `/social/posts/:id` URL. The current rewrite still points to the existing Render hostname.

## Verification status

- Frontend TypeScript/TSX syntax transpilation: passed.
- Backend TypeScript syntax transpilation: passed.
- Local relative import path checks: passed.
- Full `npm run build` was not completed in this environment because dependency installation (`npm ci`) timed out. Run the build commands below on the development machine after installing dependencies.

## Test locally before pushing

Terminal 1:
```powershell
cd backend
npm install
npm run build
npm run dev
```

Terminal 2:
```powershell
cd frontend
npm install
npm run build
npm run dev
```

Check these endpoints in a browser:
- `http://localhost:4000/api/health` should report database connected.
- `http://localhost:4000/api/posts` should return a posts JSON response.
- `http://localhost:5173/` should display the homepage and news stories.

If the health endpoint reports a database error, troubleshoot the database connection before changing frontend code.

## Important deployment note

This is a code-organisation refactor, not a completed hosting migration. It does not change your live Vercel/Render settings, Neon database, or Cloudinary account. Verify both production builds and test locally before pushing the changes to GitHub.
