-- Example SQL for the viva.
-- These statements use the real Household Medicine Expiry Tracker schema.
-- Run them after the backend has created the database:
--
--   sqlite3 backend/data/medicines.db < database/queries.sql
--
-- Read-only examples run first and show live rows.
-- The last section changes data inside a transaction and then ROLLBACKs,
-- so the database is left as it was.

PRAGMA foreign_keys = ON;

.headers on
.mode column

-- 1. CREATE TABLE
-- The real tables are created from database/schema.sql.
-- Running the same CREATE TABLE IF NOT EXISTS statements here is safe:
-- SQLite keeps the existing tables and does not delete their rows.

CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  category_id INTEGER PRIMARY KEY,
  category_name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS medicines (
  medicine_id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  expiry_date TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT,
  FOREIGN KEY (category_id) REFERENCES categories (category_id) ON DELETE RESTRICT,
  CHECK (quantity >= 0)
);

CREATE TABLE IF NOT EXISTS medicine_log (
  log_id INTEGER PRIMARY KEY,
  medicine_id INTEGER NOT NULL,
  old_quantity INTEGER,
  new_quantity INTEGER,
  changed_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (medicine_id) REFERENCES medicines (medicine_id) ON DELETE CASCADE
);

-- 2. SELECT
-- Read every medicine id, name, quantity, and expiry date.

SELECT medicine_id, name, quantity, expiry_date
FROM medicines
ORDER BY medicine_id;

-- 3. WHERE
-- Keep only medicines that are already expired.
-- date('now', 'localtime') is today's date on this computer.

SELECT name, expiry_date
FROM medicines
WHERE date(expiry_date) < date('now', 'localtime')
ORDER BY expiry_date;

-- 4. LIKE
-- Find medicines whose name contains the letters "vit".
-- The percent signs mean "any characters before or after".

SELECT name, quantity
FROM medicines
WHERE name LIKE '%vit%' COLLATE NOCASE
ORDER BY name;

-- 5. ORDER BY
-- List medicines with the soonest expiry date first.

SELECT name, expiry_date
FROM medicines
ORDER BY expiry_date ASC, name COLLATE NOCASE ASC;

-- 6. AND / OR
-- Expiring soon means the date is today or later, AND not more than 30 days away.
-- The OR form below is another way to say "expired or expiring soon".

SELECT name, expiry_date
FROM medicines
WHERE date(expiry_date) >= date('now', 'localtime')
  AND date(expiry_date) <= date('now', 'localtime', '+30 days')
ORDER BY expiry_date;

SELECT name, expiry_date
FROM medicines
WHERE date(expiry_date) < date('now', 'localtime')
   OR (
     date(expiry_date) >= date('now', 'localtime')
     AND date(expiry_date) <= date('now', 'localtime', '+30 days')
   )
ORDER BY expiry_date;

-- 7. INNER JOIN
-- Attach the category name to each medicine.
-- INNER JOIN keeps only medicines that have a matching category row.
-- The same join is used by GET /api/medicines.

SELECT
  m.name,
  c.category_name,
  m.quantity,
  m.expiry_date
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id
ORDER BY m.expiry_date;

-- 8. COUNT()
-- Dashboard totals. SUM(CASE ...) counts rows that match each date rule.

SELECT
  COUNT(*) AS total_medicines,
  SUM(CASE
    WHEN date(expiry_date) < date('now', 'localtime') THEN 1
    ELSE 0
  END) AS expired_medicines,
  SUM(CASE
    WHEN date(expiry_date) >= date('now', 'localtime')
     AND date(expiry_date) <= date('now', 'localtime', '+30 days') THEN 1
    ELSE 0
  END) AS expiring_soon
FROM medicines;

-- 9. MIN() and MAX()
-- Earliest and latest expiry date stored in the cabinet.

SELECT
  MIN(expiry_date) AS earliest_expiry,
  MAX(expiry_date) AS latest_expiry
FROM medicines;

-- 10. GROUP BY
-- How many medicines sit in each category.
-- This is the query behind GET /api/reports/categories.

SELECT
  c.category_name,
  COUNT(m.medicine_id) AS total_medicines
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id
GROUP BY c.category_id, c.category_name
ORDER BY c.category_name;

-- 11. HAVING
-- HAVING filters groups after GROUP BY.
-- WHERE would filter individual rows before they are counted.
-- This keeps categories that contain more than one medicine.

SELECT
  c.category_name,
  COUNT(m.medicine_id) AS total_medicines
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id
GROUP BY c.category_id, c.category_name
HAVING COUNT(m.medicine_id) > 1
ORDER BY total_medicines DESC;

