# Household Medicine Expiry Tracker

Database Management Systems Lab mini project  
MCA 1st Semester  
Jaypee Institute of Information Technology, Noida

- [Project and code walkthrough](docs/Medicine-Tracker-Project-Guide.docx)
- [DBMS topics and where they are used](DBMS_TOPICS.md)
- [Team roles by feature](ROLES.md)
- [Viva notes](VIVA.md) and [SQL examples to run](database/queries.sql)

## 1. What the project does

The application stores the medicines kept at home and shows which packs are already expired and which packs will expire within 30 days.

A user can:

- open the site, then see totals on the Cabinet page
- add, edit, and delete a medicine
- search by name
- filter by category and expiry status
- sort by expiry date
- see a category-wise count on the Reports page
- see a quantity-change log that SQLite writes by itself

There is no login. One demo user owns every medicine. The `users` table is there so we can show a foreign key and a one-to-many relationship.

The main academic part is the SQL. The Express file is short on purpose.

## 2. How to run it

You need Node.js 22 or newer and npm. No Java, no MySQL, and no separate database server.

Open two terminals inside this folder.

Terminal 1, the API:

```bash
cd backend
npm install
npm run dev
```

You should see `Medicine Tracker API running at http://localhost:5000`.

The first start creates `backend/data/medicines.db`, builds the four tables, and inserts the demo user, five categories, and ten sample medicines. A later restart does not insert that data again, so edits are kept.

Terminal 2, the website:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The website reads the API address from `frontend/.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:5000
```

The same line is in `frontend/.env.local.example`. Copy it to `.env.local` if that file is missing.

## 3. The three parts

```text
Browser (Next.js, port 3000)
        |
        |  fetch()  JSON
        v
Express API (port 5000)     server.js
        |
        |  better-sqlite3, prepared SQL
        v
SQLite file                 backend/data/medicines.db
```

The browser never opens the database file. Every read and write goes through Express.

| Part | Folder | Job |
| --- | --- | --- |
| Website | `frontend/` | Pages, forms, tables. Calls the API with `fetch()`. |
| API | `backend/` | Checks the form, runs SQL, returns JSON. |
| SQL files | `database/` | Table definitions, first data, viva queries. |

## 4. What happens when we click Save

Example: add a medicine.

1. The form in the browser checks the name, category, quantity, and date.
2. `fetch()` sends JSON to `POST http://localhost:5000/api/medicines`.
3. Express checks the same fields again.
4. Express runs `INSERT INTO medicines` with `user_id = 1`.
5. SQLite stores the row in `medicines.db`.
6. Express reads the new row back with a `JOIN` so the category name is included.
7. The page asks for the list again and draws the table.
8. Refreshing the browser still shows the row, because it is in the file, not only on the screen.

If the edit changes quantity, step 4 is an `UPDATE`. SQLite then runs the trigger and inserts one row into `medicine_log`. The JavaScript never writes that log.

## 5. Folders

```text
household-medicine-tracker/
├── frontend/          Next.js website
│   ├── app/           Cabinet (/), Medicines, Reports
│   ├── components/    sidebar, form, table, shadcn controls
│   └── lib/api.ts     fetch() calls
├── backend/
│   ├── server.js      the eight API routes
│   ├── db.js          open SQLite, turn on foreign keys, load schema and seed
│   └── data/          medicines.db is created here (not stored in Git)
├── database/
│   ├── schema.sql     CREATE TABLE and the trigger
│   ├── seed.sql       demo user, categories, sample medicines
│   └── queries.sql    SELECT examples for the viva
├── README.md          this explanation
└── VIVA.md            short questions and answers
```

## 6. The four tables

We use four tables because each one has one job.

| Table | What one row means | Primary key |
| --- | --- | --- |
| `users` | one household | `user_id` |
| `categories` | one type of medicine | `category_id` |
| `medicines` | one pack in the cabinet | `medicine_id` |
| `medicine_log` | one quantity change | `log_id` |

Demo user: Demo User, `demo@example.com`, `user_id = 1`.

Categories: Tablet, Syrup, Capsule, Cream, Other.

### Why not one big table

If we stored the word "Tablet" on every tablet row, the same word would be repeated. `categories` stores the name once. A medicine stores only `category_id`. The `JOIN` puts the name back when we display the list.

### Relationships

- One user has many medicines. One medicine belongs to one user.
- One category has many medicines. One medicine belongs to one category.
- One medicine has many log rows. One log row belongs to one medicine.

