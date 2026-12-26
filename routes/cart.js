const router = require('express').Router();
const db = require('../db');
const { auth } = require('../middleware');

router.post('/cart', auth, async (req, res) => {
  try {
    const { product_id, quantity } = req.body || {};
    const qty = Number(quantity);
    if (!product_id || !Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ error: 'product_id and quantity are required' });
    }
    await db.query(
      'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE quantity = quantity + ?',
      [req.user.id, product_id, qty, qty]
    );
    res.status(201).json({ message: 'Added to cart' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/cart', auth, async (req, res) => {
  try {
    const [items] = await db.query(
      `SELECT p.id AS product_id, p.name, p.price, c.quantity,
              p.price * c.quantity AS subtotal
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?`,
      [req.user.id]
    );
    const total = items.reduce((sum, item) => sum + Number(item.subtotal), 0);
    res.json({ items, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;