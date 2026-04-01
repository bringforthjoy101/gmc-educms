'use strict';
const { query } = require('../config/database');
const { generateSlug } = require('../utils/helpers');

const getCategories = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT c.*, COUNT(p.post_id) FILTER (WHERE p.status='published') as post_count
       FROM categories c
       LEFT JOIN posts p ON c.category_id=p.category_id
       WHERE c.is_active=true
       GROUP BY c.category_id
       ORDER BY c.display_order, c.name`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const getCategory = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM categories WHERE slug=$1', [req.params.slug]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Category not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, description, parent_id, display_order } = req.body;
    const slug = generateSlug(name);
    const result = await query(
      `INSERT INTO categories (name,slug,description,parent_id,display_order)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [name, slug, description, parent_id || null, display_order || 0]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const updateCategory = async (req, res, next) => {
  try {
    const { name, description, parent_id, display_order, is_active } = req.body;
    const slug = name ? generateSlug(name) : undefined;
    const result = await query(
      `UPDATE categories SET
         name=COALESCE($1,name), slug=COALESCE($2,slug),
         description=COALESCE($3,description), parent_id=$4,
         display_order=COALESCE($5,display_order),
         is_active=COALESCE($6,is_active), updated_at=NOW()
       WHERE category_id=$7 RETURNING *`,
      [name, slug, description, parent_id ?? null, display_order, is_active, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Category not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deleteCategory = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM categories WHERE category_id=$1 RETURNING name', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Category not found' });
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) { next(err); }
};

module.exports = { getCategories, getCategory, createCategory, updateCategory, deleteCategory };
