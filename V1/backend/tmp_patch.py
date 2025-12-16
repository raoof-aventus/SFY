from pathlib import Path
path = Path('src/routes/orders.routes.js')
text = path.read_text()
old = "      res.json({       ...sanitizeOrder(details.order),       order_items: details.items,     });"
if old not in text:
    raise SystemExit('target not found')
new = "      const sanitized = sanitizeOrder(details.order, { payments: details.payments });\n      res.json({\n        ...sanitized,\n        order_items: details.items,\n      });"
path.write_text(text.replace(old, new, 1))
