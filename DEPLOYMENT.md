# Deployment Guide

This guide provides instructions for deploying the Railway Production Control Centre application locally, via Docker, and in a production environment.

## 1. Local Installation

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL (or SQLite for testing)
- npm or yarn

### Database Setup (PostgreSQL)
1. Install PostgreSQL and start the service.
2. Create a new database:
   ```sql
   CREATE DATABASE railway_db;
   ```

### Backend Setup
1. Navigate to the server directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the environment template and configure it:
   ```bash
   cp ../.env.example .env
   ```
   *Edit `.env` to match your PostgreSQL credentials and set secure JWT secrets.*
4. Run database migrations and seeds (handled automatically on startup, or explicitly):
   ```bash
   npm run seed
   ```
5. Start the backend development server:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Open a new terminal and navigate to the client directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
4. Access the application at `http://localhost:5173`.

## 2. Docker Deployment

The project includes a `Dockerfile` and `docker-compose.yml` for containerized deployment.

1. Ensure Docker and Docker Compose are installed.
2. Build and start the containers:
   ```bash
   docker-compose up -d --build
   ```
3. The application will be accessible at `http://localhost:5173` and the API at `http://localhost:5001`. The PostgreSQL database runs automatically within its own container.

## 3. Production Deployment (Native/VPS)

To deploy natively on a VPS (e.g., Ubuntu on AWS EC2, DigitalOcean):

1. **Clone the repository** and install dependencies for both `server` and `client`.
2. **Build the Frontend**:
   ```bash
   cd client
   npm run build
   ```
   This generates optimized static files in `client/dist`.
3. **Configure Environment Variables**:
   Ensure your production server has `.env` configured with `NODE_ENV=production` and strong secrets.
4. **Start the Production Server**:
   ```bash
   cd server
   NODE_ENV=production PORT=5001 npm start
   ```
   *Note: In production mode, the Express server automatically serves the frontend static files from `client/dist`, so you only need to run the Node.js backend on a single port.*
5. **Process Manager**: Use a process manager like PM2 to keep the application running:
   ```bash
   npm install -g pm2
   pm2 start index.js --name "railway-app"
   ```
6. **Reverse Proxy (Optional but recommended)**: Configure Nginx or Apache to proxy requests on port 80/443 to your Node.js server running on port 5001.

## 4. Environment Variables

Reference the `.env.example` file in the project root for required environment variables. Never commit actual `.env` files containing production secrets to version control.
