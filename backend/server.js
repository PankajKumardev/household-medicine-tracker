const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
const PORT = 5000;

// 3000 is the normal Next.js address. 3001 is allowed when 3000 is already taken.
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3001",
    ],
  })
);
app.use(express.json());

const medicineSelect = `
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
  INNER JOIN categories c ON c.category_id = m.category_id
`;

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function likePattern(search) {
  const escaped = search.replace(/[\\%_]/g, (character) => `\\${character}`);
  return `%${escaped}%`;
}

function sortClause(sort) {
  if (sort === "expiry_desc") {
    return "m.expiry_date DESC, m.name COLLATE NOCASE ASC";
  }

  return "m.expiry_date ASC, m.name COLLATE NOCASE ASC";
}

function readId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

function readWholeNumber(value) {
  if (typeof value === "number" && Number.isInteger(value)) {
    return value;
  }

  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    return Number(value.trim());
  }

  return null;
}

function readMedicineInput(body) {
  const source = body || {};
  const name = typeof source.name === "string" ? source.name.trim() : "";

  if (!name) {
    return { error: "Medicine name is required." };
  }

  if (name.length > 80) {
    return { error: "Medicine name must be 80 characters or fewer." };
  }

  const categoryId = readWholeNumber(source.category_id);
  if (categoryId === null || categoryId <= 0) {
    return { error: "Invalid category ID." };
  }

  const quantity = readWholeNumber(source.quantity);
  if (quantity === null || quantity > 9999) {
    return { error: "Invalid quantity." };
  }

  if (quantity < 0) {
    return { error: "Quantity cannot be negative." };
  }

  const expiryDate = source.expiry_date;
  if (!isIsoDate(expiryDate)) {
    return { error: "Expiry date must be a valid date in YYYY-MM-DD format." };
  }

  return {
    value: {
      name,
      categoryId,
      quantity,
      expiryDate,
    },
  };
}

function getMedicineById(id) {
  return db.prepare(`${medicineSelect} WHERE m.medicine_id = ?`).get(id);
}

