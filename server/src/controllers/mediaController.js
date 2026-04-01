'use strict';
const { query }    = require('../config/database');
const { cloudinary } = require('../config/cloudinary');
const { paginate, getPaginationMeta } = require('../utils/helpers');

// POST /api/media/upload
const uploadMedia = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const { originalname, mimetype, size, path: file_path, filename } = req.file;

    const result = await query(
      `INSERT INTO media (filename,original_name,file_path,file_type,file_size,mime_type,uploaded_by,alt_text,width,height)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [filename, originalname, file_path, mimetype.split('/')[0],
       size, mimetype, req.user.user_id,
       req.body.alt_text || '',
       req.file.width || null, req.file.height || null]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

// GET /api/media
const getMedia = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const type = req.query.type;

    const where  = type ? 'WHERE file_type=$1' : '';
    const params = type ? [type, limit, offset] : [limit, offset];
    const pidx   = type ? 2 : 1;

    const count  = await query(`SELECT COUNT(*) FROM media ${where}`, type ? [type] : []);
    const result = await query(
      `SELECT m.*, u.username as uploader
       FROM media m LEFT JOIN users u ON m.uploaded_by=u.user_id
       ${where} ORDER BY m.created_at DESC
       LIMIT $${pidx} OFFSET $${pidx+1}`, params
    );

    const total = parseInt(count.rows[0].count);
    res.json({ success: true, ...getPaginationMeta(total, page, limit), data: result.rows });
  } catch (err) { next(err); }
};

// DELETE /api/media/:id
const deleteMedia = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM media WHERE media_id=$1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Media not found' });

    const media = result.rows[0];
    // Delete from Cloudinary using the public_id (filename without extension)
    const publicId = `educms/${media.filename.replace(/\.[^/.]+$/, '')}`;
    try { await cloudinary.uploader.destroy(publicId); } catch {}

    await query('DELETE FROM media WHERE media_id=$1', [req.params.id]);
    res.json({ success: true, message: 'Media deleted' });
  } catch (err) { next(err); }
};

// PUT /api/media/:id (update alt text / caption)
const updateMedia = async (req, res, next) => {
  try {
    const { alt_text, caption } = req.body;
    const result = await query(
      'UPDATE media SET alt_text=$1,caption=$2 WHERE media_id=$3 RETURNING *',
      [alt_text, caption, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Media not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { uploadMedia, getMedia, deleteMedia, updateMedia };
