const express = require('express');
const sql = require('mssql');
const app = express();
const dbConfig = require('./dbConfig')
app.get('/', (req, res) => {
res.send('Welcome to the Book Category API');
});
app.get('/categories', (req, res) => {
res.json([
{ id: 1, name: 'Fiction' },
{ id: 2, name: 'Non-Fiction' },
{ id: 3, name: 'Biography' }
]);
});
app.get('/about/:id', (req, res) => {
    res.send("Hi I am Darren. I am a Male Human being.")
})
app.get('/authors', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request().query('SELECT AuthorID, Name FROM Author');
    res.status(200).json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});
app.get('/authors/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid author ID' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection
      .request()
      .input('AuthorID', sql.Int, id)
      .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @AuthorID');

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Author not found' });
    }

    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});
app.use(express.json());

app.post('/authors', async (req, res) => {
  const { id, name } = req.body;

  if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
    return res.status(400).json({ error: 'Valid numeric id is required' });
  }

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection
      .request()
      .input('AuthorID', sql.Int, Number(id))
      .input('Name', sql.NVarChar, name.trim())
      .query(`
        INSERT INTO Author (AuthorID, Name)
        OUTPUT INSERTED.AuthorID AS id, INSERTED.Name AS name
        VALUES (@AuthorID, @Name)
      `);

    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error', details: err.message });
  } finally {
    if (connection) await connection.close();
  }
});
app.put('/authors/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid author ID' });
  }

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection
      .request()
      .input('AuthorID', sql.Int, id)
      .input('Name', sql.NVarChar, name.trim())
      .query(`
        UPDATE Author
        SET Name = @Name
        OUTPUT INSERTED.AuthorID AS id, INSERTED.Name AS Name
        WHERE AuthorID = @AuthorID
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Author not found' });
    }

    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error', details: err.message });
  } finally {
    if (connection) await connection.close();
  }
});
app.delete('/authors/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid author ID' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection
      .request()
      .input('AuthorID', sql.Int, id)
      .query(`
        DELETE FROM Author
        WHERE AuthorID = @AuthorID
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Author not found' });
    }

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error', details: err.message });
  } finally {
    if (connection) await connection.close();
  }
});
app.listen(3000, () => {
console.log('Listening on port 3000');
});
