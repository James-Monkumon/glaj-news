
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowRight } from 'lucide-react';
import { request, type Post } from '../api';
import { Shell } from '../components/layout/SiteLayout';
import { PostCard } from '../components/news/PostCard';
import { categories, normalizeCategory, normalizeStoryType } from '../utils/categories';

const CACHE_KEY = 'glaj-news-home-posts';

// Read previously saved articles before rendering the homepage.
function readCachedPosts(): Post[] {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return [];

    const parsed = JSON.parse(cached);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/* HOME PAGE */

export function Home() {
  const [posts, setPosts] = useState<Post[]>(() => readCachedPosts());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(() => posts.length === 0);

  useEffect(() => {
    let active = true;

    // Fetch fresh stories without removing the existing cached stories.
    request<{ posts: Post[] }>('/posts')
      .then((result) => {
        if (!active) return;

        const freshPosts = result.posts || [];

        setPosts(freshPosts);
        setError('');

        // Save fresh articles for the next visit.
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(freshPosts));
        } catch {
          // The homepage still works if browser storage is unavailable.
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Always sort stories by publication date, newest first.
  const sortedPosts = [...posts].sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();

    const timeA = Number.isNaN(dateA) ? 0 : dateA;
    const timeB = Number.isNaN(dateB) ? 0 : dateB;

    return timeB - timeA;
  });

  const trending = sortedPosts.filter(
    (post) => normalizeStoryType(post.Blogtype) === 'Trending'
  );

  const latest = sortedPosts.filter(
    (post) => normalizeStoryType(post.Blogtype) === 'Normal'
  );

  return (
    <Shell>
      <main className="container">
        <div className="ad-space">Advertisement</div>

        {trending.length > 0 && (
          <section className="category-section">
            <div className="section-heading">
              <h2>Trending News</h2>
              <span>TOP STORIES</span>
            </div>

            <div className="home-grid">
              <div className="latest-panel">
                {trending.slice(1, 5).map((post) => (
                  <Link
                    className="latest-row"
                    key={post.id}
                    to={`/posts/${post.id}`}
                  >
                    <div>
                      <h3>{post.title}</h3>
                      <small>
                        <Clock size={12} />{' '}
                        {new Date(post.createdAt).toLocaleString()}
                      </small>
                    </div>

                    <ArrowRight size={17} />
                  </Link>
                ))}

                {trending.length === 1 && (
                  <p className="notice">
                    More trending stories will appear here.
                  </p>
                )}
              </div>

              <PostCard post={trending[0]} featured />
            </div>
          </section>
        )}

        <section className="category-section">
          <div className="section-heading">
            <h2>Latest News</h2>
            <span>JUST IN</span>
          </div>

          <div className="latest-panel">
            {latest.slice(0, 10).map((post) => (
              <Link
                className="latest-row"
                key={post.id}
                to={`/posts/${post.id}`}
              >
                <div>
                  <h3>{post.title}</h3>
                  <small>
                    <Clock size={12} />{' '}
                    {new Date(post.createdAt).toLocaleString()}
                  </small>
                </div>

                <ArrowRight size={17} />
              </Link>
            ))}

            {!latest.length && (
              <p className="notice">No latest stories available.</p>
            )}
          </div>
        </section>

        {categories.map((category) => {
          const items = sortedPosts
            .filter(
              (post) => normalizeCategory(post.category) === category
            )
            .slice(0, 4);

          if (!items.length) return null;

          return (
            <section className="category-section" key={category}>
              <div className="section-heading">
                <h2>{category}</h2>
                <Link to={`/category/${category}`}>
                  View all <ArrowRight size={15} />
                </Link>
              </div>

              <div className="cards-grid">
                {items.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          );
        })}

        {error && (
          <p className="notice">
            {posts.length
              ? 'Could not refresh the news. Showing previously saved stories.'
              : `API connection: ${error}`}
          </p>
        )}

        {loading && !posts.length && (
          <p className="notice" role="status">
            Loading news for your first visit…
          </p>
        )}

        {!loading && !posts.length && !error && (
          <p className="notice">No published stories yet.</p>
        )}
      </main>
    </Shell>
  );
}
