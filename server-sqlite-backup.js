const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
const dbPath = path.join(__dirname, 'flashcards.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize database tables
function initializeDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS decks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) console.error('Error creating decks table:', err);
    });

    db.run(`
      CREATE TABLE IF NOT EXISTS flashcards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        deck_id INTEGER NOT NULL,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        enabled INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (deck_id) REFERENCES decks (id) ON DELETE CASCADE
      )
    `, (err) => {
      if (err) console.error('Error creating flashcards table:', err);
    });

    db.run(`
      CREATE TABLE IF NOT EXISTS matching_high_scores (
        deck_id INTEGER PRIMARY KEY,
        high_score INTEGER DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (deck_id) REFERENCES decks (id) ON DELETE CASCADE
      )
    `, (err) => {
      if (err) console.error('Error creating matching_high_scores table:', err);
    });

    // Add enabled column to existing flashcards table if it doesn't exist
    db.all("PRAGMA table_info(flashcards)", (err, columns) => {
      if (columns && !columns.find(col => col.name === 'enabled')) {
        db.run('ALTER TABLE flashcards ADD COLUMN enabled INTEGER DEFAULT 1', (err) => {
          if (err) console.error('Error adding enabled column:', err);
        });
      }
    });

    // Create default deck if it doesn't exist
    db.run('INSERT OR IGNORE INTO decks (name) VALUES (?)', ['default'], (err) => {
      if (err) console.error('Error creating default deck:', err);
      else console.log('Database initialized successfully');
    });
  });
}

// ===== DECK ROUTES =====

// Get all decks
app.get('/api/decks', (req, res) => {
  db.all('SELECT * FROM decks ORDER BY name', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

// Create a new deck
app.post('/api/decks', (req, res) => {
  const { name } = req.body;
  db.run('INSERT INTO decks (name) VALUES (?)', [name], function(err) {
    if (err) {
      res.status(400).json({ error: err.message });
    } else {
      res.json({ id: this.lastID, name });
    }
  });
});

// Delete a deck
app.delete('/api/decks/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM decks WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ deleted: this.changes });
    }
  });
});

// Merge decks - copy flashcards from source to target deck
app.post('/api/decks/merge', (req, res) => {
  const { sourceDeckId, targetDeckId } = req.body;
  
  // Get all flashcards from source deck
  db.all('SELECT question, answer FROM flashcards WHERE deck_id = ?', [sourceDeckId], (err, flashcards) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    // Insert each flashcard into target deck sequentially
    let insertedCount = 0;
    let processedCount = 0;
    
    if (flashcards.length === 0) {
      res.json({ copied: 0, total: 0 });
      return;
    }

    db.serialize(() => {
      flashcards.forEach((card) => {
        db.run(
          'INSERT INTO flashcards (deck_id, question, answer) VALUES (?, ?, ?)',
          [targetDeckId, card.question, card.answer],
          function(err) {
            processedCount++;
            if (!err) insertedCount++;
            
            // Send response after all inserts are done
            if (processedCount === flashcards.length) {
              res.json({ copied: insertedCount, total: flashcards.length });
            }
          }
        );
      });
    });
  });
});

// ===== FLASHCARD ROUTES =====

// Get all flashcards for a deck
app.get('/api/decks/:deckId/flashcards', (req, res) => {
  const { deckId } = req.params;
  db.all('SELECT * FROM flashcards WHERE deck_id = ? ORDER BY created_at DESC', [deckId], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

// Get all flashcards across all decks
app.get('/api/flashcards/all', (req, res) => {
  db.all('SELECT * FROM flashcards ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

// Get flashcard count for a deck
app.get('/api/decks/:deckId/count', (req, res) => {
  const { deckId } = req.params;
  db.get('SELECT COUNT(*) as count FROM flashcards WHERE deck_id = ?', [deckId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ count: row.count });
    }
  });
});

// Get matching high score for a deck
app.get('/api/decks/:deckId/matching-high-score', (req, res) => {
  const { deckId } = req.params;

  db.get('SELECT high_score FROM matching_high_scores WHERE deck_id = ?', [deckId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    if (!row) {
      db.run('INSERT INTO matching_high_scores (deck_id, high_score) VALUES (?, 0)', [deckId, 0], (insertErr) => {
        if (insertErr) {
          res.status(500).json({ error: insertErr.message });
        } else {
          res.json({ highScore: 0 });
        }
      });
    } else {
      res.json({ highScore: row.high_score });
    }
  });
});

// Update matching high score for a deck (only if higher)
app.patch('/api/decks/:deckId/matching-high-score', (req, res) => {
  const { deckId } = req.params;
  const { score } = req.body;

  if (typeof score !== 'number' || score < 0) {
    res.status(400).json({ error: 'Invalid score' });
    return;
  }

  const query = `
    INSERT INTO matching_high_scores (deck_id, high_score)
    VALUES (?, ?)
    ON CONFLICT(deck_id) DO UPDATE SET
      high_score = CASE WHEN excluded.high_score > matching_high_scores.high_score THEN excluded.high_score ELSE matching_high_scores.high_score END,
      updated_at = CASE WHEN excluded.high_score > matching_high_scores.high_score THEN CURRENT_TIMESTAMP ELSE matching_high_scores.updated_at END
  `;

  db.run(query, [deckId, score], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    db.get('SELECT high_score FROM matching_high_scores WHERE deck_id = ?', [deckId], (selectErr, row) => {
      if (selectErr) {
        res.status(500).json({ error: selectErr.message });
      } else {
        res.json({ highScore: row ? row.high_score : score });
      }
    });
  });
});

// Create a new flashcard
app.post('/api/decks/:deckId/flashcards', (req, res) => {
  const { deckId } = req.params;
  const { question, answer } = req.body;
  
  db.run(
    'INSERT INTO flashcards (deck_id, question, answer) VALUES (?, ?, ?)',
    [deckId, question, answer],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ id: this.lastID, deck_id: parseInt(deckId), question, answer });
      }
    }
  );
});

// Update a flashcard
app.put('/api/flashcards/:id', (req, res) => {
  const { id } = req.params;
  const { question, answer } = req.body;
  
  db.run(
    'UPDATE flashcards SET question = ?, answer = ? WHERE id = ?',
    [question, answer, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ id: parseInt(id), question, answer, updated: this.changes });
      }
    }
  );
});

// Toggle flashcard enabled status for quizzes
app.patch('/api/flashcards/:id/toggle', (req, res) => {
  const { id } = req.params;
  
  db.run(
    'UPDATE flashcards SET enabled = CASE WHEN enabled = 1 THEN 0 ELSE 1 END WHERE id = ?',
    [id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        // Get the updated enabled status
        db.get('SELECT enabled FROM flashcards WHERE id = ?', [id], (err, row) => {
          if (err) {
            res.status(500).json({ error: err.message });
          } else {
            res.json({ id: parseInt(id), enabled: row.enabled });
          }
        });
      }
    }
  );
});

// Enable all flashcards in a deck
app.patch('/api/decks/:deckId/enable-all', (req, res) => {
  const { deckId } = req.params;
  
  db.run(
    'UPDATE flashcards SET enabled = 1 WHERE deck_id = ?',
    [deckId],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ updated: this.changes });
      }
    }
  );
});

// Delete a flashcard
app.delete('/api/flashcards/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM flashcards WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ deleted: this.changes });
    }
  });
});

// Start server
const HOST = '0.0.0.0'; // Listen on all network interfaces
app.listen(PORT, HOST, () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`Access from other devices using your IP address`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database closed');
    }
    process.exit(0);
  });
});
