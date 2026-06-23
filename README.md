# Railway Production Control Centre 🚂

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=nodedotjs)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?logo=postgresql)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css)

A full-stack, enterprise-grade command dashboard engineered for modern Indian Railways manufacturing facilities. Designed with a dense, industrial aesthetic to digitize shop-floor operations, monitor real-time production metrics, track delays, and manage workforce attendance.

---

## 📖 Professional Overview

**Problem Statement:**  
Large-scale railway manufacturing operations (like ICF, RCF, MCF) often rely on fragmented legacy systems and manual data entry. This leads to siloed information, delayed decision-making, poor visibility into machine downtimes, and inefficiencies in material tracking. Furthermore, modern generic SaaS interfaces lack the high-density information layout required by enterprise control rooms.

**Real-World Industrial Use Case:**  
The **Railway Production Control Centre** serves as the central nervous system for a coach manufacturing plant. It provides Shop Supervisors, Production Engineers, and Management with a unified, high-density dashboard to track daily coach production (LHB, Vande Bharat), monitor the status of heavy machinery, log material consumption, and analyze production delays. The UI is specifically designed to mirror CRIS (Centre for Railway Information Systems) internal systems and industrial SCADA monitoring panels, prioritizing data density, crisp typography (Roboto/Arial), and clear status indicators over whitespace and decorative elements.

## 🏗️ System Architecture

The system utilizes a robust, decoupled client-server architecture:

- **Client Layer (Frontend):** A highly responsive, single-page application built with React and Vite. It leverages Tailwind CSS for utility-first styling and Recharts for dynamic data visualization. The design language strictly adheres to industrial dashboard standards (solid borders, sharp corners, dense tables).
- **Service Layer (Backend):** A robust Node.js and Express.js REST API. It handles business logic, data validation, and enforces strict security protocols including rate limiting and Helmet headers.
- **Data Layer (Database):** A relational PostgreSQL database managed via the Sequelize ORM. It ensures ACID compliance, data integrity, and supports complex relational queries required for reporting and analytics.

## 🛠️ Technology Stack

**Frontend:**
- React.js
- Tailwind CSS (Utility-first, industrial styling)
- shadcn/ui (Headless primitives)
- Recharts (Data Visualization)

**Backend:**
- Node.js
- Express.js
- Sequelize ORM

**Database:**
- PostgreSQL (Production)
- SQLite (Local Dev/Testing fallback)

**Security:**
- JWT Authentication
- Refresh Tokens (HTTP-Only)
- Role-Based Access Control (RBAC)
- Helmet & Express Rate Limit

---

## 🚀 Modules & Features (10+ Industrial Modules)

### 1. User Management & Authentication
- Secure login with short-lived JWT access tokens and HTTP-Only refresh tokens.
- **RBAC:** Role-based permissions (Admin, Engineer, Supervisor, Management).

### 2. Production Target & Achievement Dashboard
- High-level executive overview tracking real-time production targets vs. actual achievements.
- Dense KPI metric cards indicating factory health.

### 3. Production Entry
- Daily data entry for coach manufacturing output.
- Log quantities of coaches produced by type (e.g., LHB, Vande Bharat).

### 4. Production Trends Analytics
- Interactive line and bar charts tracking monthly and yearly production trends.

### 5. Department Performance Tracking
- Granular tracking of individual shop floor efficiency.
- Compare performance between the Shell Shop, Bogie Shop, Paint Shop, and Furnishing Shop.

### 6. Machine Utilization & Maintenance
- Monitor active, broken, and under-maintenance heavy machinery.
- Log daily operating hours, breakdown hours, and maintenance logs.

### 7. Material & Inventory Management
- Inventory control for critical raw materials.
- Track incoming stock and record daily consumption with visual low-stock indicators.

### 8. Workforce Monitoring
- Track labor availability across departments.
- Log daily attendance (Present, Absent, Half-Day, Leave) and correlate with production output.

### 9. Delay & Bottleneck Analysis
- Identify and resolve manufacturing bottlenecks.
- Log production delays by category (Material Shortage, Machine Breakdown, Labor Shortage) with precise duration tracking (hours and minutes).

### 10. PostgreSQL + Sequelize Schema with Seed Data
- Fully normalized relational schema with robust seed data for out-of-the-box demonstration of all modules.

---

## 🔐 Security Implementation

This platform employs enterprise-grade security standards to protect sensitive industrial data:
- **Stateless Authentication:** Access tokens expire every 15 minutes to minimize the window of vulnerability.
- **Secure Sessions:** Refresh tokens (valid for 7 days) are strictly stored in `HTTP-Only`, `Secure`, and `SameSite` cookies, protecting against XSS and CSRF attacks.
- **API Hardening:** Protected by `helmet` headers, cross-origin resource sharing (CORS) whitelists, and rate-limiting to prevent brute-force attacks.
- **Dependency Security:** Regularly audited npm dependencies for vulnerability patching.

## ⚙️ Deployment & Production Readiness

This application has undergone rigorous production simulation testing:
- **Clean Install Verification:** Certified to build from scratch with zero dependency conflicts.
- **Build Optimization:** Frontend utilizes Vite for optimized, minified, and chunk-split production builds.
- **Backend Hardening:** Node.js backend runs successfully in `NODE_ENV=production` ensuring optimized performance.

---

## 💻 Getting Started (How to Run in VS Code)

Follow these instructions to run the project locally on your machine using Visual Studio Code.

### 1. Prerequisites
- Install **Node.js** (v18 or higher)
- Install **VS Code**

### 2. Open the Project
1. Open Visual Studio Code.
2. Go to `File > Open Folder` and select the `railway-dashboard` root folder.
3. Open a new Integrated Terminal in VS Code (`Ctrl` + `\`` or `Cmd` + `\``).

### 3. Start the Backend Server
1. In the terminal, navigate to the server folder:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the environment configuration:
   ```bash
   cp .env.example .env
   ```
4. Start the backend API:
   ```bash
   npm start
   ```
*(The server will start on port 5001 and automatically seed the SQLite database if PostgreSQL is not configured).*

### 4. Start the Frontend Application
1. Open a **second** Integrated Terminal in VS Code (click the `+` icon in the terminal panel).
2. Navigate to the client folder:
   ```bash
   cd client
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
5. `Ctrl + Click` the local URL (usually `http://localhost:5173`) in the terminal to open the application in your browser.

**Default Login Credentials:**
- **Username:** `admin`
- **Password:** `admin123`

---
*Engineered for Modern Manufacturing.*
