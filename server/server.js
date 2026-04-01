'use strict';
const app  = require('./src/app');
const { testConnection } = require('./src/config/database');

const PORT = process.env.PORT || 5000;

testConnection().then((ok) => {
  if (!ok) { console.error('Cannot start without database'); process.exit(1); }
  app.listen(PORT, () => {
    console.log(`🚀  EduCMS API running on port ${PORT}`);
    console.log(`    ENV: ${process.env.NODE_ENV || 'development'}`);
  });
});
