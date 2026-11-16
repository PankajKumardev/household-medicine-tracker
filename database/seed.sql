-- Default data for a first-time database.
-- backend/db.js runs this file only when the users table is empty,
-- so a restart does not duplicate or overwrite saved medicines.
-- Expiry dates are calculated from today, so the sample always contains
-- expired, expiring-soon, and safe medicines.

INSERT INTO users (user_id, name, email)
VALUES (1, 'Demo User', 'demo@example.com');

INSERT INTO categories (category_id, category_name) VALUES
  (1, 'Tablet'),
  (2, 'Syrup'),
  (3, 'Capsule'),
  (4, 'Cream'),
  (5, 'Other');

INSERT INTO medicines (user_id, category_id, name, quantity, expiry_date) VALUES
  (1, 1, 'Paracetamol 500 mg', 24, date('now', 'localtime', '-45 days')),
  (1, 2, 'Benadryl Cough Syrup', 1, date('now', 'localtime', '-12 days')),
  (1, 4, 'Betadine Ointment', 1, date('now', 'localtime', '-3 days')),
  (1, 1, 'Cetirizine 10 mg', 10, date('now', 'localtime', '+6 days')),
  (1, 3, 'Amoxicillin 500 mg', 21, date('now', 'localtime', '+15 days')),
  (1, 5, 'ORS', 8, date('now', 'localtime', '+0 days')),
  (1, 2, 'Digene Gel', 1, date('now', 'localtime', '+30 days')),
  (1, 1, 'Vitamin C 500 mg', 30, date('now', 'localtime', '+120 days')),
  (1, 4, 'Calamine Lotion', 2, date('now', 'localtime', '+200 days')),
  (1, 3, 'Vitamin D3', 12, date('now', 'localtime', '+75 days'));
