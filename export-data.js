const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'flashcards.db');
const db = new sqlite3.Database(dbPath);

const exportData = () => {
  const data = {
    decks: [],
    flashcards: [],
    matching_high_scores: []
  };

  db.serialize(() => {
    // Export decks
    db.all('SELECT * FROM decks', [], (err, rows) => {
      if (err) {
        console.error('Error exporting decks:', err);
        return;
      }
      data.decks = rows;
      console.log(`Exported ${rows.length} decks`);

      // Export flashcards
      db.all('SELECT * FROM flashcards', [], (err, rows) => {
        if (err) {
          console.error('Error exporting flashcards:', err);
          return;
        }
        data.flashcards = rows;
        console.log(`Exported ${rows.length} flashcards`);

        // Export matching high scores
        db.all('SELECT * FROM matching_high_scores', [], (err, rows) => {
          if (err) {
            console.error('Error exporting matching_high_scores:', err);
            return;
          }
          data.matching_high_scores = rows;
          console.log(`Exported ${rows.length} matching high scores`);

          // Save to JSON file
          const outputPath = path.join(__dirname, 'flashcards-export.json');
          fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
          console.log(`\nData exported successfully to ${outputPath}`);
          
          db.close();
        });
      });
    });
  });
};

exportData();
