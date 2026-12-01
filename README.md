# reXer - A Full-Stack Note-Taking Web Application

**reXer** is a full-stack web application that lets users create, organize, and search notes using tags, color labels, and pinning. All note content is encrypted.

---

## Features

- **Create, Edit & Delete Notes**: Write notes with a title, content, and tags. Changes save automatically when you close the editor, or you can press `Ctrl + Enter` (`Cmd + Enter` on Mac) to save right away.
- **Duplicate Title Check**: Prevents saving two notes with the same title in your account.
- **Tag System & Category Filter**: Add multiple tags to a note, pick from clickable tag suggestions based on tags you already used, and click any `#tag` pill to view all notes in that category.
- **Color Coding**: Choose from 5 background colors to organize notes visually.
- **Pin Notes**: Keep important notes pinned at the top of your board.
- **Instant Search**: Find notes in real time by title, content, or tags.
- **Account & Security**: Sign up, log in, and reset forgotten passwords using a security question. Notes are encrypted in MongoDB with **AES-256-GCM**, passwords are hashed with `bcryptjs`, and sessions use `httpOnly` JWT cookies and CSRF protection.
- **Responsive Design**: Works across mobile phones, tablets, laptops, and desktop screens.

---

## Tech Stack

### Frontend:
- **React** (with **Vite**)
- **Tailwind CSS**
- **React Router**
- **Axios**
- **Sonner**
- **React Icons**

### Backend:
- **Node.js** & **Express.js**
- **MongoDB** & **Mongoose**
- **Node `crypto` (`aes-256-gcm`)**
- **JWT (`jsonwebtoken`)** & **`bcryptjs`**
- **Zod**
- **Helmet** & **Express Rate Limit**

---

## Installation

### 1. Backend Setup

1. Go to the `backend` folder and install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Copy `backend/env.example` to `backend/.env` and fill in your values:
   ```bash
   cp env.example .env
   ```

3. Generate two separate secret keys for `ACCESS_TOKEN_SECRET` and `NOTES_ENCRYPTION_KEY` by running this command twice:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Start the backend server:
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```
   The backend server runs at `http://localhost:8000`.

### 2. Frontend Setup

1. Go to the `frontend` folder and install dependencies:
   ```bash
   cd frontend
   npm install
   ```

2. Copy `frontend/env.example` to `frontend/.env`:
   ```bash
   cp env.example .env
   ```

3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   The frontend app runs at `http://localhost:5173`.