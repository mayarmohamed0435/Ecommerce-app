require('dotenv').config();
const express = require('express');
const db = require('./db');

const app = express();
app.use(express.json());

app.get('/', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ message: 'Server and database are working' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use(require('./routes/auth'));
app.use(require('./routes/products'));
app.use(require('./routes/cart'));
app.use(require('./routes/orders'));

app.listen(3000, () => console.log('http://localhost:3000'));