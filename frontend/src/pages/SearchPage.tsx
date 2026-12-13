import { useEffect, useState } from 'react';
import { Shell } from '../components/layout/SiteLayout';
import { PostCard } from '../components/news/PostCard';
import { request, type Post } from '../api';

/* SEARCH PAGE */

export function SearchPage() {
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    request<{ posts: Post[] }>('/posts')
      .then((result) => setPosts(result.posts))
      .catch(() => {});
  }, []);

  return (
    <Shell>
      <main className="container page">
        <h1>Search news</h1>

        <input
          className="search-input"
          placeholder="Search headlines..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <div className="cards-grid">
          {posts
            .filter((post) =>
              post.title.toLowerCase().includes(query.toLowerCase())
            )
            .map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
        </div>
      </main>
    </Shell>
  );
}
