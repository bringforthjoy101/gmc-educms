// ─────────────────────────────────────────────────────────────────────────────
// src/config/database.js
// PostgreSQL connection pool using node-postgres (pg).
// Compatible with Neon serverless PostgreSQL (uses SSL by default in prod).
// ─────────────────────────────────────────────────────────────────────────────
'use strict';

const { Pool } = require('pg');
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isProduction ? { rejectUnauthorized: false } : false,
  max:                    parseInt(process.env.DB_POOL_MAX)          || 10,
  min:                    parseInt(process.env.DB_POOL_MIN)          || 2,
  idleTimeoutMillis:      parseInt(process.env.DB_IDLE_TIMEOUT)      || 30000,
  connectionTimeoutMillis:parseInt(process.env.DB_CONNECTION_TIMEOUT)|| 2000,
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database pool error:', err.message);
});

// Convenience query wrapper
const query = async (text, params) => {
  const start = Date.now();
  const res = await pool.query(text, params);
  const ms  = Date.now() - start;
  if (process.env.NODE_ENV !== 'test') {
    console.log(`  🗄  query [${ms}ms] rows=${res.rowCount}`);
  }
  return res;
};

// Transaction wrapper — auto BEGIN / COMMIT / ROLLBACK
const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('✅  Database connected at:', result.rows[0].now);
    client.release();
    return true;
  } catch (err) {
    console.error('❌  Database connection failed:', err.message);
    return false;
  }
};

module.exports = { query, pool, transaction, testConnection };