-- 12. Subquery
-- The inner query finds the category_id with the most medicines.
-- The outer query lists medicines that belong to that category.

SELECT
  m.name,
  c.category_name,
  m.quantity
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id
WHERE m.category_id = (
  SELECT category_id
  FROM medicines
  GROUP BY category_id
  ORDER BY COUNT(*) DESC, category_id ASC
  LIMIT 1
)
ORDER BY m.name;

-- 13. EXISTS
-- A category is returned when at least one medicine row points at it.
-- EXISTS is true or false. It does not need to return the medicine columns.

SELECT c.category_name
FROM categories c
WHERE EXISTS (
  SELECT 1
  FROM medicines m
  WHERE m.category_id = c.category_id
)
ORDER BY c.category_name;

-- 14. UNION
-- Stack expired rows and expiring-soon rows into one result.
-- Both SELECT statements must return the same number of columns, in the same order.
-- The dashboard uses this shape for "Medicines Requiring Attention".

SELECT
  m.medicine_id,
  m.name,
  m.expiry_date,
  'expired' AS status
FROM medicines m
WHERE date(m.expiry_date) < date('now', 'localtime')
UNION
SELECT
  m.medicine_id,
  m.name,
  m.expiry_date,
  'expiring_soon' AS status
FROM medicines m
WHERE date(m.expiry_date) >= date('now', 'localtime')
  AND date(m.expiry_date) <= date('now', 'localtime', '+30 days')
ORDER BY expiry_date, name;

-- 15. JOIN for the quantity log
-- Shows rows written by the trigger. Empty until a quantity is edited.

SELECT
  l.log_id,
  l.medicine_id,
  m.name AS medicine_name,
  l.old_quantity,
  l.new_quantity,
  l.changed_at
FROM medicine_log l
INNER JOIN medicines m ON m.medicine_id = l.medicine_id
ORDER BY l.log_id DESC;

-- -----------------------------------------------------------------
-- Destructive examples
-- Everything from BEGIN to ROLLBACK is undone at the end.
-- The trigger still runs during the UPDATE, and that log row is
-- removed too, because it was inserted in the same transaction.
-- -----------------------------------------------------------------

BEGIN TRANSACTION;

-- INSERT
-- Add a temporary medicine for the demo user (user_id = 1) in Tablet (category_id = 1).

INSERT INTO medicines (user_id, category_id, name, quantity, expiry_date)
VALUES (1, 1, 'Viva Demo Tablet', 4, date('now', 'localtime', '+10 days'));

-- UPDATE
-- Change the quantity from 4 to 9.
-- The trigger log_quantity_change inserts one medicine_log row.

UPDATE medicines
SET quantity = 9
WHERE name = 'Viva Demo Tablet';

-- Trigger check
-- old_quantity should be 4 and new_quantity should be 9.

SELECT
  l.medicine_id,
  l.old_quantity,
  l.new_quantity,
  l.changed_at
FROM medicine_log l
INNER JOIN medicines m ON m.medicine_id = l.medicine_id
WHERE m.name = 'Viva Demo Tablet';

-- DELETE
-- Remove the demo medicine. ON DELETE CASCADE also removes its log row.

DELETE FROM medicines
WHERE name = 'Viva Demo Tablet';

-- Prove the demo row is gone before we undo the whole transaction.

SELECT COUNT(*) AS demo_rows_still_visible
FROM medicines
WHERE name = 'Viva Demo Tablet';

ROLLBACK;

-- After ROLLBACK, Viva Demo Tablet is not stored.
-- Sample medicines are unchanged.

SELECT COUNT(*) AS demo_rows_after_rollback
FROM medicines
WHERE name = 'Viva Demo Tablet';

-- Statements that are supposed to fail
-- Uncomment one line at a time during the viva.
-- Do not uncomment them in this file, or the script will stop on the error.
--
-- Negative quantity (CHECK):
-- INSERT INTO medicines (user_id, category_id, name, quantity, expiry_date)
-- VALUES (1, 1, 'Bad Quantity', -1, date('now', 'localtime', '+10 days'));
--
-- Unknown category (FOREIGN KEY):
-- INSERT INTO medicines (user_id, category_id, name, quantity, expiry_date)
-- VALUES (1, 999, 'Bad Category', 1, date('now', 'localtime', '+10 days'));
--
-- Delete a category that still has medicines (ON DELETE RESTRICT):
-- DELETE FROM categories WHERE category_name = 'Tablet';
