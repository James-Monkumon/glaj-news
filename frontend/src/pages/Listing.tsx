import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Shell } from '../components/layout/SiteLayout';
import { PostCard } from '../components/news/PostCard';
import { getPosts, readCachedPosts, type Post } from '../api';

const REFRESH_INTERVAL_MS = 60_000;

/* CATEGORY AND VIDEO LISTING */

export function Listing() {
  const { category } = useParams();
  const location = useLocation();
  const videos = location.pathname === '/videos';

  const path = videos
    ? '/posts?type=video&limit=100'
    : category
      ? `/posts?category=${encodeURIComponent(category)}&limit=100`
      : '/posts?limit=100';
  const [posts, setPosts] = useState<Post[]>(() => readCachedPosts(path));
  const [loading, setLoading] = useState(() => readCachedPosts(path).length === 0);
  const [error, setError] = useState('');
  const [showingCached, setShowingCached] = useState(false);

  useEffect(() => {
    let active = true;
    let refreshing = false;

    const refreshPosts = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const result = await getPosts(path);
        if (!active) return;
        setPosts(result.posts);
        setShowingCached(result.fromCache);
        setError(result.error || '');
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load stories.');
      } finally {
        refreshing = false;
        if (active) setLoading(false);
      }
    };

    setPosts(readCachedPosts(path));
    setLoading(readCachedPosts(path).length === 0);
    setError('');
    setShowingCached(false);
    void refreshPosts();

    const interval = window.setInterval(refreshPosts, REFRESH_INTERVAL_MS);
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void refreshPosts();
    };
    const refreshWhenOnline = () => void refreshPosts();
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('online', refreshWhenOnline);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('online', refreshWhenOnline);
    };
  }, [path]);

  return (
    <Shell>
      <main className="container page">
        <div className="section-heading">
          <h1>{videos ? 'Videos' : category || 'All news'}</h1>
        </div>

        <div className="cards-grid">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>

        {loading && !posts.length && <p className="notice" role="status">Loading stories…</p>}
        {(showingCached || error) && posts.length > 0 && (
          <p className="notice" role="status">
            Showing previously saved stories. This section will refresh automatically when the connection is available.
          </p>
        )}
        {!loading && !posts.length && error && <p className="notice" role="alert">{error}</p>}
        {!loading && !posts.length && !error && (
          <p className="notice">No stories found in this section.</p>
        )}
      </main>
    </Shell>
  );
}
