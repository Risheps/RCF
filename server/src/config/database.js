const { Sequelize } = require('sequelize');
require('sqlite3'); // Force Vercel bundler to include sqlite3
require('pg');      // Force Vercel bundler to include pg
require('pg-hstore'); // Force Vercel bundler to include pg-hstore

let sequelize;

if (process.env.DATABASE_URL) {
  // Production: connect to PostgreSQL via URL
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false // Required by many cloud providers (Heroku, Render, etc)
      }
    }
  });
} else {
  // Development/Vercel Demo: fallback to local SQLite file or in-memory
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.VERCEL ? ':memory:' : './railway_dashboard.sqlite',
    logging: false
  });
}

module.exports = sequelize;
