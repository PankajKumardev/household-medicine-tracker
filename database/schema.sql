PRAGMA foreign_keys = ON;

-- One household user. Medicines point at this row.
CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL
);

-- Lookup table used by the medicine form and by JOIN queries.
CREATE TABLE IF NOT EXISTS categories (
  category_id INTEGER PRIMARY KEY,
  category_name TEXT UNIQUE NOT NULL
);

-- One user has many medicines. One category has many medicines.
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


CREATE TRIGGER IF NOT EXISTS log_quantity_change
AFTER UPDATE OF quantity ON medicines
FOR EACH ROW
WHEN OLD.quantity <> NEW.quantity
BEGIN
  INSERT INTO medicine_log (medicine_id, old_quantity, new_quantity)
  VALUES (NEW.medicine_id, OLD.quantity, NEW.quantity);
END;
