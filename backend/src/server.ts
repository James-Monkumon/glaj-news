
import 'dotenv/config';

import express, {
  Request,
  Response,
  NextFunction,
  RequestHandler,
} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { pool } from './db.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const secret: string = process.env.JWT_SECRET || '';

if (!secret) {
  throw new Error('JWT_SECRET must be set');
}

// --------------------------------------------------
// APP CONFIGURATION
// --------------------------------------------------

app.use(helmet());

app.use(
  cors({
    origin: (process.env.FRONTEND_URL || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  })
);

// --------------------------------------------------
// AUTHENTICATION AND ROLE PERMISSIONS
// --------------------------------------------------

type UserRole = 'super_admin' | 'admin' | 'editor';

type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
};

type AuthRequest = Request & {
  user?: AuthUser;
};

const roleHierarchy: Record<UserRole, number> = {
  editor: 1,
  admin: 2,
  super_admin: 3,
};

function auth(requiredRole?: UserRole): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    try {
      const decoded = jwt.verify(token, secret);

      if (typeof decoded !== 'object' || decoded === null) {
        return res.status(401).json({
          message: 'Invalid authentication token',
        });
      }

      const { id, email, role } = decoded as {
        id?: string;
        email?: string;
        role?: string;
      };

      if (
        !id ||
        !email ||
        !role ||
        !['super_admin', 'admin', 'editor'].includes(role)
      ) {
        return res.status(401).json({
          message: 'Invalid authentication token',
        });
      }

      const userRole = role as UserRole;

      (req as AuthRequest).user = {
        id,
        email,
        role: userRole,
      };

      if (
        requiredRole &&
        roleHierarchy[userRole] < roleHierarchy[requiredRole]
      ) {
        return res.status(403).json({
          message: 'Insufficient permissions',
        });
      }

      return next();
    } catch {
      return res.status(401).json({
        message: 'Invalid or expired token',
      });
    }
  };
}

// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

const allowedCategories = [
  'politics',
  'sport',
  'business',
  'entertainment',
  'extra',
] as const;

const postInput = z.object({
  title: z.string().trim().min(3).max(180),
  content: z.string().min(1),
  imageUrl: z.string().url(),
  fileType: z.enum(['image', 'video']),
  category: z.enum(allowedCategories),
  blogType: z.enum(['Normal', 'Trending']).default('Normal'),
  publishBy: z.string().trim().min(2).max(120),
});

const publicPost = `
  id,
  title,
  content,
  image_url AS "imageUrl",
  file_type AS "fileType",
  category,
  blog_type AS "Blogtype",
  publish_by AS "PublishBy",
  blog_id AS "blogid",
  is_eye_witness AS "is_eye_witness",
  is_active,
  is_approved AS "is_Approved",
  views,
  created_at AS "createdAt"
`;


// --------------------------------------------------
// SOCIAL SHARING HELPERS
// --------------------------------------------------

