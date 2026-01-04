const { pool } = require('./db');
const fs = require('fs');
const path = require('path');

async function migrateData() {
  const client = await pool.connect();
  
  try {
    console.log('Starting database migration...');
    
    // Create tables
    await client.query('BEGIN');
    
    console.log('Creating tables...');
    
    // Create decks table
    await client.query(`
      CREATE TABLE IF NOT EXISTS decks (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Create flashcards table
    await client.query(`
      CREATE TABLE IF NOT EXISTS flashcards (
        id SERIAL PRIMARY KEY,
        deck_id INTEGER NOT NULL,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        enabled INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (deck_id) REFERENCES decks (id) ON DELETE CASCADE
      )
    `);
    
    // Create matching_high_scores table
    await client.query(`
      CREATE TABLE IF NOT EXISTS matching_high_scores (
        deck_id INTEGER PRIMARY KEY,
        high_score INTEGER DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (deck_id) REFERENCES decks (id) ON DELETE CASCADE
      )
    `);
    
    console.log('Tables created successfully');
    
    // Read exported data
    const dataPath = path.join(__dirname, 'flashcards-export.json');
    
    if (!fs.existsSync(dataPath)) {
      console.log('No export file found. Skipping data migration.');
      await client.query('COMMIT');
      return;
    }
    
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Map old IDs to new IDs for decks
    const deckIdMap = new Map();
    
    // Insert decks
    console.log(`Migrating ${data.decks.length} decks...`);
    for (const deck of data.decks) {
      const result = await client.query(
        'INSERT INTO decks (name, created_at) VALUES ($1, $2) RETURNING id',
        [deck.name, deck.created_at]
      );
      deckIdMap.set(deck.id, result.rows[0].id);
    }
    console.log('Decks migrated successfully');
    
    // Insert flashcards
    console.log(`Migrating ${data.flashcards.length} flashcards...`);
    let skippedFlashcards = 0;
    for (const card of data.flashcards) {
      const newDeckId = deckIdMap.get(card.deck_id);
      if (newDeckId === undefined) {
        console.log(`Skipping flashcard ${card.id} - deck ${card.deck_id} not found`);
        skippedFlashcards++;
        continue;
      }
      await client.query(
        'INSERT INTO flashcards (deck_id, question, answer, enabled, created_at) VALUES ($1, $2, $3, $4, $5)',
        [newDeckId, card.question, card.answer, card.enabled || 1, card.created_at]
      );
    }
    console.log(`Flashcards migrated successfully (${skippedFlashcards} skipped due to missing decks)`);
    
    // Insert matching high scores
    console.log(`Migrating ${data.matching_high_scores.length} matching high scores...`);
    let skippedScores = 0;
    for (const score of data.matching_high_scores) {
      const newDeckId = deckIdMap.get(score.deck_id);
      if (newDeckId === undefined) {
        console.log(`Skipping high score for deck ${score.deck_id} - deck not found`);
        skippedScores++;
        continue;
      }
      await client.query(
        'INSERT INTO matching_high_scores (deck_id, high_score, updated_at) VALUES ($1, $2, $3)',
        [newDeckId, score.high_score, score.updated_at]
      );
    }
    console.log(`Matching high scores migrated successfully (${skippedScores} skipped due to missing decks)`);
    
    await client.query('COMMIT');
    console.log('\nMigration completed successfully!');
    console.log(`Total: ${data.decks.length} decks, ${data.flashcards.length} flashcards, ${data.matching_high_scores.length} high scores`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run migration if called directly
if (require.main === module) {
  migrateData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { migrateData };
