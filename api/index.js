const app = require('../server/index.js');
const { seed } = require('../server/src/seeders/seed.js');

let isSeeded = false;

module.exports = async (req, res) => {
  // On Vercel cold-starts, if we are using an in-memory database, seed it first!
  if (!process.env.DATABASE_URL && !isSeeded) {
    console.log('Cold start detected: Seeding in-memory SQLite database...');
    try {
      await seed();
      isSeeded = true;
    } catch (err) {
      console.error('Failed to seed in-memory DB:', err);
    }
  }
  
  return app(req, res);
};