const siteUrl = (process.env.SITE_URL || 'https://glajnews.com').replace(/\/$/, '');

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makePlainText(value: unknown): string {
  return String(value ?? '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }

  try {
    const parsed = new URL(value);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

function getSocialImageUrl(
  imageUrl: unknown,
  fileType: unknown
): string | null {
  const safeUrl = safeHttpUrl(imageUrl);

  if (!safeUrl) {
    return null;
  }

  if (String(fileType ?? '').toLowerCase() !== 'video') {
    return safeUrl;
  }

  // Cloudinary can generate a JPG thumbnail from an uploaded video.
  // For videos stored outside Cloudinary, omit og:image rather than
  // incorrectly telling social platforms that an MP4 file is an image.
  try {
    const parsed = new URL(safeUrl);

    if (
      parsed.hostname === 'res.cloudinary.com' &&
      parsed.pathname.includes('/video/upload/')
    ) {
      parsed.pathname = parsed.pathname
        .replace('/video/upload/', '/video/upload/so_0/')
        .replace(/\.(mp4|webm|mov|m4v)$/i, '.jpg');

      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

// --------------------------------------------------
// CLOUDINARY CONFIGURATION
// --------------------------------------------------

const cloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const allowed =
      /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/;

    if (!allowed.test(file.mimetype)) {
      return callback(
        new Error(
          'Only JPEG, PNG, WebP, GIF, MP4, WebM and MOV files are allowed'
        )
      );
    }

    return callback(null, true);
  },
});

// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get('/api/health', (_req, res) => {
  return res.json({
    status: 'ok',
    service: 'glajnews-api',
  });
});


// --------------------------------------------------
// SOCIAL SHARING: ARTICLE HTML WITH OPEN GRAPH METADATA
// --------------------------------------------------
// Vercel will route social-media crawlers from /posts/:id to this endpoint.
// Normal visitors continue to receive the regular React application.
// This endpoint deliberately does not increment the article view count.

app.get('/social/posts/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        title,
        content,
        image_url AS "imageUrl",
        file_type AS "fileType",
        category,
        created_at AS "createdAt"
       FROM posts
       WHERE id::text = $1
       AND is_active = TRUE
       AND is_approved = TRUE`,
      [req.params.id]
    );

    const post = result.rows[0];

    if (!post) {
      return res.status(404).type('text/plain').send('Article not found');
    }

    const title = String(post.title || 'GLAJ News');
    const plainContent = makePlainText(post.content);
    const description = plainContent
      ? plainContent.slice(0, 240)
      : `${title} — Read the latest news on GLAJ News.`;
    const canonicalUrl = `${siteUrl}/posts/${encodeURIComponent(String(post.id))}`;
    const socialImageUrl = getSocialImageUrl(post.imageUrl, post.fileType);
    const category = String(post.category || 'News');
    const publishedAt = post.createdAt
      ? new Date(post.createdAt).toISOString()
      : null;

    const safeTitle = escapeHtml(title);
    const safeDescription = escapeHtml(description);
    const safeCanonicalUrl = escapeHtml(canonicalUrl);
    const safeCategory = escapeHtml(category);
    const safeImageUrl = socialImageUrl ? escapeHtml(socialImageUrl) : null;

    const imageMetadata = safeImageUrl
      ? `
    <meta property="og:image" content="${safeImageUrl}" />
    <meta property="og:image:secure_url" content="${safeImageUrl}" />
    <meta property="og:image:alt" content="${safeTitle}" />
    <meta name="twitter:image" content="${safeImageUrl}" />`
      : '';

    const articleMetadata = publishedAt
      ? `<meta property="article:published_time" content="${escapeHtml(publishedAt)}" />`
      : '';

    const html = `<!doctype html>
<html lang="en-NG">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle} | GLAJ News</title>
  <meta name="description" content="${safeDescription}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${safeCanonicalUrl}" />

  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="GLAJ News" />
  <meta property="og:locale" content="en_NG" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDescription}" />
  <meta property="og:url" content="${safeCanonicalUrl}" />
  <meta property="article:section" content="${safeCategory}" />
  ${articleMetadata}
  ${imageMetadata}

  <meta name="twitter:card" content="${safeImageUrl ? 'summary_large_image' : 'summary'}" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDescription}" />
</head>
<body>
  <main>
    <article>
      <h1>${safeTitle}</h1>
      <p>${safeDescription}</p>
      ${safeImageUrl ? `<img src="${safeImageUrl}" alt="${safeTitle}" />` : ''}
      <p><a href="${safeCanonicalUrl}">Read the full story on GLAJ News</a></p>
    </article>
  </main>
</body>
</html>`;

    res.setHeader(
      'Cache-Control',
      'public, max-age=0, s-maxage=300, stale-while-revalidate=600'
    );
    res.setHeader('X-Robots-Tag', 'index, follow');

    // Helmet's default Content-Security-Policy only permits same-origin images.
    // This page intentionally embeds the article's Cloudinary image, so use a
    // narrowly scoped policy for this HTML response only. The rest of the API
    // continues using Helmet's normal security headers.
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src https://res.cloudinary.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    );

    return res.status(200).type('html').send(html);
  } catch (error) {
    console.error('Social metadata error:', error);

    return res.status(500).type('text/plain').send(
      'Could not load this article preview'
    );
  }
});

// --------------------------------------------------
// AUTH: LOGIN
// --------------------------------------------------

app.post('/api/auth/login', async (req, res) => {
  try {
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(1),
      })
      .parse(req.body);

    const email = body.email.trim().toLowerCase();

    const result = await pool.query(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = $1`,
      [email]
    );

    const user = result.rows[0];

    if (
      !user ||
      !(await bcrypt.compare(body.password, user.password_hash))
    ) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    if (!['super_admin', 'admin', 'editor'].includes(user.role)) {
      return res.status(403).json({
        message: 'This account has an invalid role',
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      secret,
      {
        expiresIn: '12h',
      }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Please provide a valid email and password',
      });
    }

    console.error('Login error:', error);

    return res.status(500).json({
      message: 'Login failed. Please try again.',
    });
  }
});

