import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Shell } from '../components/layout/SiteLayout';
import { PostCard } from '../components/news/PostCard';
import { request, type Post } from '../api';

/* CATEGORY AND VIDEO LISTING */

export function Listing() {
  const { category } = useParams();
  const location = useLocation();
  const videos = location.pathname === '/videos';

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const path = videos
      ? '/posts?type=video'
      : category
        ? `/posts?category=${encodeURIComponent(category)}`
        : '/posts';

    request<{ posts: Post[] }>(path)
      .then((result) => { if (active) setPosts(result.posts); })
      .catch((err) => { if (active) { setPosts([]); setError(err.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, videos]);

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
        {!loading && !posts.length && error && <p className="notice" role="alert">{error}</p>}
        {!loading && !posts.length && !error && (
          <p className="notice">No stories found in this section.</p>
        )}
      </main>
    </Shell>
  );
}