```mermaid
erDiagram
  USERS ||--o{ MEDICINES : owns
  CATEGORIES ||--o{ MEDICINES : classifies
  MEDICINES ||--o{ MEDICINE_LOG : records
```

`||--o{` means one-to-many. A category can exist before any medicine uses it.

### Constraints (the rules SQLite refuses to break)

| Rule | Where | Meaning |
| --- | --- | --- |
| `PRIMARY KEY` | every table | each row has one unique id |
| `NOT NULL` | name, email, quantity, dates, foreign keys | the column must have a value |
| `UNIQUE` | `users.email`, `categories.category_name` | no two users share an email, no two categories share a name |
| `CHECK (quantity >= 0)` | `medicines` | quantity cannot be negative |
| `FOREIGN KEY` | medicines and logs | the id must point at a real parent row |
| `ON DELETE RESTRICT` | user and category | you cannot delete a user or category while a medicine still points at it |
| `ON DELETE CASCADE` | `medicine_log` | deleting a medicine also deletes its log rows |

Foreign keys are ignored by SQLite unless the connection runs:

```sql
PRAGMA foreign_keys = ON;
```

`backend/db.js` runs that line every time the API starts. `schema.sql` also has it, for anyone who opens the file in the `sqlite3` tool.

## 7. The trigger

This is the part to show on the screen and then open in `schema.sql`.

```sql
CREATE TRIGGER log_quantity_change
AFTER UPDATE OF quantity ON medicines
FOR EACH ROW
WHEN OLD.quantity <> NEW.quantity
BEGIN
  INSERT INTO medicine_log (medicine_id, old_quantity, new_quantity)
  VALUES (NEW.medicine_id, OLD.quantity, NEW.quantity);
END;
```

- `AFTER UPDATE OF quantity` means the trigger runs only when the `UPDATE` sets the quantity column. Changing only the name does not run it.
- `OLD` is the row before the change. `NEW` is the row after the change.
- If quantity goes from 10 to 8, the log stores `old_quantity = 10` and `new_quantity = 8`.
- `WHEN OLD.quantity <> NEW.quantity` means we do not write a log if the number did not change.
- `changed_at` is filled by the column default `CURRENT_TIMESTAMP`. The JavaScript does not set it.

Viva steps:

1. Open Medicines and edit a quantity.
2. Open Reports. A new row appears under Quantity changes.
3. Open `schema.sql` and point at the trigger.
4. Show that `server.js` has `UPDATE medicines` and does not have `INSERT INTO medicine_log`.

## 8. How expired, soon, and safe are decided

Dates are stored as text `YYYY-MM-DD`. We compare them with SQLite's `date()` and the computer's local date:

```sql
date('now', 'localtime')
```

| Status | Rule |
| --- | --- |
| Expired | expiry date is before today |
| Expiring soon | today, or any day up to 30 days from today, including day 30 |
| Safe | more than 30 days away |

The sample rows use dates relative to today (`date('now', 'localtime', '-45 days')` and so on), so a fresh database always has a mix of the three statuses. With the original ten rows: 3 expired, 4 expiring soon, 3 safe. If you add or delete rows, the counts change. Restarting the server does not reset them.

On screen, Safe is a green badge, Expiring soon is amber, and Expired is red.

## 9. The three pages

The first screen is a short landing page. Open cabinet goes to the working app.

### Cabinet (`/cabinet`)

Question this page answers: which packs need a look?

- The large teal number is expired count plus expiring-soon count.
- The strip also shows total medicines, expiring soon, and expired. Those three numbers come from one query using `COUNT(*)` and `COUNT(*) FILTER (WHERE ...)`.
- The table under it is all medicines whose expiry dates are on or before day 30.
- Add medicine opens the form. New rows use `user_id = 1`.

### Medicines (`/medicines`)

The working list.

- Search uses `LIKE`.
- Category and status use `WHERE`.
- Sort is only `expiry_asc` or `expiry_desc`. The program does not paste the user's text into `ORDER BY`.
- Edit sends `PUT`. Delete asks for confirmation, then sends `DELETE`.
- The category name in the table comes from `INNER JOIN`, not from the medicines table alone.

### Reports (`/reports`)

- By category: `INNER JOIN` plus `GROUP BY` plus `COUNT`.
- Expired and Expiring soon: the same date rules as the list, with `status` as a filter.
- Quantity changes: `medicine_log` joined to `medicines`, newest log first.

## 10. The API

All routes are in `backend/server.js`. Values from the form go in as `?` placeholders.

