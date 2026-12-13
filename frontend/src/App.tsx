
import { useEffect, useState } from 'react';
import {
  Link,
  Routes,
  Route,
  useNavigate,
  useParams,
  useLocation,
} from 'react-router-dom';
import {
  Menu,
  X,
  Search,
  PlayCircle,
  Clock,
  ArrowRight,
  Plus,
  Trash2,
  LogOut,
  Pencil,
  Save,
  XCircle,
  Share2,
  Copy,
} from 'lucide-react';
import { request, uploadMedia, Post } from './api';

const categories = [
  'politics',
  'sport',
  'business',
  'entertainment',
  'extra',
];

function normalizeCategory(category: string) {
  const value = category.toLowerCase().trim();
  return categories.includes(value) ? value : 'extra';
}

function normalizeStoryType(type?: string) {
  return type?.trim().toLowerCase() === 'trending'
    ? 'Trending'
    : 'Normal';
}

function Header() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="top">
        <span>News in one place</span>
        <span>
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      </div>

      <header className="header">
        <Link to="/" className="brand">
          <img src="/image/logo.png" alt="GLAJ News" />
          <span>GLAJ <b>NEWS</b></span>
        </Link>

        <button
          className="mobile-toggle"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>

        <nav className={open ? 'nav open' : 'nav'}>
          <Link to="/" onClick={() => setOpen(false)}>Home</Link>

          {categories.map((category) => (
            <Link
              key={category}
              to={`/category/${category}`}
              onClick={() => setOpen(false)}
            >
              {category}
            </Link>
          ))}

          <Link to="/videos" onClick={() => setOpen(false)}>
            Videos
          </Link>
        </nav>

        <Link className="search-link" to="/search">
          <Search size={19} />
        </Link>
      </header>
    </>
  );
}

