import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Shell } from '../components/layout/SiteLayout';
import { ShareStory } from '../components/news/ShareStory';
import { request, type Post } from '../api';
import { normalizeCategory } from '../utils/categories';

/* ARTICLE PAGE */

export function Article() {
  const { id } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setPost(null); setLoading(true); setError('');
    request<{ post: Post }>(`/posts/${id}`)
      .then((result) => { if (active) setPost(result.post); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  return (
    <Shell>
      <main className="container article">
        {post ? (
          <>
            <span className="category-tag">
              {normalizeCategory(post.category)}
            </span>

            <h1>{post.title}</h1>

            <p className="byline">
              By {post.PublishBy || 'GLAJ News'} ·{' '}
              {new Date(post.createdAt).toLocaleString()}
            </p>

            {post.imageUrl && (
              <img
                className="article-image"
                src={post.imageUrl}
                alt={post.title}
                fetchPriority="high"
                decoding="async"
              />
            )}

            <div
              className="article-content"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />

            <ShareStory
              title={post.title}
              imageUrl={post.imageUrl}
            />
          </>
        ) : loading ? (
          <p className="notice" role="status">Loading this story…</p>
        ) : (
          <p className="notice" role="alert">{error || 'Story not found.'}</p>
        )}
      </main>
    </Shell>
  );
}
