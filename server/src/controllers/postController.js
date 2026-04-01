'use strict';
const { query, transaction } = require('../config/database');
const { generateUniqueSlug, paginate, getPaginationMeta,
        calculateReadingTime, extractExcerpt } = require('../utils/helpers');

// GET /api/posts  (public)
const getPosts = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { search, category, tag, status = 'published', author } = req.query;

    // Only admins/editors can see non-published posts
    const canSeeAll = req.user && ['admin','editor'].includes(req.user.role);
    const effectiveStatus = canSeeAll && status !== 'published' ? status : 'published';

    const conditions = ['p.status = $1'];
    const params     = [effectiveStatus];
    let   pidx       = 2;

    if (search)   { conditions.push(`(p.title ILIKE $${pidx} OR p.content ILIKE $${pidx})`); params.push(`%${search}%`); pidx++; }
    if (category) { conditions.push(`c.slug = $${pidx}`); params.push(category); pidx++; }
    if (author)   { conditions.push(`u.username = $${pidx}`); params.push(author); pidx++; }
    if (tag)      { conditions.push(`EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON pt.tag_id=t.tag_id WHERE pt.post_id=p.post_id AND t.slug=$${pidx})`); params.push(tag); pidx++; }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query(
      `SELECT COUNT(*) FROM posts p
       LEFT JOIN categories c ON p.category_id=c.category_id
       LEFT JOIN users u ON p.author_id=u.user_id
       ${where}`, params);

    params.push(limit, offset);
    const postsResult = await query(
      `SELECT p.*,
              u.username as author_name, u.first_name, u.last_name, u.avatar,
              c.name as category_name, c.slug as category_slug,
              ARRAY_AGG(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) as tags
       FROM posts p
       LEFT JOIN users u ON p.author_id=u.user_id
       LEFT JOIN categories c ON p.category_id=c.category_id
       LEFT JOIN post_tags pt ON p.post_id=pt.post_id
       LEFT JOIN tags t ON pt.tag_id=t.tag_id
       ${where}
       GROUP BY p.post_id, u.username, u.first_name, u.last_name, u.avatar,
                c.name, c.slug
       ORDER BY p.published_at DESC NULLS LAST
       LIMIT $${pidx} OFFSET $${pidx+1}`, params);

    const total = parseInt(countResult.rows[0].count);
    res.json({ success: true, ...getPaginationMeta(total, page, limit), data: postsResult.rows });
  } catch (err) { next(err); }
};