app.get("/api/medicines", (req, res) => {
  try {
    const conditions = [];
    const params = [];
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    if (search) {
      conditions.push("m.name LIKE ? ESCAPE '\\'");
      params.push(likePattern(search));
    }

    if (req.query.category && req.query.category !== "all") {
      const categoryId = Number(req.query.category);
      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return res.status(400).json({ error: "Invalid category ID." });
      }
      conditions.push("m.category_id = ?");
      params.push(categoryId);
    }

    const status = req.query.status;
    if (status && status !== "all") {
      if (status === "expired") {
        conditions.push("date(m.expiry_date) < date('now', 'localtime')");
      } else if (status === "expiring_soon") {
        conditions.push(
          "date(m.expiry_date) >= date('now', 'localtime') AND date(m.expiry_date) <= date('now', 'localtime', '+30 days')"
        );
      } else if (status === "safe") {
        conditions.push("date(m.expiry_date) > date('now', 'localtime', '+30 days')");
      } else {
        return res.status(400).json({ error: "Invalid status. Use expired, expiring_soon, or safe." });
      }
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const sql = `${medicineSelect} ${where} ORDER BY ${sortClause(req.query.sort)}`;
    const medicines = db.prepare(sql).all(...params);

    res.json(medicines);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.post("/api/medicines", (req, res) => {
  try {
    const parsed = readMedicineInput(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const category = db
      .prepare("SELECT category_id FROM categories WHERE category_id = ?")
      .get(parsed.value.categoryId);

    if (!category) {
      return res.status(400).json({ error: "Invalid category ID." });
    }

    const result = db
      .prepare(
        `INSERT INTO medicines (user_id, category_id, name, quantity, expiry_date)
         VALUES (1, ?, ?, ?, ?)`
      )
      .run(
        parsed.value.categoryId,
        parsed.value.name,
        parsed.value.quantity,
        parsed.value.expiryDate
      );

    const medicine = getMedicineById(Number(result.lastInsertRowid));
    res.status(201).json(medicine);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.put("/api/medicines/:id", (req, res) => {
  try {
    const id = readId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid medicine id." });
    }

    const parsed = readMedicineInput(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const existing = db.prepare("SELECT medicine_id FROM medicines WHERE medicine_id = ?").get(id);
    if (!existing) {
      return res.status(404).json({ error: "Medicine not found." });
    }

    const category = db
      .prepare("SELECT category_id FROM categories WHERE category_id = ?")
      .get(parsed.value.categoryId);

    if (!category) {
      return res.status(400).json({ error: "Invalid category ID." });
    }

    db.prepare(
      `UPDATE medicines
       SET category_id = ?, name = ?, quantity = ?, expiry_date = ?
       WHERE medicine_id = ?`
    ).run(
      parsed.value.categoryId,
      parsed.value.name,
      parsed.value.quantity,
      parsed.value.expiryDate,
      id
    );

    res.json(getMedicineById(id));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.delete("/api/medicines/:id", (req, res) => {
  try {
    const id = readId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid medicine id." });
    }

    const result = db.prepare("DELETE FROM medicines WHERE medicine_id = ?").run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: "Medicine not found." });
    }

    res.json({ message: "Medicine deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.get("/api/categories", (req, res) => {
  try {
    const categories = db
      .prepare(
        `SELECT category_id, category_name
         FROM categories
         ORDER BY category_id`
      )
      .all();

    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.get("/api/dashboard", (req, res) => {
  try {
    const counts = db
      .prepare(
        `SELECT
           COUNT(*) AS totalMedicines,
           COALESCE(SUM(CASE
             WHEN date(expiry_date) < date('now', 'localtime') THEN 1
             ELSE 0
           END), 0) AS expiredMedicines,
           COALESCE(SUM(CASE
             WHEN date(expiry_date) >= date('now', 'localtime')
              AND date(expiry_date) <= date('now', 'localtime', '+30 days') THEN 1
             ELSE 0
           END), 0) AS expiringSoon
         FROM medicines`
      )
      .get();

    // UNION stacks two compatible SELECT results into the attention list.
    const attention = db
      .prepare(
        `SELECT m.medicine_id, m.name, m.expiry_date, 'expired' AS status
         FROM medicines m
         WHERE date(m.expiry_date) < date('now', 'localtime')
         UNION
         SELECT m.medicine_id, m.name, m.expiry_date, 'expiring_soon' AS status
         FROM medicines m
         WHERE date(m.expiry_date) >= date('now', 'localtime')
           AND date(m.expiry_date) <= date('now', 'localtime', '+30 days')
         ORDER BY expiry_date ASC, name COLLATE NOCASE ASC`
      )
      .all();

    res.json({
      totalMedicines: counts.totalMedicines,
      expiredMedicines: counts.expiredMedicines,
      expiringSoon: counts.expiringSoon,
      attention,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.get("/api/reports/categories", (req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT
           c.category_name,
           COUNT(m.medicine_id) AS total_medicines
         FROM medicines m
         INNER JOIN categories c ON c.category_id = m.category_id
         GROUP BY c.category_id, c.category_name
         ORDER BY c.category_name`
      )
      .all();

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.get("/api/logs", (req, res) => {
  try {
    const logs = db
      .prepare(
        `SELECT
           l.log_id,
           l.medicine_id,
           m.name AS medicine_name,
           l.old_quantity,
           l.new_quantity,
           l.changed_at
         FROM medicine_log l
         INNER JOIN medicines m ON m.medicine_id = l.medicine_id
         ORDER BY l.log_id DESC`
      )
      .all();

    res.json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error." });
  }
});

app.use((error, req, res, next) => {
  void next;

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({ error: "Invalid JSON." });
  }

  console.error(error);
  res.status(500).json({ error: "Database error." });
});

app.listen(PORT, () => {
  const foreignKeys = db.pragma("foreign_keys", { simple: true });
  console.log(`Medicine Tracker API running at http://localhost:${PORT}`);
  console.log(`SQLite foreign_keys = ${foreignKeys}`);
});