| Method and path | SQL idea | Used by |
| --- | --- | --- |
| `GET /api/medicines` | `SELECT`, `JOIN`, `WHERE`, `LIKE`, `ORDER BY` | Medicines page, report lists |
| `POST /api/medicines` | `INSERT` | Add form |
| `PUT /api/medicines/:id` | `UPDATE` (trigger may run) | Edit form |
| `DELETE /api/medicines/:id` | `DELETE` | Delete dialog |
| `GET /api/categories` | `SELECT` from categories | Dropdowns |
| `GET /api/dashboard` | `COUNT`, `FILTER`, `CASE`, `WHERE` | Cabinet page |
| `GET /api/reports/categories` | `JOIN`, `GROUP BY`, `COUNT` | Reports page |
| `GET /api/logs` | `JOIN` of log and medicine | Reports page |

The API rejects a missing name, a category id that is not in `categories`, a quantity that is not a whole number, a negative quantity, a bad date, and an unknown medicine id.

## 11. Where each SQL topic lives

| Topic | Where to show it |
| --- | --- |
| `CREATE TABLE`, primary key, foreign key, `UNIQUE`, `NOT NULL`, `CHECK` | `database/schema.sql` |
| `INSERT`, `UPDATE`, `DELETE` | Add, edit, delete. Also the rollback section of `queries.sql` |
| `SELECT`, `WHERE`, `AND`, `BETWEEN`, `LIKE`, `ORDER BY` | Medicine list. Examples in `queries.sql` |
| `INNER JOIN` | Every medicine list. Category name comes from `categories` |
| `COUNT`, `FILTER` | Cabinet totals |
| `MIN`, `MAX` | `queries.sql` (earliest and latest expiry) |
| `GROUP BY` | Reports, By category |
| `HAVING` | `queries.sql` only. Categories with more than one medicine. Not a separate page |
| Subquery | `queries.sql`. Medicines in the Tablet category |
| `EXISTS` | `queries.sql`. Categories that have at least one medicine |
| `UNION` | `queries.sql`. Combines out-of-stock and expired medicine names |
| Trigger, `OLD`, `NEW` | Edit a quantity, then Reports |

`HAVING` is not the same as `WHERE`. `WHERE` filters rows before they are grouped. `HAVING` filters groups after `COUNT` has been calculated.

SQLite does not have MySQL stored procedures or cursors. We do not pretend that it does. The automatic rule is the one trigger.

## 12. How `db.js` starts the database

On startup `backend/db.js`:

1. Creates the `data` folder if needed.
2. Opens `medicines.db` with `better-sqlite3`.
3. Runs `PRAGMA foreign_keys = ON`.
4. Runs `database/schema.sql` (`CREATE TABLE IF NOT EXISTS`, so a second start does not wipe data).
5. If `users` is empty, runs `database/seed.sql` inside a transaction.

`prepare()`, `get()`, `all()`, and `run()` are the only database calls in the routes.

## 13. The website, briefly

- Next.js App Router, React, TypeScript.
- Pages: `app/page.tsx` (Cabinet), `app/medicines/page.tsx`, `app/reports/page.tsx`.
- `lib/api.ts` is the only place that calls Express.
- Controls (buttons, inputs, selects, dialogs, tables, badges, cards, the phone menu) come from shadcn/ui. They are themed teal. The mark in the sidebar is a scored tablet, not a stock icon.
- Data on the page is not typed into the React files. It comes from SQLite through the API.
- `useState` and `useEffect` load the data. There is no Redux and no React Query.

## 14. What we left out, and why that is acceptable

- Email when a medicine expires: no mail server and no scheduled job. The screen shows the status instead.
- MySQL stored procedures and cursors: SQLite does not provide them. The trigger is the automatic behaviour.
- Registration and login: the users table demonstrates the foreign key only.
- Charts: the report is a table, which we can tie directly to `GROUP BY`.

## 15. A two-minute viva order

1. Say the aim: household medicines, expired and due within 30 days.
2. Draw the three boxes: browser, Express, SQLite file.
3. Name the four tables and the three one-to-many links.
4. Open the Cabinet page and point at the counts. Say they come from `COUNT(*)` and `COUNT(*) FILTER (WHERE ...)`.
5. Open Medicines. Point at the category column and say it is an `INNER JOIN`.
6. Change one quantity. Open Reports and show the new log row. Then show the trigger and explain `OLD` and `NEW`.
7. If asked for raw SQL, run:

```bash
sqlite3 backend/data/medicines.db < database/queries.sql
```

The last part of that file changes data inside `BEGIN` ... `ROLLBACK`, so the sample rows stay as they were.

More questions and short answers are in `VIVA.md`.
