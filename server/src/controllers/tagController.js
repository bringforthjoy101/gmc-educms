'use strict';
const { query } = require('../config/database');
const { generateSlug } = require('../utils/helpers');

const getTags = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT t.*, COUNT(pt.post_id) as post_count
       FROM tags t LEFT JOIN post_tags pt ON t.tag_id=pt.tag_id
       GROUP BY t.tag_id ORDER BY post_count DESC, t.name`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const createTag = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const slug   = generateSlug(name);
    const result = await query(
      'INSERT INTO tags (name,slug,description) VALUES ($1,$2,$3) ON CONFLICT (slug) DO UPDATE SET name=$1 RETURNING *',
      [name, slug, description]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const updateTag = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const slug   = name ? generateSlug(name) : undefined;
    const result = await query(
      'UPDATE tags SET name=COALESCE($1,name),slug=COALESCE($2,slug),description=COALESCE($3,description) WHERE tag_id=$4 RETURNING *',
      [name, slug, description, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Tag not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deleteTag = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM tags WHERE tag_id=$1 RETURNING name', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Tag not found' });
    res.json({ success: true, message: 'Tag deleted' });
  } catch (err) { next(err); }
};

module.exports = { getTags, createTag, updateTag, deleteTag };
