const router = require('express').Router();
const db = require('../db');
const { adminOnly } = require('../middleware');

router.get('/products', async (req, res) => {
  try {
    const [products] = await db.query('SELECT * FROM products');
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/products', adminOnly, async (req, res) => {
  try {
    const { name, description, price, stock } = req.body || {};
    if (!name || !(Number(price) > 0)) {
      return res.status(400).json({ error: 'Name and price are required' });
    }
    const [result] = await db.query(
      'INSERT INTO products (name, description, price, stock) VALUES (?, ?, ?, ?)',
      [name, description || '', price, stock || 0]
    );
    res.status(201).json({ message: 'Product added', productId: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/products/:id', adminOnly, async (req, res) => {
  try {
    const { name, description, price, stock } = req.body || {};
    if (!name || !(Number(price) > 0)) {
      return res.status(400).json({ error: 'Name and price are required' });
    }
    const [result] = await db.query(
      'UPDATE products SET name = ?, description = ?, price = ?, stock = ? WHERE id = ?',
      [name, description || '', price, stock || 0, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/products/:id', adminOnly, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product deleted' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Product is part of an order, cannot delete' });
    }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;