// GET /api/posts/:slug  (public)
const getPost = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT p.*,
              u.username as author_name, u.first_name, u.last_name, u.avatar, u.bio as author_bio,
              c.name as category_name, c.slug as category_slug,
              JSON_AGG(DISTINCT jsonb_build_object('id',t.tag_id,'name',t.name,'slug',t.slug))
                FILTER (WHERE t.tag_id IS NOT NULL) as tags
       FROM posts p
       LEFT JOIN users u ON p.author_id=u.user_id
       LEFT JOIN categories c ON p.category_id=c.category_id
       LEFT JOIN post_tags pt ON p.post_id=pt.post_id
       LEFT JOIN tags t ON pt.tag_id=t.tag_id
       WHERE p.slug=$1
       GROUP BY p.post_id, u.username, u.first_name, u.last_name, u.avatar, u.bio,
                c.name, c.slug`,
      [req.params.slug]
    );
    if (!result.rows.length)
      return res.status(404).json({ success: false, message: 'Post not found' });

    const post = result.rows[0];

    // Only show non-published to authors/editors/admins
    if (post.status !== 'published') {
      if (!req.user) return res.status(404).json({ success: false, message: 'Post not found' });
      const canView = req.user.role === 'admin' || req.user.role === 'editor'
                   || req.user.user_id === post.author_id;
      if (!canView) return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Increment view count
    await query('UPDATE posts SET view_count=view_count+1 WHERE post_id=$1', [post.post_id]);

    res.json({ success: true, data: { ...post, view_count: post.view_count + 1 } });
  } catch (err) { next(err); }
};

// POST /api/posts
const createPost = async (req, res, next) => {
  try {
    let { title, content, excerpt, category_id, status = 'draft',
          featured_image, meta_title, meta_description, meta_keywords,
          is_featured = false, allow_comments = true, tags = [] } = req.body;

    const slug         = await generateUniqueSlug(title, async (s) => {
      const r = await query('SELECT 1 FROM posts WHERE slug=$1', [s]);
      return r.rows.length > 0;
    });
    const reading_time = calculateReadingTime(content);
    if (!excerpt) excerpt = extractExcerpt(content);

    const result = await transaction(async (client) => {
      const post = await client.query(
        `INSERT INTO posts (title,slug,content,excerpt,author_id,category_id,status,
          featured_image,meta_title,meta_description,meta_keywords,is_featured,
          allow_comments,reading_time,published_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
        [title, slug, content, excerpt, req.user.user_id, category_id || null, status,
         featured_image, meta_title, meta_description, meta_keywords,
         is_featured, allow_comments, reading_time,
         status === 'published' ? new Date() : null]
      );
      const postId = post.rows[0].post_id;

      // Insert tags
      for (const tagId of tags) {
        await client.query(
          'INSERT INTO post_tags (post_id,tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [postId, tagId]
        );
      }
      return post.rows[0];
    });

    // Log activity
    await query(
      `INSERT INTO activity_log (user_id,action,entity_type,entity_id,description)
       VALUES ($1,'create','post',$2,$3)`,
      [req.user.user_id, result.post_id, `Created post: ${title}`]
    );

    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
};

// PUT /api/posts/:id
const updatePost = async (req, res, next) => {
  try {
    const postId = parseInt(req.params.id);
    const existing = await query('SELECT * FROM posts WHERE post_id=$1', [postId]);
    if (!existing.rows.length) return res.status(404).json({ success: false, message: 'Post not found' });

    const post = existing.rows[0];
    // Authors can only edit their own posts
    if (req.user.role === 'author' && post.author_id !== req.user.user_id)
      return res.status(403).json({ success: false, message: 'Not authorised to edit this post' });

    const { title, content, excerpt, category_id, status,
            featured_image, meta_title, meta_description, meta_keywords,
            is_featured, allow_comments, tags } = req.body;

    const reading_time = content ? calculateReadingTime(content) : post.reading_time;
    const wasUnpublished = post.status !== 'published' && status === 'published';

    const result = await transaction(async (client) => {
      const updated = await client.query(
        `UPDATE posts SET
           title=$1, content=$2, excerpt=$3, category_id=$4, status=$5,
           featured_image=$6, meta_title=$7, meta_description=$8, meta_keywords=$9,
           is_featured=$10, allow_comments=$11, reading_time=$12,
           published_at=COALESCE($13, published_at), updated_at=NOW()
         WHERE post_id=$14 RETURNING *`,
        [title ?? post.title, content ?? post.content,
         excerpt ?? post.excerpt, category_id ?? post.category_id,
         status ?? post.status, featured_image ?? post.featured_image,
         meta_title ?? post.meta_title, meta_description ?? post.meta_description,
         meta_keywords ?? post.meta_keywords, is_featured ?? post.is_featured,
         allow_comments ?? post.allow_comments, reading_time,
         wasUnpublished ? new Date() : null, postId]
      );
      if (tags !== undefined) {
        await client.query('DELETE FROM post_tags WHERE post_id=$1', [postId]);
        for (const tagId of tags) {
          await client.query(
            'INSERT INTO post_tags (post_id,tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
            [postId, tagId]
          );
        }
      }
      return updated.rows[0];
    });

    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

// DELETE /api/posts/:id
const deletePost = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM posts WHERE post_id=$1 RETURNING title', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Post not found' });
    res.json({ success: true, message: 'Post deleted' });
  } catch (err) { next(err); }
};

module.exports = { getPosts, getPost, createPost, updatePost, deletePost };
