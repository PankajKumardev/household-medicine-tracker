-- Run with sqlite3 after the app creates the database:
-- sqlite3 backend/data/medicines.db < database/queries.sql
.bail on
.headers on
.mode column

PRAGMA foreign_keys = ON;

-- 1. Read and sort the cabinet.
SELECT medicine_id, name, quantity, expiry_date
FROM medicines
ORDER BY expiry_date, name;

-- 2. Filter rows by name and expiry. % matches any number of characters.
SELECT name, expiry_date
FROM medicines
WHERE name LIKE '%mol%' AND date(expiry_date) < date('now', 'localtime');

-- 3. Find medicines due today through day 30, including both endpoints.
SELECT name, expiry_date
FROM medicines
WHERE date(expiry_date) BETWEEN date('now', 'localtime')
                            AND date('now', 'localtime', '+30 days')
ORDER BY expiry_date;

-- 4. Use the shared category ID to display a category name.
SELECT m.name, c.category_name, m.quantity
FROM medicines AS m
JOIN categories AS c ON c.category_id = m.category_id
ORDER BY m.name;

-- 5. Count rows. FILTER applies only to the count it follows.
SELECT COUNT(*) AS total,
       COUNT(*) FILTER (WHERE date(expiry_date) < date('now', 'localtime')) AS expired,
       MIN(expiry_date) AS earliest,
       MAX(expiry_date) AS latest
FROM medicines;

-- 6. Count per category. HAVING keeps groups with at least two medicines.
SELECT c.category_name, COUNT(*) AS medicine_count
FROM medicines AS m
JOIN categories AS c ON c.category_id = m.category_id
GROUP BY c.category_id, c.category_name
HAVING COUNT(*) >= 2
ORDER BY c.category_name;

-- 7. A subquery finds the ID for the Tablet category.
SELECT name
FROM medicines
WHERE category_id = (SELECT category_id FROM categories WHERE category_name = 'Tablet');

-- 8. EXISTS asks whether a matching medicine is present.
SELECT c.category_name
FROM categories AS c
WHERE EXISTS (SELECT 1 FROM medicines AS m WHERE m.category_id = c.category_id);

-- 9. UNION combines out-of-stock and expired medicine names.
SELECT name FROM medicines WHERE quantity = 0
UNION
SELECT name FROM medicines WHERE date(expiry_date) < date('now', 'localtime');

-- 10. Create, update, read the trigger log, and delete in one transaction.
BEGIN;

INSERT INTO medicines (user_id, category_id, name, quantity, expiry_date)
VALUES (1, 1, 'Viva Demo Tablet', 4, date('now', 'localtime', '+10 days'));

-- Keep targeting the row we just inserted, even if a name is shared.
UPDATE medicines
SET quantity = 9
WHERE medicine_id = last_insert_rowid();

SELECT old_quantity, new_quantity, changed_at
FROM medicine_log
WHERE medicine_id = last_insert_rowid();

DELETE FROM medicines
WHERE medicine_id = last_insert_rowid();

-- Undo all changes from this demonstration.
ROLLBACK;
