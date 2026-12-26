# Nexora ERP — Enterprise Resource Planning Management System

A full-stack, dark-themed ERP Management System built with **React (Vite + Tailwind CSS)**, **Node.js + Express.js**, and **MySQL**.

## Tech Stack
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, JWT, bcryptjs, express-validator, Helmet, CORS, PDFKit, ExcelJS, Nodemailer
- **Database:** MySQL 8.0 (`mysql2` connection pool + transactions)

## Local Setup (Windows)

### 1. Configure Environment Variables
Edit `server/.env` and set your MySQL root password (and optional SMTP credentials for email):
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=nexora_erp
```

### 2. Initialize MySQL Database & Create Super Admin
```powershell
cd server
node scripts/initDb.js
node scripts/createAdmin.js "System Super Admin" "admin@nexoraerp.local" "Admin@123456"
```

### 3. Start Backend Server
```powershell
cd server
npm start
# Runs on http://localhost:5000
```

### 4. Start Frontend Dev Server
```powershell
cd client
npm run dev
# Runs on http://localhost:5173
```

## Default Super Admin Login
- **Email:** `admin@nexoraerp.local`
- **Password:** `Admin@123456`

## Screenshots

### Login Page
![Nexora ERP Login](screenshots/login.png)
