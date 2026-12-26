const router = require('express').Router();
const db = require('../db');
const { auth } = require('../middleware');

router.post('/orders', auth, async (req, res) => {
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [items] = await conn.query(
      `SELECT c.product_id, c.quantity, p.name, p.price, p.stock
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ? FOR UPDATE`,
      [req.user.id]
    );
    if (items.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'Cart is empty' });
    }
    const short = items.find(i => i.quantity > i.stock);
    if (short) {
      await conn.rollback();
      return res.status(400).json({ error: `Not enough stock for ${short.name}` });
    }

    const total = items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);
    const [order] = await conn.query(
      'INSERT INTO orders (user_id, total) VALUES (?, ?)',
      [req.user.id, total]
    );
    for (const i of items) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [order.insertId, i.product_id, i.quantity, i.price]
      );
      await conn.query(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [i.quantity, i.product_id]
      );
    }
    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);

    await conn.commit();
    res.status(201).json({ message: 'Order created', orderId: order.insertId, total });
  } catch (err) {
    if (conn) await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    if (conn) conn.release();
  }
});

router.get('/orders', auth, async (req, res) => {
  try {
    const [orders] = await db.query(
      'SELECT id, total, created_at FROM orders WHERE user_id = ? ORDER BY id DESC',
      [req.user.id]
    );
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;