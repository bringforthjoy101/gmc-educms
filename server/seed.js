// Run: node seed.js
// Requires DATABASE_URL in .env
'use strict';
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./src/config/database');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Seeding database…');

    // Users (real bcrypt hashes — password: admin123 / editor123 / author123)
    const adminHash    = await bcrypt.hash('admin123',  10);
    const editorHash   = await bcrypt.hash('editor123', 10);
    const authorHash   = await bcrypt.hash('author123', 10);

    await client.query(`
      INSERT INTO users (username,email,password_hash,first_name,last_name,role,is_active,email_verified) VALUES
      ('admin',  'admin@educms.com',  $1, 'Admin',  'User',   'admin',      true, true),
      ('editor', 'editor@educms.com', $2, 'Editor', 'User',   'editor',     true, true),
      ('author', 'author@educms.com', $3, 'Author', 'User',   'author',     true, true),
      ('jane',   'jane@educms.com',   $3, 'Jane',   'Okafor', 'subscriber', true, true)
      ON CONFLICT (email) DO NOTHING`,
      [adminHash, editorHash, authorHash]
    );

    // Categories
    await client.query(`
      INSERT INTO categories (name,slug,description,display_order) VALUES
      ('Computer Science',       'computer-science',       'Articles about computer science topics', 1),
      ('Programming',            'programming',            'Programming tutorials and guides',       2),
      ('Web Development',        'web-development',        'Web development resources',              3),
      ('Data Science',           'data-science',           'Data science and analytics',             4),
      ('Artificial Intelligence','artificial-intelligence','AI and machine learning topics',          5)
      ON CONFLICT (slug) DO NOTHING`);

    // Tags
    await client.query(`
      INSERT INTO tags (name,slug) VALUES
      ('JavaScript','javascript'),('Python','python'),('React','react'),
      ('Node.js','nodejs'),('Machine Learning','machine-learning'),
      ('Tutorial','tutorial'),('Beginner','beginner'),('Advanced','advanced')
      ON CONFLICT (slug) DO NOTHING`);

    // Sample posts
    const users = await client.query("SELECT user_id FROM users WHERE role='admin' LIMIT 1");
    const cats  = await client.query("SELECT category_id FROM categories WHERE slug='web-development' LIMIT 1");
    const cat2  = await client.query("SELECT category_id FROM categories WHERE slug='data-science' LIMIT 1");
    const uid   = users.rows[0].user_id;
    const cid1  = cats.rows[0].category_id;
    const cid2  = cat2.rows[0].category_id;

    await client.query(`
      INSERT INTO posts (title,slug,content,excerpt,author_id,category_id,status,published_at,is_featured,reading_time,meta_title,meta_description) VALUES
      (
        'Getting Started with React.js',
        'getting-started-with-react',
        '<h2>Introduction to React</h2><p>React is a popular JavaScript library for building user interfaces. Created by Facebook, it has become one of the most widely used frontend frameworks in the world.</p><h2>Key Concepts</h2><p>React revolves around the concept of components — reusable pieces of UI that manage their own state.</p><h2>Your First Component</h2><pre><code>function Hello() { return &lt;h1&gt;Hello, World!&lt;/h1&gt;; }</code></pre>',
        'Learn the basics of React.js and start building modern web applications',
        $1,$2,'published',NOW(),true,10,
        'Getting Started with React.js | EduCMS',
        'A beginner-friendly guide to React.js — the most popular JavaScript library for building UIs'
      ),
      (
        'Python for Data Science',
        'python-for-data-science',
        '<h2>Why Python?</h2><p>Python has become the go-to language for data science due to its readable syntax and powerful libraries like NumPy, Pandas, and Scikit-learn.</p><h2>Setting Up Your Environment</h2><p>Install Python 3 and create a virtual environment for your projects.</p>',
        'Discover why Python is the top choice for data science and how to get started',
        $1,$3,'published',NOW(),false,15,
        'Python for Data Science | EduCMS',
        'A comprehensive guide to using Python for data analysis and machine learning'
      ),
      (
        'Understanding RESTful APIs',
        'understanding-restful-apis',
        '<h2>What is REST?</h2><p>REST (Representational State Transfer) is an architectural style for designing networked applications. It relies on a stateless, client-server, cacheable communications protocol — in virtually all cases, the HTTP protocol is used.</p>',
        'A clear introduction to RESTful API design principles',
        $1,$2,'draft',NULL,false,8,NULL,NULL
      )`,
      [uid, cid1, cid2]
    );

    // Link posts with tags
    const posts = await client.query('SELECT post_id FROM posts ORDER BY post_id');
    const tags  = await client.query('SELECT tag_id, slug FROM tags');
    const tagMap = Object.fromEntries(tags.rows.map(t => [t.slug, t.tag_id]));

    if (posts.rows.length >= 2) {
      await client.query(`
        INSERT INTO post_tags (post_id,tag_id) VALUES
        ($1,$2),($1,$3),($1,$4),($5,$6),($5,$7),($5,$8)
        ON CONFLICT DO NOTHING`,
        [posts.rows[0].post_id, tagMap['javascript'], tagMap['react'], tagMap['tutorial'],
         posts.rows[1].post_id, tagMap['python'], tagMap['machine-learning'], tagMap['tutorial']]
      );
    }

    // Sample approved comment
    if (posts.rows.length > 0) {
      await client.query(`
        INSERT INTO comments (post_id,user_id,content,status) VALUES ($1,$2,$3,'approved')`,
        [posts.rows[0].post_id, uid, 'Great article! Very helpful for beginners.']
      );
    }

    console.log('✅ Seeded: 4 users, 5 categories, 8 tags, 3 posts, 1 comment');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((e) => { console.error(e); process.exit(1); });
