# GLAJ News public article cache update

This update changes the public homepage and category/video listing pages to use a shared, per-page article cache.

## Behaviour

- Cached public article lists render immediately when available.
- Each page fetches the latest public list from the API on first load.
- Homepage and category/video lists refresh every 60 seconds while the page is open.
- Lists refresh again when the browser tab becomes visible or the browser comes back online.
- If the API cannot be reached, a saved list no older than 24 hours is shown with an offline/stale-content notice.
- Successful non-GET API requests invalidate saved public list caches so published, edited, and deleted articles are fetched again.
- The previous homepage cache key (`glaj-news-home-posts`) is migrated to the new versioned cache format.
- Public list requests now ask for up to 100 articles, matching the backend's maximum supported limit.

## Files changed

- `frontend/src/pages/Home.tsx`
- `frontend/src/pages/Listing.tsx`
- `frontend/src/services/api.ts`

## Deploy

1. Replace these files in the corresponding locations in your GitHub repository.
2. Commit and push the changes.
3. Let Vercel deploy the frontend.
4. Test the homepage, several category pages, and `/videos`.
5. Publish or edit a test article and confirm it appears after the next refresh (within 60 seconds), or immediately after navigating/reloading.

The API remains the source of truth. Browser storage is only a temporary display/offline fallback; it does not publish or synchronize content between different visitors' devices.