// --------------------------------------------------
// AUTH: CURRENT USER
// --------------------------------------------------

app.get('/api/auth/me', auth(), (req: Request, res: Response) => {
  const user = (req as AuthRequest).user;

  return res.json({ user });
});

// --------------------------------------------------
// MEDIA UPLOAD
// --------------------------------------------------

app.post(
  '/api/uploads',
  auth('editor'),
  (req: Request, res: Response, next: NextFunction) => {
    if (!cloudinaryConfigured) {
      return res.status(503).json({
        message:
          'Media uploads are not configured. Add Cloudinary credentials to the server environment.',
      });
    }

    upload.single('file')(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      return next();
    });
  },
  async (req: Request, res: Response) => {
    try {
      const file = (req as Request & {
        file?: Express.Multer.File;
      }).file;

      if (!file) {
        return res.status(400).json({
          message: 'Choose an image or video file',
        });
      }

      const resourceType = file.mimetype.startsWith('video/')
        ? 'video'
        : 'image';

      const uploaded = await new Promise<any>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: process.env.CLOUDINARY_FOLDER || 'glajnews',
            resource_type: resourceType,
          },
          (error, result) => {
            if (error) {
              return reject(error);
            }

            return resolve(result);
          }
        );

        stream.end(file.buffer);
      });

      return res.status(201).json({
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        resourceType,
      });
    } catch (error) {
      console.error('Upload error:', error);

      return res.status(500).json({
        message: 'Media upload failed',
      });
    }
  }
);

// --------------------------------------------------
// PUBLIC POSTS: GET ALL
// --------------------------------------------------

app.get('/api/posts', async (req, res) => {
  try {
    const { category, type, limit, offset } = req.query;

    const values: any[] = [];

    let where = 'WHERE is_active = TRUE AND is_approved = TRUE';

    if (typeof category === 'string' && category.trim()) {
      const normalizedCategory = category.trim().toLowerCase();

      if (
        !allowedCategories.includes(
          normalizedCategory as (typeof allowedCategories)[number]
        )
      ) {
        return res.status(400).json({
          message: 'Invalid category',
        });
      }

      values.push(normalizedCategory);
      where += ` AND category = $${values.length}`;
    }

    if (type === 'video') {
      where += " AND file_type = 'video'";
    }

    const requestedLimit = Number.parseInt(String(limit ?? '50'), 10);
    const requestedOffset = Number.parseInt(String(offset ?? '0'), 10);

    const safeLimit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(requestedLimit, 1), 100)
      : 50;

    const safeOffset = Number.isFinite(requestedOffset)
      ? Math.max(requestedOffset, 0)
      : 0;

    values.push(safeLimit);
    values.push(safeOffset);

    const result = await pool.query(
      `SELECT ${publicPost}
       FROM posts
       ${where}
       ORDER BY created_at DESC
       LIMIT $${values.length - 1}
       OFFSET $${values.length}`,
      values
    );

    return res.json({
      posts: result.rows,
    });
  } catch (error) {
    console.error('Get posts error:', error);

    return res.status(500).json({
      message: 'Could not load posts',
    });
  }
});

// --------------------------------------------------
// PUBLIC POSTS: GET ONE
// --------------------------------------------------

