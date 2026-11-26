const express = require("express");
const cors = require("cors");
const queries = require("./queries");

const app = express();
const PORT = 5000;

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

app.get("/api/medicines", (req, res) => {
  const { status, sort } = req.query;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  let categoryId;

  if (req.query.category && req.query.category !== "all") {
    categoryId = readId(req.query.category);
    if (!categoryId) {
      return res.status(400).json({ error: "Invalid category ID." });
    }
  }

  const validStatuses = ["all", "expired", "expiring_soon", "safe"];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid status. Use expired, expiring_soon, or safe." });
  }

  res.json(queries.getMedicines({ search, categoryId, status, sort }));
});

app.post("/api/medicines", (req, res) => {
  const { value, error } = readMedicineInput(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  if (!queries.categoryExists(value.categoryId)) {
    return res.status(400).json({ error: "Invalid category ID." });
  }

  res.status(201).json(queries.addMedicine(value));
});

app.put("/api/medicines/:id", (req, res) => {
  const id = readId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "Invalid medicine id." });
  }

  const { value, error } = readMedicineInput(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  if (!queries.medicineExists(id)) {
    return res.status(404).json({ error: "Medicine not found." });
  }
  if (!queries.categoryExists(value.categoryId)) {
    return res.status(400).json({ error: "Invalid category ID." });
  }

  res.json(queries.updateMedicine(id, value));
});

app.delete("/api/medicines/:id", (req, res) => {
  const id = readId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "Invalid medicine id." });
  }
  if (!queries.deleteMedicine(id)) {
    return res.status(404).json({ error: "Medicine not found." });
  }

  res.json({ message: "Medicine deleted." });
});

app.get("/api/categories", (req, res) => {
  res.json(queries.getCategories());
});

app.get("/api/dashboard", (req, res) => {
  res.json(queries.getDashboard());
});

app.get("/api/reports/categories", (req, res) => {
  res.json(queries.getCategoryReport());
});

app.get("/api/logs", (req, res) => {
  res.json(queries.getLogs());
});

// Express sends errors thrown by these synchronous routes here.
app.use((error, req, res, next) => {
  void next;

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({ error: "Invalid JSON." });
  }

  console.error(error);
  res.status(500).json({ error: "Database error." });
});

app.listen(PORT, () => {
  const foreignKeys = queries.foreignKeySetting();
  console.log(`Medicine Tracker API running at http://localhost:${PORT}`);
  console.log(`SQLite foreign_keys = ${foreignKeys}`);
});
