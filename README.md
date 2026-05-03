# SRTEC PMS Report 📊

A professional, full-stack Parking Management System (PMS) reporting application built with modern web technologies. This project provides detailed insights, transaction summaries, and inventory management for parking operations.

---

## 🚀 Key Features

- **Transaction Reports**: Detailed filtering and viewing of gate-wise transactions.
- **Financial Insights**: Gate-wise summary and collection reports.
- **Inventory Management**: Track "Receive Orders" and "Sell History" with automated stock updates.
- **Multi-Format Exports**: Generate and download reports in **CSV**, **Excel**, and **PDF** formats.
- **Advanced Filtering**: Flexible date-range and gate-based filtering for all reports.
- **Secure Authentication**: JWT-based login and user management system.
- **Responsive Design**: Premium UI with dark mode support and smooth animations.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: [React 19](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **UI Components**: [Shadcn UI](https://ui.shadcn.com/), [Radix UI](https://www.radix-ui.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Charts**: [Recharts](https://recharts.org/)

### Backend
- **Runtime**: [Node.js](https://nodejs.org/)
- **Framework**: [Express](https://expressjs.com/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Database**: [Microsoft SQL Server (MSSQL)](https://www.microsoft.com/en-us/sql-server)
- **PDF Generation**: [Puppeteer](https://pptr.dev/)
- **Authentication**: [JSON Web Tokens (JWT)](https://jwt.io/)

---

## 📁 Project Structure

```text
srtec_pms_report/
├── frontend/             # React application (Client)
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Application pages
│   │   └── services/     # API integration services
├── backend/              # Express application (Server)
│   ├── src/
│   │   ├── controllers/  # Request handlers
│   │   ├── routes/       # API route definitions
│   │   └── services/     # Business logic & DB queries
├── uuid_agent/           # Go-based Hardware ID Service
│   ├── main.go           # Agent logic for UUID retrieval
│   └── SRTECPMSAgent_Setup.iss # Inno Setup installer script
├── dist/                 # Production build output (generated)
├── build.bat             # Production build automation script
└── package.json          # Root scripts for development
```

---

## 🛠️ Components

### UUID Agent 🆔
The `uuid_agent` is a lightweight Go service designed to run on the host Windows machine. Its primary role is to provide unique hardware identification for licensing or system tracking.

- **Endpoint**: `http://127.0.0.1:9876/api/uuid`
- **Function**: Executes a PowerShell command to retrieve the BIOS UUID and returns it as a JSON payload.
- **Invisibility**: Runs as a background process with no visible window.
- **Installer**: Includes an `.iss` script to generate a Windows installer for easy client-side deployment.

---

## ⚙️ Getting Started

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **SQL Server** (configured with a PMS database)

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd srtec_pms_report
   ```

2. Install dependencies for all parts:
   ```bash
   # In root
   npm install
   
   # In frontend
   cd frontend && npm install
   
   # In backend
   cd ../backend && npm install
   ```

### Configuration

Create a `.env` file in the `backend` directory based on `.env.example`:

```env
PORT=7777
DB_HOST=your_db_host
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_db_name
DB_PORT=3306
JWT_SECRET=your_secure_random_string
```

### Running Locally

To start both frontend and backend in development mode:

```bash
# In the root directory
npm run dev
```

The application will be available at `http://localhost:5173` (or the port specified by Vite).

---

## 📦 Production Build

The project includes an automated build script for Windows:

1. Run the build script:
   ```bash
   .\build.bat
   ```
2. The script will:
   - Clean the `dist` folder.
   - Build the frontend using Vite.
   - Build the backend using Webpack.
   - Install production dependencies.
   - Generate a `start.bat` for easy launching.

3. To run the production build, navigate to `dist/` and run `start.bat`.

---

## 📜 License

This project is licensed under the **ISC License**.

---

Developed with ❤️ for SRTEC.
