'use strict';
const { query } = require('../config/database');
const { paginate, getPaginationMeta } = require('../utils/helpers');

// GET /api/posts/:postId/comments  (public — approved only)
const getComments = async (req, res, next) => {
  try {
    const canSeeAll = req.user && ['admin','editor'].includes(req.user.role);
    const statusFilter = canSeeAll ? '' : "AND c.status='approved'";

    const result = await query(
      `SELECT c.*, u.username, u.avatar, u.first_name, u.last_name
       FROM comments c LEFT JOIN users u ON c.user_id=u.user_id
       WHERE c.post_id=$1 ${statusFilter} AND c.parent_id IS NULL
       ORDER BY c.created_at ASC`,
      [req.params.postId]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

// POST /api/posts/:postId/comments
const createComment = async (req, res, next) => {
  try {
    const { content, parent_id } = req.body;
    const status = req.user ? 'approved' : 'pending';
    const result = await query(
      `INSERT INTO comments (post_id,user_id,parent_id,content,status,ip_address)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.params.postId, req.user?.user_id || null, parent_id || null,
       content, status, req.ip]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

// PUT /api/comments/:id/status  (editor+)
const moderateComment = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['approved','pending','spam','trash'];
    if (!allowed.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status' });

    const result = await query(
      'UPDATE comments SET status=$1,updated_at=NOW() WHERE comment_id=$2 RETURNING *',
      [status, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Comment not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

// GET /api/comments  (editor+ — moderation queue)
const getAllComments = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const status = req.query.status || 'pending';

    const count  = await query('SELECT COUNT(*) FROM comments WHERE status=$1', [status]);
    const result = await query(
      `SELECT c.*, u.username, p.title as post_title, p.slug as post_slug
       FROM comments c
       LEFT JOIN users u ON c.user_id=u.user_id
       LEFT JOIN posts p ON c.post_id=p.post_id
       WHERE c.status=$1 ORDER BY c.created_at DESC
       LIMIT $2 OFFSET $3`,
      [status, limit, offset]
    );

    const total = parseInt(count.rows[0].count);
    res.json({ success: true, ...getPaginationMeta(total, page, limit), data: result.rows });
  } catch (err) { next(err); }
};

// DELETE /api/comments/:id  (editor+)
const deleteComment = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM comments WHERE comment_id=$1 RETURNING comment_id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Comment not found' });
    res.json({ success: true, message: 'Comment deleted' });
  } catch (err) { next(err); }
};

module.exports = { getComments, createComment, moderateComment, getAllComments, deleteComment };
