const express = require('express');
const cors = require('cors');
const db = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

console.log('Connected to PostgreSQL database');

// ===== DECK ROUTES =====

// Get all decks
app.get('/api/decks', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM decks ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new deck
app.post('/api/decks', async (req, res) => {
  try {
    const { name } = req.body;
    const result = await db.query(
      'INSERT INTO decks (name) VALUES ($1) RETURNING *',
      [name]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete a deck
app.delete('/api/decks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM decks WHERE id = $1', [id]);
    res.json({ deleted: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Merge decks - copy flashcards from source to target deck
app.post('/api/decks/merge', async (req, res) => {
  try {
    const { sourceDeckId, targetDeckId } = req.body;
    
    // Get all flashcards from source deck
    const flashcardsResult = await db.query(
      'SELECT question, answer FROM flashcards WHERE deck_id = $1',
      [sourceDeckId]
    );
    
    const flashcards = flashcardsResult.rows;
    
    if (flashcards.length === 0) {
      res.json({ copied: 0, total: 0 });
      return;
    }

    // Insert each flashcard into target deck
    let insertedCount = 0;
    for (const card of flashcards) {
      try {
        await db.query(
          'INSERT INTO flashcards (deck_id, question, answer) VALUES ($1, $2, $3)',
          [targetDeckId, card.question, card.answer]
        );
        insertedCount++;
      } catch (err) {
        console.error('Error inserting flashcard:', err);
      }
    }
    
    res.json({ copied: insertedCount, total: flashcards.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== FLASHCARD ROUTES =====

// Get all flashcards for a deck
app.get('/api/decks/:deckId/flashcards', async (req, res) => {
  try {
    const { deckId } = req.params;
    const result = await db.query(
      'SELECT * FROM flashcards WHERE deck_id = $1 ORDER BY created_at DESC',
      [deckId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all flashcards across all decks
app.get('/api/flashcards/all', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM flashcards ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get flashcard count for a deck
app.get('/api/decks/:deckId/count', async (req, res) => {
  try {
    const { deckId } = req.params;
    const result = await db.query(
      'SELECT COUNT(*) as count FROM flashcards WHERE deck_id = $1',
      [deckId]
    );
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get matching high score for a deck
app.get('/api/decks/:deckId/matching-high-score', async (req, res) => {
  try {
    const { deckId } = req.params;
    const result = await db.query(
      'SELECT high_score FROM matching_high_scores WHERE deck_id = $1',
      [deckId]
    );

    if (result.rows.length === 0) {
      await db.query(
        'INSERT INTO matching_high_scores (deck_id, high_score) VALUES ($1, $2)',
        [deckId, 0]
      );
      res.json({ highScore: 0 });
    } else {
      res.json({ highScore: result.rows[0].high_score });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update matching high score for a deck (only if higher)
app.patch('/api/decks/:deckId/matching-high-score', async (req, res) => {
  try {
    const { deckId } = req.params;
    const { score } = req.body;

    if (typeof score !== 'number' || score < 0) {
      res.status(400).json({ error: 'Invalid score' });
      return;
    }

    // Insert or update with ON CONFLICT
    await db.query(
      `INSERT INTO matching_high_scores (deck_id, high_score, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (deck_id) 
       DO UPDATE SET 
         high_score = CASE 
           WHEN $2 > matching_high_scores.high_score THEN $2 
           ELSE matching_high_scores.high_score 
         END,
         updated_at = CASE 
           WHEN $2 > matching_high_scores.high_score THEN CURRENT_TIMESTAMP 
           ELSE matching_high_scores.updated_at 
         END`,
      [deckId, score]
    );

    const result = await db.query(
      'SELECT high_score FROM matching_high_scores WHERE deck_id = $1',
      [deckId]
    );
    
    res.json({ highScore: result.rows[0].high_score });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new flashcard
app.post('/api/decks/:deckId/flashcards', async (req, res) => {
  try {
    const { deckId } = req.params;
    const { question, answer } = req.body;
    
    const result = await db.query(
      'INSERT INTO flashcards (deck_id, question, answer) VALUES ($1, $2, $3) RETURNING *',
      [deckId, question, answer]
    );
    
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update a flashcard
app.put('/api/flashcards/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { question, answer } = req.body;
    
    const result = await db.query(
      'UPDATE flashcards SET question = $1, answer = $2 WHERE id = $3 RETURNING *',
      [question, answer, id]
    );
    
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle flashcard enabled status for quizzes
app.patch('/api/flashcards/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await db.query(
      'UPDATE flashcards SET enabled = CASE WHEN enabled = 1 THEN 0 ELSE 1 END WHERE id = $1 RETURNING *',
      [id]
    );
    
    res.json({ id: parseInt(id), enabled: result.rows[0].enabled });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Enable all flashcards in a deck
app.patch('/api/decks/:deckId/enable-all', async (req, res) => {
  try {
    const { deckId } = req.params;
    
    const result = await db.query(
      'UPDATE flashcards SET enabled = 1 WHERE deck_id = $1',
      [deckId]
    );
    
    res.json({ updated: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a flashcard
app.delete('/api/flashcards/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM flashcards WHERE id = $1', [id]);
    res.json({ deleted: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server
const HOST = '0.0.0.0'; // Listen on all network interfaces
app.listen(PORT, HOST, () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`Access from other devices using your IP address`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  try {
    await db.pool.end();
    console.log('Database connection closed');
    process.exit(0);
  } catch (err) {
    console.error('Error closing database:', err);
    process.exit(1);
  }
});