app.get('/api/posts/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${publicPost}
       FROM posts
       WHERE id::text = $1
       AND is_active = TRUE
       AND is_approved = TRUE`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        message: 'Post not found',
      });
    }

    await pool.query(
      'UPDATE posts SET views = views + 1 WHERE id::text = $1',
      [req.params.id]
    );

    return res.json({
      post: result.rows[0],
    });
  } catch (error) {
    console.error('Get post error:', error);

    return res.status(400).json({
      message: 'Could not retrieve this post',
    });
  }
});

// --------------------------------------------------
// CREATE POST
// Editor, Admin and Super Admin
// --------------------------------------------------

app.post('/api/posts', auth('editor'), async (req, res) => {
  try {
    const post = postInput.parse(req.body);

    const result = await pool.query(
      `INSERT INTO posts (
        title,
        content,
        image_url,
        file_type,
        category,
        blog_type,
        publish_by,
        is_eye_witness
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE)
      RETURNING ${publicPost}`,
      [
        post.title,
        post.content,
        post.imageUrl,
        post.fileType,
        post.category,
        post.blogType,
        post.publishBy,
      ]
    );

    return res.status(201).json({
      post: result.rows[0],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Invalid post information. Check the category and story type.',
        errors: error.flatten(),
      });
    }

    console.error('Create post error:', error);

    return res.status(500).json({
      message: 'Could not create post',
    });
  }
});

// --------------------------------------------------
// UPDATE POST
// Editor, Admin and Super Admin
// --------------------------------------------------

app.patch('/api/posts/:id', auth('editor'), async (req, res) => {
  try {
    const post = postInput.partial().parse(req.body);

    const fields: Record<string, string> = {
      title: 'title',
      content: 'content',
      imageUrl: 'image_url',
      fileType: 'file_type',
      category: 'category',
      blogType: 'blog_type',
      publishBy: 'publish_by',
    };

    const sets: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(post)) {
      const column = fields[key];

      if (!column) continue;

      values.push(value);
      sets.push(`${column} = $${values.length}`);
    }

    if (!sets.length) {
      return res.status(400).json({
        message: 'No valid fields supplied',
      });
    }

    values.push(req.params.id);

    const result = await pool.query(
      `UPDATE posts
       SET ${sets.join(', ')}, updated_at = NOW()
       WHERE id::text = $${values.length}
       RETURNING ${publicPost}`,
      values
    );

    if (!result.rowCount) {
      return res.status(404).json({
        message: 'Post not found',
      });
    }

    return res.json({
      post: result.rows[0],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Invalid post update. Check the category and story type.',
        errors: error.flatten(),
      });
    }

    console.error('Update post error:', error);

    return res.status(500).json({
      message: 'Could not update post',
    });
  }
});

// --------------------------------------------------
// DELETE POST (SOFT DELETE)
// Editor, Admin and Super Admin
// --------------------------------------------------

app.delete('/api/posts/:id', auth('editor'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE posts
       SET is_active = FALSE, updated_at = NOW()
       WHERE id::text = $1`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        message: 'Post not found',
      });
    }

    return res.status(204).end();
  } catch (error) {
    console.error('Delete post error:', error);

    return res.status(500).json({
      message: 'Could not delete post',
    });
  }
});

// --------------------------------------------------
// CONTACT FORM
// --------------------------------------------------

app.post('/api/contact', async (req, res) => {
  try {
    const message = z
      .object({
        name: z.string().min(2).max(120),
        email: z.string().email(),
        subject: z.string().max(180).optional(),
        message: z.string().min(5).max(5000),
      })
      .parse(req.body);

    await pool.query(
      `INSERT INTO contact_messages (
        name,
        email,
        subject,
        message
      )
      VALUES ($1, $2, $3, $4)`,
      [
        message.name,
        message.email,
        message.subject || null,
        message.message,
      ]
    );

    return res.status(201).json({
      message: 'Message received',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Please check the contact form information',
        errors: error.flatten(),
      });
    }

    console.error('Contact form error:', error);

    return res.status(500).json({
      message: 'Could not send your message',
    });
  }
});

// --------------------------------------------------
// ADMIN: GET CONTACT MESSAGES
// Editor, Admin and Super Admin
// --------------------------------------------------

app.get('/api/admin/messages', auth('editor'), async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        name,
        email,
        subject,
        message,
        created_at AS "createdAt"
       FROM contact_messages
       ORDER BY created_at DESC
       LIMIT 200`
    );

    return res.json({
      messages: result.rows,
    });
  } catch (error) {
    console.error('Get messages error:', error);

    return res.status(500).json({
      message: 'Could not load messages',
    });
  }
});

// --------------------------------------------------
// ADMIN: GET USERS
// Admin and Super Admin
// --------------------------------------------------

app.get('/api/admin/users', auth('admin'), async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        name,
        email,
        role,
        created_at AS "createdAt"
       FROM users
       ORDER BY created_at DESC`
    );

    return res.json({
      users: result.rows,
    });
  } catch (error) {
    console.error('Get users error:', error);

    return res.status(500).json({
      message: 'Could not load users',
    });
  }
});

// --------------------------------------------------
// GLOBAL ERROR HANDLER
// --------------------------------------------------

app.use(
  (
    error: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    console.error('Server error:', error);

    if (res.headersSent) {
      return;
    }

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
);

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

app.listen(port, () => {
  console.log(`GLAJ News API listening on port ${port}`);
});
