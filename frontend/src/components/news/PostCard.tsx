import { Link } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { normalizeCategory } from '../../utils/categories';
import type { Post } from '../../api';

export function PostCard({
  post,
  featured = false,
}: {
  post: Post;
  featured?: boolean;
}) {
  return (
    <Link
      to={`/posts/${post.id}`}
      className={featured ? 'feature-card' : 'post-card'}
    >
      <div className="thumb">
        {post.imageUrl && (
          <img src={post.imageUrl} alt={post.title} loading={featured ? "eager" : "lazy"} fetchPriority={featured ? "high" : "auto"} decoding="async" />
        )}

        {post.fileType === 'video' && (
          <span className="play">
            <PlayCircle />
          </span>
        )}
      </div>

      <div className="post-copy">
        <span className="category-tag">
          {normalizeCategory(post.category)}
        </span>

        <h3>{post.title}</h3>

        <p>
          {post.PublishBy || 'GLAJ News'} ·{' '}
          {new Date(post.createdAt).toLocaleDateString()}
        </p>
      </div>
    </Link>
  );
}
