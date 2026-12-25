# Nexora ERP — Enterprise Resource Planning System

A full-stack, dark-themed ERP Management System built with **React (Vite)**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MySQL**.

## Tech Stack
- **Frontend:** React.js (Vite), JavaScript (JSX), Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, JWT, bcryptjs, express-validator, Helmet, CORS, express-rate-limit, PDFKit, ExcelJS, Nodemailer
- **Database:** MySQL (`mysql2`)

## Local Setup (Windows / VS Code)

### 1. Configure Environment Variables
Edit `server/.env` and set your local MySQL credentials:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=nexora_erp
```

### 2. Initialize MySQL Database & Seed Data
```bash
cd server
npm install
node scripts/setupDb.js
```

### 3. Create Initial Super Admin
```bash
node scripts/createAdmin.js "Super Admin" "admin@nexoraerp.local" "Admin@123456"
```

### 4. Start Backend Server (http://localhost:5000)
```bash
cd server
npm run dev
```

### 5. Start Frontend Dev Server (http://localhost:5173)
```bash
cd client
npm install
npm run dev
```

Open **http://localhost:5173** in your browser and sign in with your Super Admin credentials.
