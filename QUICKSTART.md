# Quick Start Guide - PostgreSQL Migration

## 🚀 Your Migration is Complete!

All your data has been exported successfully:
- ✅ 13 decks
- ✅ 613 flashcards  
- ✅ 3 matching high scores

## Deployment Options

### Option 1: Deploy to Railway.app (Recommended - Easiest)

1. **Go to [railway.app](https://railway.app) and sign up**

2. **Create New Project:**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Push your code to GitHub first if you haven't

3. **Add PostgreSQL Database:**
   - In your project, click "New"
   - Select "Database" → "Add PostgreSQL"
   - Railway automatically sets up `DATABASE_URL`

4. **Add Your Application:**
   - Click "New" → "GitHub Repo"
   - Select this repository
   - Railway will auto-detect it's a Node.js app

5. **Deploy:**
   - Railway automatically builds and deploys
   - Your app will run migration on first start
   - Get your public URL from the deployment settings

**That's it! Your app is live with PostgreSQL.**

---

### Option 2: Local Development (If you have Docker Desktop)

If you have Docker Desktop installed on Windows:

1. **Enable WSL 2 integration:**
   - Open Docker Desktop
   - Settings → Resources → WSL Integration
   - Enable integration for your distro

2. **Start services:**
   ```bash
   docker-compose up -d
   ```

3. **Check status:**
   ```bash
   docker-compose logs -f
   ```

4. **Access:**
   - Server: http://localhost:3001
   - Database: localhost:5432

---

### Option 3: Manual PostgreSQL Setup

If you want to install PostgreSQL locally:

1. **Install PostgreSQL:**
   ```bash
   sudo apt update
   sudo apt install postgresql postgresql-contrib
   ```

2. **Start PostgreSQL:**
   ```bash
   sudo service postgresql start
   ```

3. **Create database:**
   ```bash
   sudo -u postgres psql
   ```
   
   Then in PostgreSQL:
   ```sql
   CREATE DATABASE flashcards_db;
   CREATE USER flashcard_user WITH PASSWORD 'flashcard_password';
   GRANT ALL PRIVILEGES ON DATABASE flashcards_db TO flashcard_user;
   \q
   ```

4. **Run migration:**
   ```bash
   node migrate-data.js
   ```

5. **Start server:**
   ```bash
   npm start
   ```

---

## What Changed?

### Files Created:
- ✅ `server.js` - Now uses PostgreSQL (SQLite version backed up)
- ✅ `db.js` - PostgreSQL connection handler
- ✅ `migrate-data.js` - Migrates your data to PostgreSQL
- ✅ `export-data.js` - Exports data from SQLite
- ✅ `flashcards-export.json` - Your exported data (ready to migrate)
- ✅ `docker-compose.yml` - Docker deployment config
- ✅ `Dockerfile` - Container configuration
- ✅ `.env` - Environment variables
- ✅ `README.md` - Full documentation

### Backup:
- ✅ `server-sqlite-backup.js` - Your original SQLite server (backup)
- ✅ `flashcards.db` - Original database (preserved)

---

## Recommended: Deploy to Railway Now

**Railway.app** is the fastest way to deploy:
- ✅ Free tier available
- ✅ Automatic PostgreSQL setup
- ✅ Automatic deployments from GitHub
- ✅ Free SSL certificates
- ✅ Public URL provided

**Steps:**
1. Create GitHub repo (if not already)
2. Push your code: `git init && git add . && git commit -m "Add PostgreSQL support"`
3. Go to railway.app → New Project → Deploy from GitHub
4. Add PostgreSQL database
5. Done! Your app is live

---

## Need Help?

See the full [README.md](README.md) for:
- Detailed deployment guides
- All cloud platform options (Render, Heroku, DigitalOcean)
- Troubleshooting
- API documentation
- Database schema

## Test Migration Locally (Quick Test)

Want to test the migration first? You need PostgreSQL running:

```bash
# If you have postgres locally:
sudo service postgresql start

# Then run:
node migrate-data.js

# Start server:
npm start
```

---

**Ready to deploy?** 🚀 We recommend Railway.app for the easiest experience!
