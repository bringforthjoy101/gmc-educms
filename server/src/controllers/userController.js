'use strict';
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { paginate, getPaginationMeta } = require('../utils/helpers');

// GET /api/users  (admin)
const getUsers = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { role, search } = req.query;

    const conditions = [];
    const params     = [];
    let   pidx       = 1;

    if (role)   { conditions.push(`role=$${pidx++}`); params.push(role); }
    if (search) { conditions.push(`(username ILIKE $${pidx} OR email ILIKE $${pidx} OR first_name ILIKE $${pidx})`); params.push(`%${search}%`); pidx++; }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const count  = await query(`SELECT COUNT(*) FROM users ${where}`, params);
    params.push(limit, offset);
    const result = await query(
      `SELECT user_id,username,email,first_name,last_name,role,is_active,
              email_verified,created_at,last_login,avatar
       FROM users ${where}
       ORDER BY created_at DESC
       LIMIT $${pidx} OFFSET $${pidx+1}`, params
    );

    const total = parseInt(count.rows[0].count);
    res.json({ success: true, ...getPaginationMeta(total, page, limit), data: result.rows });
  } catch (err) { next(err); }
};

// GET /api/users/:id
const getUser = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.user_id,u.username,u.email,u.first_name,u.last_name,
              u.role,u.bio,u.avatar,u.created_at,u.last_login,
              COUNT(DISTINCT p.post_id) as total_posts,
              COUNT(DISTINCT CASE WHEN p.status='published' THEN p.post_id END) as published_posts
       FROM users u LEFT JOIN posts p ON u.user_id=p.author_id
       WHERE u.user_id=$1 GROUP BY u.user_id`, [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

// PUT /api/users/:id  (admin — can change role, active status)
const updateUser = async (req, res, next) => {
  try {
    const { first_name, last_name, role, is_active } = req.body;
    const result = await query(
      `UPDATE users SET
         first_name=COALESCE($1,first_name), last_name=COALESCE($2,last_name),
         role=COALESCE($3,role), is_active=COALESCE($4,is_active), updated_at=NOW()
       WHERE user_id=$5 RETURNING user_id,username,email,first_name,last_name,role,is_active`,
      [first_name, last_name, role, is_active, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

// DELETE /api/users/:id  (admin)
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id == req.user.user_id)
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    const result = await query('DELETE FROM users WHERE user_id=$1 RETURNING username', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deleted' });
  } catch (err) { next(err); }
};

// GET /api/analytics  (editor+)
const getAnalytics = async (req, res, next) => {
  try {
    const [totals, topPosts, recentActivity, postsByStatus, commentsByStatus] = await Promise.all([
      query(`SELECT
               (SELECT COUNT(*) FROM posts WHERE status='published') as published_posts,
               (SELECT COUNT(*) FROM posts WHERE status='draft') as draft_posts,
               (SELECT COUNT(*) FROM users) as total_users,
               (SELECT COUNT(*) FROM comments WHERE status='approved') as approved_comments,
               (SELECT COUNT(*) FROM comments WHERE status='pending') as pending_comments,
               (SELECT COUNT(*) FROM media) as total_media,
               (SELECT COALESCE(SUM(view_count),0) FROM posts) as total_views`),
      query(`SELECT post_id,title,slug,view_count,like_count,published_at
             FROM posts WHERE status='published'
             ORDER BY view_count DESC LIMIT 5`),
      query(`SELECT al.*,u.username FROM activity_log al
             LEFT JOIN users u ON al.user_id=u.user_id
             ORDER BY al.created_at DESC LIMIT 10`),
      query(`SELECT status, COUNT(*) as count FROM posts GROUP BY status`),
      query(`SELECT status, COUNT(*) as count FROM comments GROUP BY status`),
    ]);

    res.json({
      success: true,
      data: {
        totals:           totals.rows[0],
        topPosts:         topPosts.rows,
        recentActivity:   recentActivity.rows,
        postsByStatus:    postsByStatus.rows,
        commentsByStatus: commentsByStatus.rows,
      }
    });
  } catch (err) { next(err); }
};

module.exports = { getUsers, getUser, updateUser, deleteUser, getAnalytics };