function Footer() {
  return (
    <footer>
      <div className="footer-inner">
        <div className="footer-brand">
          <img src="/image/logo.png" alt="GLAJ News" />
          <h2>GLAJ NEWS</h2>
          <p>
            News in one place. Stories that matter, from Nigeria
            and around the world.
          </p>
        </div>

        <div>
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/videos">Videos</Link>
          <Link to="/contact">Contact us</Link>
          <Link to="/auth/login">Admin login</Link>
        </div>

        <div>
          <h4>Categories</h4>
          {categories.map((category) => (
            <Link key={category} to={`/category/${category}`}>
              {category}
            </Link>
          ))}
        </div>
      </div>

      <div className="copyright">
        © {new Date().getFullYear()} GLAJ News. All rights reserved.
      </div>
    </footer>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}

function PostCard({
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

/* SOCIAL MEDIA SHARING */

function ShareStory({
  title,
  imageUrl,
}: {
  title: string;
  imageUrl?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState('');

  const url = window.location.href;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  async function shareStory() {
    setSharing(true);
    setMessage('');

    try {
      if (imageUrl && navigator.share) {
        try {
          const response = await fetch(imageUrl);

          if (!response.ok) {
            throw new Error('Could not retrieve the article image');
          }

          const blob = await response.blob();

          const extension =
            blob.type.includes('png') ? 'png' :
            blob.type.includes('webp') ? 'webp' :
            blob.type.includes('gif') ? 'gif' : 'jpg';

          const file = new File(
            [blob],
            `glaj-news.${extension}`,
            { type: blob.type || 'image/jpeg' }
          );

          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title,
              text: title,
              url,
              files: [file],
            });

            return;
          }
        } catch (error) {
          if (
            error instanceof DOMException &&
            error.name === 'AbortError'
          ) {
            return;
          }
        }
      }

      if (navigator.share) {
        await navigator.share({
          title,
          text: title,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setMessage('Article link copied. You can now share it.');
      }
    } catch (error) {
      if (
        error instanceof DOMException &&
        error.name === 'AbortError'
      ) {
        return;
      }

      setMessage('Sharing was unavailable. Please use one of the social buttons.');
    } finally {
      setSharing(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setMessage('Article link copied successfully.');

      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setMessage('Unable to copy the link. Please copy the page URL manually.');
    }
  }

  return (
    <div className="social-share">
      <h3>Share this story</h3>

      <p>Share this news with your friends and followers.</p>

      <div className="share-buttons">
        <button
          type="button"
          className="share-native"
          onClick={shareStory}
          disabled={sharing}
        >
          <Share2 size={17} />
          {sharing ? 'Preparing...' : 'Share story & picture'}
        </button>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-facebook"
        >
          Facebook
        </a>

        <a
          href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-whatsapp"
        >
          WhatsApp
        </a>

        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-x"
        >
          X
        </a>

        <a
          href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
          target="_blank"
          rel="noopener noreferrer"
          className="share-telegram"
        >
          Telegram
        </a>

        <button
          type="button"
          className="share-copy"
          onClick={copyLink}
        >
          <Copy size={16} />
          {copied ? 'Copied!' : 'Copy link'}
        </button>
      </div>

      {message && (
        <p className="share-message" role="status">
          {message}
        </p>
      )}

      <small>
        Picture attachment depends on browser and social app support.
      </small>
    </div>
  );
}

/* HOME PAGE */

function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    request<{ posts: Post[] }>('/posts')
      .then((result) => { if (active) setPosts(result.posts); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // Always sort stories by publication date, newest first.
  // This ensures the newest Trending story becomes the featured story.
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

              {/* The newest Trending story always owns the featured picture. */}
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
            API connection: {error}. Check your backend.
          </p>
        )}

        {loading && !posts.length && (
          <p className="notice" role="status">Loading the latest news…</p>
        )}

        {!loading && !posts.length && !error && (
          <p className="notice">No published stories yet.</p>
        )}
      </main>
    </Shell>
  );
}

/* CATEGORY AND VIDEO LISTING */

function Listing() {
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

/* ARTICLE PAGE */

function Article() {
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

/* ADMIN LOGIN */

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const nav = useNavigate();

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    try {
      const result = await request<{ token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem('glaj_token', result.token);
      nav('/auth/dashboard/admin');
    } catch (error) {
      setError((error as Error).message);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <Link to="/" className="auth-logo">
          <img src="/image/logo.png" alt="GLAJ News" />
        </Link>

        <h1>Admin Login</h1>
        <p>Sign in to manage GLAJ News</p>

        <label>
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <button className="primary">Sign in</button>
        <Link to="/" className="back-home">Back to website</Link>
      </form>
    </main>
  );
}

/* ADMIN DASHBOARD */

function Admin() {
  const [posts, setPosts] = useState<Post[]>([]);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [category, setCategory] = useState('politics');
  const [fileType, setFileType] = useState<'image' | 'video'>('image');
  const [publishBy, setPublishBy] = useState('GLAJ News');
  const [blogType, setBlogType] = useState<'Normal' | 'Trending'>('Normal');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const nav = useNavigate();

  async function load() {
    try {
      const result = await request<{ posts: Post[] }>('/posts');
      setPosts(result.posts);
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setTitle('');
    setContent('');
    setImageUrl('');
    setMediaFile(null);
    setCategory('politics');
    setFileType('image');
    setPublishBy('GLAJ News');
    setBlogType('Normal');
    setEditingId(null);
  }

  function editPost(post: Post) {
    setEditingId(post.id);
    setTitle(post.title);
    setContent(post.content);
    setImageUrl(post.imageUrl || '');
    setMediaFile(null);
    setCategory(normalizeCategory(post.category));
    setFileType(post.fileType);
    setPublishBy(post.PublishBy || 'GLAJ News');
    setBlogType(normalizeStoryType(post.Blogtype));

    setMsg('Editing: ' + post.title);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveStory(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMsg('');

    try {
      let finalImageUrl = imageUrl;

      if (mediaFile) {
        const uploaded = await uploadMedia(mediaFile);
        finalImageUrl = uploaded.url;
      }

      if (!finalImageUrl) {
        throw new Error('Choose a media file or provide a media URL');
      }

      const body = {
        title,
        content,
        imageUrl: finalImageUrl,
        fileType,
        category,
        publishBy,
        blogType,
      };

      if (editingId) {
        await request(`/posts/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });

        setMsg('Story updated successfully.');
      } else {
        await request('/posts', {
          method: 'POST',
          body: JSON.stringify(body),
        });

        setMsg('Story published successfully.');
      }

      resetForm();
      await load();
    } catch (error) {
      setMsg((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function del(id: string) {
    if (!confirm('Delete this story?')) return;

    try {
      await request(`/posts/${id}`, { method: 'DELETE' });

      setMsg('Story deleted successfully.');
      await load();
    } catch (error) {
      setMsg((error as Error).message);
    }
  }

  function logout() {
    localStorage.removeItem('glaj_token');
    nav('/auth/login');
  }

  return (
    <main className="admin">
      <aside>
        <Link to="/" className="admin-brand">
          <img src="/image/logo.png" alt="GLAJ News" />
          GLAJ NEWS
        </Link>

        <p>CONTENT MANAGEMENT</p>

        <Link to="/auth/dashboard/admin">Overview</Link>
        <Link to="/">View website</Link>

        <button onClick={logout}>
          <LogOut size={16} /> Sign out
        </button>
      </aside>

      <section className="admin-main">
        <div className="admin-top">
          <div>
            <small>ADMINISTRATION</small>
            <h1>Dashboard</h1>
          </div>

          <span>Editorial workspace</span>
        </div>

        <div className="admin-stats">
          <div>
            <span>Published stories</span>
            <b>{posts.length}</b>
          </div>

          <div>
            <span>Categories</span>
            <b>
              {new Set(
                posts.map((post) => normalizeCategory(post.category))
              ).size}
            </b>
          </div>
        </div>

        <div className="admin-columns">
          <form className="editor" onSubmit={saveStory}>
            <h2>
              {editingId ? <Pencil size={20} /> : <Plus size={20} />}
              {editingId ? 'Edit story' : 'Create a story'}
            </h2>

            <label>
              Headline
              <input
                required
                maxLength={180}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>

            <label>
              Article content
              <textarea
                required
                rows={7}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Write the story (HTML is supported)"
              />
            </label>

            <label>
              Upload image / video
              <input
                type="file"
                accept={
                  fileType === 'video'
                    ? 'video/mp4,video/webm,video/quicktime'
                    : 'image/png,image/jpeg,image/webp,image/gif'
                }
                onChange={(event) =>
                  setMediaFile(event.target.files?.[0] || null)
                }
              />
            </label>

            <label>
              {editingId
                ? 'Existing media URL (change only if needed)'
                : 'Or use an existing media URL'}

              <input
                required={!mediaFile}
                type="url"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="https://..."
              />
            </label>

            <div className="form-row">
              <label>
                Category
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label>
                Media type
                <select
                  value={fileType}
                  onChange={(event) =>
                    setFileType(event.target.value as 'image' | 'video')
                  }
                >
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                </select>
              </label>
            </div>

            <div className="form-row">
              <label>
                Story type
                <select
                  value={blogType}
                  onChange={(event) =>
                    setBlogType(event.target.value as 'Normal' | 'Trending')
                  }
                >
                  <option value="Normal">Normal</option>
                  <option value="Trending">Trending</option>
                </select>
              </label>

              <label>
                Published by
                <input
                  value={publishBy}
                  onChange={(event) => setPublishBy(event.target.value)}
                  required
                />
              </label>
            </div>

            {msg && <p className="notice">{msg}</p>}

            <div className="form-row">
              <button className="primary" disabled={saving}>
                {saving ? 'Saving...' : editingId ? (
                  <><Save size={16} /> Save changes</>
                ) : (
                  'Publish story'
                )}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-edit"
                  onClick={() => {
                    resetForm();
                    setMsg('');
                  }}
                >
                  <XCircle size={16} /> Cancel edit
                </button>
              )}
            </div>
          </form>

          <div className="editor">
            <h2>Recent stories</h2>

            {posts.slice(0, 30).map((post) => (
              <div className="manage-row" key={post.id}>
                <div>
                  <b>{post.title}</b>
                  <small>
                    {normalizeCategory(post.category)} ·{' '}
                    {normalizeStoryType(post.Blogtype)} ·{' '}
                    {new Date(post.createdAt).toLocaleDateString()}
                  </small>
                </div>

                <div className="manage-actions">
                  <button
                    className="edit-button"
                    onClick={() => editPost(post)}
                    aria-label="Edit story"
                    title="Edit story"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    onClick={() => del(post.id)}
                    aria-label="Delete story"
                    title="Delete story"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

/* CONTACT PAGE */

function Contact() {
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      await request('/contact', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(data)),
      });

      setMessage('Thank you. Your message has been received.');
      form.reset();
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <Shell>
      <main className="container page contact">
        <h1>Contact GLAJ News</h1>

        <form className="editor" onSubmit={submit}>
          <label>Name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Subject<input name="subject" /></label>
          <label>
            Message
            <textarea name="message" required rows={6} />
          </label>

          <button className="primary">Send message</button>

          {message && <p>{message}</p>}
        </form>
      </main>
    </Shell>
  );
}

/* SEARCH PAGE */

function SearchPage() {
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

/* APPLICATION ROUTES */

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/category/:category" element={<Listing />} />
      <Route path="/videos" element={<Listing />} />
      <Route path="/posts/:id" element={<Article />} />
      <Route path="/auth/login" element={<Login />} />
      <Route path="/auth/dashboard/*" element={<Admin />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/news/:items" element={<SearchPage />} />
      <Route path="*" element={<Listing />} />
    </Routes>
  );
}
