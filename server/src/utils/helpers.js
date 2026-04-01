'use strict';
const slugify  = require('slugify');
const crypto   = require('crypto');

const generateSlug = (text) =>
  slugify(text, { lower: true, strict: true, remove: /[+~.()'"!:@]/g });

const generateUniqueSlug = async (text, checkExists) => {
  let slug   = generateSlug(text);
  const exists = await checkExists(slug);
  if (exists) slug = `${slug}-${crypto.randomBytes(4).toString('hex')}`;
  return slug;
};

const paginate = (page = 1, limit = 10) => {
  page  = Math.max(1, parseInt(page)  || 1);
  limit = Math.min(100, Math.max(1, parseInt(limit) || 10));
  return { page, limit, offset: (page - 1) * limit };
};

const getPaginationMeta = (totalItems, page, limit) => ({
  currentPage:  parseInt(page),
  totalPages:   Math.ceil(totalItems / limit),
  totalItems,
  itemsPerPage: parseInt(limit),
  hasNextPage:  page < Math.ceil(totalItems / limit),
  hasPrevPage:  page > 1,
});

const successResponse = (data, message = 'Success') => ({ success: true,  message, data });
const errorResponse   = (message, errors = null)    => ({ success: false, message, ...(errors && { errors }) });

const calculateReadingTime = (text) => {
  const words = text.replace(/<[^>]*>/g, '').trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
};

const extractExcerpt = (content, length = 200) => {
  const text = content.replace(/<[^>]*>/g, '');
  return text.length <= length ? text : text.substring(0, length).trim() + '…';
};

const generateToken = (length = 32) => crypto.randomBytes(length).toString('hex');
const isValidEmail  = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

module.exports = {
  generateSlug, generateUniqueSlug, paginate, getPaginationMeta,
  successResponse, errorResponse, calculateReadingTime,
  extractExcerpt, generateToken, isValidEmail,
};
