# PCB Analyzer AI

Full-stack AI-powered Printed Circuit Board (PCB) inspection and engineering assistant with a **ChatGPT-style workspace**, persistent **conversation & analysis history**, **JWT authentication**, **MongoDB** persistence, **Gemini Vision AI** integration, and **downloadable PDF technical reports**.

## Tech Stack

- **Frontend:** React.js (Vite), React Router, Axios, Dark/Light ChatGPT-inspired UI
- **Backend:** Node.js, Express.js, Multer (image upload), PDFKit (PDF report generation)
- **Database:** MongoDB (Local MongoDB Community Server or MongoDB Atlas) via Mongoose
- **Authentication:** JWT (`jsonwebtoken`) + `bcryptjs` password hashing
- **AI Engine:** Google Gemini Generative AI API (`gemini-2.5-flash` by default, with automatic Demo Mode fallback if no API key is configured)

## Key Features

- **ChatGPT-style PCB Analyzer Workspace:** Drag-and-drop, paste (`Ctrl+V`), or attach PCB photos (`JPG`, `PNG`, `WEBP`) directly in the prompt composer with optional custom inspection instructions.
- **Automated Technical Insights:** Detects board type, components with approximate counts and locations, potential solder/trace/component issues with severity badges (`low`, `medium`, `high`), actionable recommendations, and a `0–100` quality score.
- **Persistent History Sidebar:** All PCB inspections and technical Q&A conversations are saved to MongoDB and grouped chronologically (`Today`, `Yesterday`, `Previous 7 Days`, `Older`) with search, inline rename, PDF export, and delete.
- **Interactive Follow-Up Chat:** Ask follow-up debugging or design questions right below any inspection report with full context of the analyzed PCB.
- **Reports & Archive View:** Searchable, filterable archive of all analyzed boards with stats, thumbnails, and one-click PDF downloads.

---

## Local Setup Guide

### 1. Prerequisites
- **Node.js** `>= 18`
- **MongoDB**: either [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally (`mongodb://127.0.0.1:27017/pcb-analyzer`) **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster URI.
- *(Optional)* A **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey). Without it, the app still runs end-to-end in **Demo Mode**.

### 2. Automatic Setup (Recommended)

From the project root (`pcb-analyzer/`):

```bash
npm run setup
```

This creates `server/.env` (with a generated `JWT_SECRET` and local MongoDB URI) and verifies `server` and `client` dependencies.

### 3. Configure `server/.env`

Edit `server/.env`:
- **Local MongoDB:** keep `MONGO_URI=mongodb://127.0.0.1:27017/pcb-analyzer`
- **MongoDB Atlas:** replace `MONGO_URI` with your Atlas `mongodb+srv://...` connection string
- **AI Analysis:** paste your `GEMINI_API_KEY=...` (leave blank for Demo Mode)

### 4. Start Local MongoDB (if using Local MongoDB on Windows)

If the MongoDB Windows service is not already running, start a local instance in a terminal:

```powershell
# Example using a local data directory inside the project
mkdir .data\db -Force
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath .\.data\db
```

*(Skip this step if MongoDB service is already running or if you use MongoDB Atlas.)*

### 5. Run the App Locally

Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) together from the root folder:

```bash
npm run dev
```

Or run them in two separate terminals:

```bash
# Terminal 1 (Backend)
cd server
npm run dev

# Terminal 2 (Frontend)
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

### Production Build (Single Server)

```bash
npm run build
npm start
```

---

## API Reference (mounted at `/api`)

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/signup`, `/login` | Register / sign in (returns JWT) |
| `GET` | `/me` | Current authenticated user |
| `POST` | `/upload` | Upload PCB image (`multipart/form-data`, field `image`) |
| `POST` | `/analyze` | Run AI inspection (`{ analysisId, prompt?, sessionId? }`) and create/update history |
| `GET` | `/analysis/:id`, `/image/:id` | Fetch saved analysis / private PCB image |
| `GET` | `/history` | List user's analysis & chat history (`?q=` search) |
| `GET` / `PATCH` / `DELETE` | `/history/:id` | Load session messages / rename / delete session |
| `POST` / `GET` / `DELETE` | `/chat` | Send technical query (`{ message, sessionId?, analysisId? }`) / fetch / clear |
| `GET` | `/reports` | List completed PCB analysis reports |
| `GET` | `/download/:id` | Download PDF technical report |
| `DELETE` | `/reports/:id` | Delete report, history session, and image |
| `GET` / `PUT` | `/profile` | View profile, stats, AI status / rename |
| `POST` / `GET` | `/profile/avatar` | Upload / fetch user avatar |
