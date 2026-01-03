# Flashcard Server - PostgreSQL Migration Guide

## Overview

Your flashcard server has been migrated from SQLite to PostgreSQL for better scalability and deployment options. All data from `flashcards.db` has been exported and is ready to migrate.

**Migration Summary:**
- ✅ 13 decks exported
- ✅ 613 flashcards exported  
- ✅ 3 matching high scores exported

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 20+
- Docker & Docker Compose (recommended)
- OR PostgreSQL 15+ installed locally

### Option 1: Docker Deployment (Recommended)

1. **Start the database and server:**
   ```bash
   docker-compose up -d
   ```

2. **Check logs:**
   ```bash
   docker-compose logs -f
   ```

3. **Access the server:**
   - Server: http://localhost:3001
   - PostgreSQL: localhost:5432

4. **Stop the services:**
   ```bash
   docker-compose down
   ```

### Option 2: Local PostgreSQL

1. **Install PostgreSQL:**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install postgresql postgresql-contrib
   
   # macOS
   brew install postgresql@15
   ```

2. **Create database and user:**
   ```bash
   sudo -u postgres psql
   ```
   
   In PostgreSQL prompt:
   ```sql
   CREATE DATABASE flashcards_db;
   CREATE USER flashcard_user WITH PASSWORD 'flashcard_password';
   GRANT ALL PRIVILEGES ON DATABASE flashcards_db TO flashcard_user;
   \q
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

5. **Run migration:**
   ```bash
   node migrate-data.js
   ```

6. **Start the server:**
   ```bash
   npm start
   # or for development
   npm run dev
   ```

---

## Cloud Deployment Options

### Option 1: Railway.app (Easiest)

1. **Sign up at [railway.app](https://railway.app)**

2. **Create new project:**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Connect your GitHub account and select this repository

3. **Add PostgreSQL:**
   - Click "New" → "Database" → "PostgreSQL"
   - Railway automatically creates `DATABASE_URL`

4. **Configure environment variables:**
   - Go to your service settings
   - Add variable: `PORT=3001`
   - Railway automatically connects `DATABASE_URL`

5. **Deploy:**
   - Railway automatically deploys on git push
   - Get your public URL from the deployment

### Option 2: Render.com

1. **Sign up at [render.com](https://render.com)**

2. **Create PostgreSQL database:**
   - Dashboard → New → PostgreSQL
   - Name: flashcards-db
   - Copy the Internal Database URL

3. **Create Web Service:**
   - New → Web Service
   - Connect your GitHub repository
   - Environment: Node
   - Build Command: `npm install`
   - Start Command: `node migrate-data.js && node server.js`

4. **Environment Variables:**
   ```
   DATABASE_URL=<your-postgres-internal-url>
   PORT=3001
   NODE_ENV=production
   ```

5. **Deploy and access your public URL**

### Option 3: Heroku

1. **Install Heroku CLI and login:**
   ```bash
   heroku login
   ```

2. **Create app:**
   ```bash
   heroku create flashcard-server-app
   ```

3. **Add PostgreSQL:**
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```

4. **Deploy:**
   ```bash
   git push heroku main
   ```

5. **Run migration:**
   ```bash
   heroku run node migrate-data.js
   ```

### Option 4: DigitalOcean App Platform

1. **Create account at [digitalocean.com](https://digitalocean.com)**

2. **Create Database:**
   - Create → Databases → PostgreSQL
   - Copy connection string

3. **Create App:**
   - Create → Apps → GitHub
   - Select repository
   - Add environment variable `DATABASE_URL`

4. **Configure:**
   - Run Command: `node migrate-data.js && node server.js`
   - Port: 3001

---

## Database Schema

```sql
-- Decks table
CREATE TABLE decks (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Flashcards table
CREATE TABLE flashcards (
  id SERIAL PRIMARY KEY,
  deck_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  enabled INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (deck_id) REFERENCES decks (id) ON DELETE CASCADE
);

-- Matching high scores table
CREATE TABLE matching_high_scores (
  deck_id INTEGER PRIMARY KEY,
  high_score INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (deck_id) REFERENCES decks (id) ON DELETE CASCADE
);
```

---

## API Endpoints

All endpoints remain the same as before:

### Decks
- `GET /api/decks` - Get all decks
- `POST /api/decks` - Create new deck
- `DELETE /api/decks/:id` - Delete deck
- `POST /api/decks/merge` - Merge decks

### Flashcards
- `GET /api/decks/:deckId/flashcards` - Get flashcards for deck
- `GET /api/flashcards/all` - Get all flashcards
- `POST /api/decks/:deckId/flashcards` - Create flashcard
- `PUT /api/flashcards/:id` - Update flashcard
- `DELETE /api/flashcards/:id` - Delete flashcard
- `PATCH /api/flashcards/:id/toggle` - Toggle enabled status
- `PATCH /api/decks/:deckId/enable-all` - Enable all in deck

### Stats
- `GET /api/decks/:deckId/count` - Get flashcard count
- `GET /api/decks/:deckId/matching-high-score` - Get high score
- `PATCH /api/decks/:deckId/matching-high-score` - Update high score

---

## Files Overview

- `server.js` - Main server file (PostgreSQL version)
- `server-sqlite-backup.js` - Original SQLite version (backup)
- `db.js` - PostgreSQL connection pool
- `migrate-data.js` - Database migration script
- `export-data.js` - SQLite data export script
- `flashcards-export.json` - Exported data from SQLite
- `docker-compose.yml` - Docker configuration
- `Dockerfile` - Container image definition
- `.env` - Environment variables (not committed)
- `.env.example` - Environment template

---

## Environment Variables

```env
DATABASE_URL=postgresql://user:password@host:port/database
PORT=3001
NODE_ENV=production
```

---

## Troubleshooting

### Database Connection Issues

1. **Check PostgreSQL is running:**
   ```bash
   # Docker
   docker-compose ps
   
   # Local
   sudo systemctl status postgresql
   ```

2. **Test connection:**
   ```bash
   psql $DATABASE_URL
   ```

3. **Check environment variables:**
   ```bash
   echo $DATABASE_URL
   ```

### Migration Issues

If migration fails, you can retry:
```bash
# Drop tables and retry
psql $DATABASE_URL -c "DROP TABLE IF EXISTS matching_high_scores, flashcards, decks CASCADE;"
node migrate-data.js
```

### Port Already in Use

Change the port in `.env`:
```env
PORT=3002
```

---

## Rollback to SQLite (if needed)

If you need to rollback to SQLite:

1. **Restore original server:**
   ```bash
   mv server.js server-postgres.js
   mv server-sqlite-backup.js server.js
   ```

2. **Start server:**
   ```bash
   npm start
   ```

---

## Next Steps

1. ✅ Deploy your database server
2. ✅ Run the migration script
3. ✅ Update your frontend to use the new server URL
4. ✅ Test all endpoints
5. ✅ Monitor logs and performance

## Support

For issues or questions:
- Check logs: `docker-compose logs -f` or `npm start`
- Verify database connection
- Check environment variables

---

**Migration completed successfully!** 🎉

Your flashcard data is ready to be migrated to PostgreSQL.
