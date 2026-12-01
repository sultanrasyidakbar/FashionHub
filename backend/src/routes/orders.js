const router = require('express').Router();
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap } = require('../middleware/error');

router.get('/', authenticate, authorize('user'), wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT o.id, o.total_amount, o.created_at,
      COALESCE(
        json_agg(json_build_object(
          'product_id', oi.product_id,
          'product_name', oi.product_name,
          'unit_price', oi.unit_price,
          'quantity', oi.quantity,
          'subtotal', oi.unit_price * oi.quantity
        ) ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL),
        '[]'::json
      ) AS items
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    WHERE o.user_id = $1
    GROUP BY o.id
    ORDER BY o.created_at DESC, o.id DESC`,
    [req.user.id],
  );
  res.json({ success: true, message: 'OK', data: rows });
}));

module.exports = router;
