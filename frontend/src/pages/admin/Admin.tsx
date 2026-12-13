import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from "react-router-dom";
import { Plus, Trash2, LogOut, Pencil, Save, XCircle } from 'lucide-react';
import { request, uploadMedia, type Post } from '../../api';
import { categories, normalizeCategory, normalizeStoryType } from '../../utils/categories';

/* ADMIN DASHBOARD */

export function Admin() {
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
