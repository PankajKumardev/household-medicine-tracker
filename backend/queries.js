const db = require("./db");

function getMedicines({ search, categoryId = null, status, sort } = {}) {
  // Escape LIKE wildcards so a search for "%" finds an actual percent sign.
  const pattern = search ? "%" + search.replace(/[\\%_]/g, "\\$&") + "%" : null;
  const expiryFilter = status || "all";
  const newestFirst = sort === "expiry_desc" ? 1 : 0;

  return db.prepare(`
    SELECT m.medicine_id, m.user_id, m.category_id, m.name,
      c.category_name, m.quantity, m.expiry_date,
      CASE
        WHEN date(m.expiry_date) < date('now', 'localtime') THEN 'expired'
        WHEN date(m.expiry_date) <= date('now', 'localtime', '+30 days') THEN 'expiring_soon'
        ELSE 'safe'
      END AS status
    FROM medicines m
    JOIN categories c ON c.category_id = m.category_id
    WHERE (? IS NULL OR m.name LIKE ? ESCAPE '\\')
      AND (? IS NULL OR m.category_id = ?)
      AND (? = 'all' OR (date(m.expiry_date) IS NOT NULL AND status = ?))
    ORDER BY
      CASE WHEN ? = 1 THEN m.expiry_date END DESC,
      CASE WHEN ? = 0 THEN m.expiry_date END ASC,
      m.name COLLATE NOCASE ASC
  `).all(pattern, pattern, categoryId, categoryId, expiryFilter, expiryFilter, newestFirst, newestFirst);
}

function getMedicineById(id) {
  return db.prepare(`
    SELECT
      m.medicine_id,
      m.user_id,
      m.category_id,
      m.name,
      c.category_name,
      m.quantity,
      m.expiry_date,
      CASE
        WHEN date(m.expiry_date) < date('now', 'localtime') THEN 'expired'
        WHEN date(m.expiry_date) <= date('now', 'localtime', '+30 days') THEN 'expiring_soon'
        ELSE 'safe'
      END AS status
    FROM medicines m
    JOIN categories c ON c.category_id = m.category_id
    WHERE m.medicine_id = ?
  `).get(id);
}

function medicineExists(id) {
  return Boolean(db.prepare("SELECT medicine_id FROM medicines WHERE medicine_id = ?").get(id));
}

function categoryExists(id) {
  return Boolean(db.prepare("SELECT category_id FROM categories WHERE category_id = ?").get(id));
}

function addMedicine({ categoryId, name, quantity, expiryDate }) {
  const result = db.prepare(`
    INSERT INTO medicines (user_id, category_id, name, quantity, expiry_date)
    VALUES (1, ?, ?, ?, ?)
  `).run(categoryId, name, quantity, expiryDate);

  return getMedicineById(result.lastInsertRowid);
}

function updateMedicine(id, { categoryId, name, quantity, expiryDate }) {
  db.prepare(`
    UPDATE medicines
    SET category_id = ?, name = ?, quantity = ?, expiry_date = ?
    WHERE medicine_id = ?
  `).run(categoryId, name, quantity, expiryDate, id);

  return getMedicineById(id);
}

function deleteMedicine(id) {
  const result = db.prepare("DELETE FROM medicines WHERE medicine_id = ?").run(id);
  return result.changes > 0;
}

function getCategories() {
  return db.prepare(`
    SELECT category_id, category_name
    FROM categories
    ORDER BY category_id
  `).all();
}

function getDashboard() {
  const counts = db.prepare(`
    SELECT
      COUNT(*) AS totalMedicines,
      COUNT(*) FILTER (
        WHERE date(m.expiry_date) < date('now', 'localtime')
      ) AS expiredMedicines,
      COUNT(*) FILTER (
        WHERE date(m.expiry_date)
          BETWEEN date('now', 'localtime') AND date('now', 'localtime', '+30 days')
      ) AS expiringSoon
    FROM medicines m
  `).get();

  const attention = db.prepare(`
    SELECT
      m.medicine_id,
      m.name,
      m.expiry_date,
      CASE
        WHEN date(m.expiry_date) < date('now', 'localtime') THEN 'expired'
        ELSE 'expiring_soon'
      END AS status
    FROM medicines m
    WHERE date(m.expiry_date) <= date('now', 'localtime', '+30 days')
    ORDER BY m.expiry_date, m.name COLLATE NOCASE
  `).all();

  return { ...counts, attention };
}

function getCategoryReport() {
  return db.prepare(`
    SELECT c.category_name, COUNT(m.medicine_id) AS total_medicines
    FROM medicines m
    INNER JOIN categories c ON c.category_id = m.category_id
    GROUP BY c.category_id, c.category_name
    ORDER BY c.category_name
  `).all();
}

function getLogs() {
  return db.prepare(`
    SELECT
      l.log_id,
      l.medicine_id,
      m.name AS medicine_name,
      l.old_quantity,
      l.new_quantity,
      l.changed_at
    FROM medicine_log l
    INNER JOIN medicines m ON m.medicine_id = l.medicine_id
    ORDER BY l.log_id DESC
  `).all();
}

function foreignKeySetting() {
  return db.pragma("foreign_keys", { simple: true });
}

module.exports = {
  getMedicines,
  medicineExists,
  categoryExists,
  addMedicine,
  updateMedicine,
  deleteMedicine,
  getCategories,
  getDashboard,
  getCategoryReport,
  getLogs,
  foreignKeySetting,
};
