const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const { sequelize } = require('./src/models');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Secure CORS configuration for deployment
const corsOptions = {
  origin: (origin, callback) => callback(null, origin || 'http://localhost:5173'), // Support frontend
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

// --- Request Logging ---
app.use(morgan('combined')); // API Request Logging

// --- Security Middleware ---
app.use(helmet());

// Rate limiter removed for local testing
// ---------------------------

// Routes
// We will create these next
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/users', require('./src/routes/users'));
app.use('/api/production', require('./src/routes/production'));
app.use('/api/performance', require('./src/routes/performance'));
app.use('/api/machines', require('./src/routes/machines'));
app.use('/api/materials', require('./src/routes/materials'));
app.use('/api/workforce', require('./src/routes/workforce'));
app.use('/api/delays', require('./src/routes/delays'));
app.use('/api/dashboard', require('./src/routes/dashboard'));



const fs = require('fs');

// Serve frontend static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));

  // Explicit GET fallback for React Router that doesn't shadow /api
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    
    try {
      const resolvedPath = path.resolve(__dirname, '../client/dist/index.html');
      const html = fs.readFileSync(resolvedPath, 'utf8');
      res.type('html').send(html);
    } catch (err) {
      next(err);
    }
  });
}

// Centralized Error Handling Middleware (MUST BE LAST)
app.use((err, req, res, next) => {
  console.error(`[Error] ${err.stack}`);
  res.status(err.status || 500).json({ 
    message: err.message || 'Internal Server Error', 
    error: process.env.NODE_ENV === 'production' ? 'Server Error' : err.message 
  });
});

async function startServer(retries = 5) {
  while(retries) {
    try {
      await sequelize.authenticate();
      console.log('Database connected...');
      
      // Sync is handled by seeder. Just connect.
      console.log('Database synced...');
      
      const server = app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
      });

      // Graceful Shutdown Handler
      const shutdown = () => {
        console.log('SIGTERM signal received: closing HTTP server');
        server.close(async () => {
          console.log('HTTP server closed');
          await sequelize.close();
          console.log('Database connection closed');
          process.exit(0);
        });
      };
      
      process.on('SIGTERM', shutdown);
      process.on('SIGINT', shutdown);
      
      break; // break the retry loop on success
    } catch (error) {
      console.error('Unable to connect to the database:', error.message);
      retries -= 1;
      console.log(`Retries left: ${retries}`);
      await new Promise(res => setTimeout(res, 5000)); // wait 5 seconds before retrying
    }
  }
}

if (process.env.VERCEL) {
  module.exports = app;
} else {
  startServer();
}
