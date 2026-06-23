const { Sequelize } = require('sequelize');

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
  // Development: fallback to local SQLite file
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './railway_dashboard.sqlite',
    logging: false
  });
}

module.exports = sequelize;
