#!/bin/bash

# Flashcard Server - PostgreSQL Deployment Helper
# This script helps you deploy your flashcard server with PostgreSQL

echo "╔════════════════════════════════════════════════╗"
echo "║   Flashcard Server - PostgreSQL Migration     ║"
echo "╚════════════════════════════════════════════════╝"
echo ""

echo "✅ Data exported successfully:"
echo "   - 13 decks"
echo "   - 613 flashcards"
echo "   - 3 matching high scores"
echo ""

echo "Available deployment options:"
echo ""
echo "1. 🚀 Railway.app (Recommended - Easiest)"
echo "   - Free tier available"
echo "   - Automatic PostgreSQL"
echo "   - Visit: https://railway.app"
echo ""
echo "2. 🐳 Docker (Local)"
echo "   - Requires Docker Desktop"
echo "   - Command: docker-compose up -d"
echo ""
echo "3. 💻 Manual PostgreSQL (Local)"
echo "   - Requires PostgreSQL installed"
echo "   - See QUICKSTART.md for steps"
echo ""
echo "4. ☁️  Other Cloud Platforms"
echo "   - Render.com"
echo "   - Heroku"
echo "   - DigitalOcean"
echo "   - See README.md for details"
echo ""

read -p "Choose an option (1-4) or press Enter to see guides: " choice

case $choice in
  1)
    echo ""
    echo "📖 Railway.app Deployment Steps:"
    echo "1. Go to https://railway.app and sign up"
    echo "2. Create new project → Deploy from GitHub"
    echo "3. Add PostgreSQL database (New → Database → PostgreSQL)"
    echo "4. Connect your GitHub repo"
    echo "5. Railway auto-deploys! ✨"
    echo ""
    echo "Need to push to GitHub first?"
    read -p "Initialize git and push? (y/n): " git_choice
    if [ "$git_choice" = "y" ]; then
      git init
      git add .
      git commit -m "Migrate to PostgreSQL"
      echo "Now create a GitHub repo and run:"
      echo "  git remote add origin YOUR_GITHUB_URL"
      echo "  git push -u origin main"
    fi
    ;;
  2)
    echo ""
    echo "🐳 Starting Docker deployment..."
    if command -v docker-compose &> /dev/null; then
      docker-compose up -d
      echo "✅ Server starting! Check status: docker-compose logs -f"
    else
      echo "❌ Docker not found. Please install Docker Desktop."
      echo "Visit: https://docs.docker.com/desktop/install/windows-install/"
    fi
    ;;
  3)
    echo ""
    echo "💻 Manual PostgreSQL Setup:"
    echo ""
    echo "1. Install PostgreSQL:"
    echo "   sudo apt install postgresql postgresql-contrib"
    echo ""
    echo "2. Start PostgreSQL:"
    echo "   sudo service postgresql start"
    echo ""
    echo "3. Create database:"
    echo "   sudo -u postgres psql"
    echo "   Then run:"
    echo "   CREATE DATABASE flashcards_db;"
    echo "   CREATE USER flashcard_user WITH PASSWORD 'flashcard_password';"
    echo "   GRANT ALL PRIVILEGES ON DATABASE flashcards_db TO flashcard_user;"
    echo "   \\q"
    echo ""
    echo "4. Migrate data:"
    echo "   npm run migrate"
    echo ""
    echo "5. Start server:"
    echo "   npm start"
    ;;
  4)
    echo ""
    echo "☁️  See README.md for detailed guides on:"
    echo "   - Render.com"
    echo "   - Heroku"
    echo "   - DigitalOcean"
    echo "   - Other platforms"
    ;;
  *)
    echo ""
    echo "📚 Check these guides:"
    echo "   - QUICKSTART.md - Quick deployment guide"
    echo "   - README.md - Complete documentation"
    ;;
esac

echo ""
echo "────────────────────────────────────────────────"
echo "Need help? Check:"
echo "  📄 QUICKSTART.md"
echo "  📄 README.md"
echo "────────────────────────────────────────────────"
