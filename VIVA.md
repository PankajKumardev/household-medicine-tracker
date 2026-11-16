# Viva notes: Household Medicine Expiry Tracker

MCA 1st Semester, DBMS Lab  
Jaypee Institute of Information Technology, Noida

Use this file with `database/schema.sql`, `database/queries.sql`, `backend/db.js`, and `backend/server.js`.

## 1. What the project does

The application keeps a list of medicines at home. For each medicine it stores the name, category, quantity, and expiry date. The pages show which medicines are expired and which ones expire within 30 days.

A student can add a medicine, change it, delete it, search by name, and filter the list. A report page counts medicines in each category. When a quantity changes, SQLite itself writes a log row. The JavaScript does not insert that log. The trigger does.

## 2. Why SQLite

SQLite is a database stored in one file, `backend/data/medicines.db`. There is no MySQL or PostgreSQL server to install. The lab machine only needs Node.js and npm. The SQL is still real SQL: tables, keys, joins, grouping, and a trigger. That is enough for this mini project.

SQLite does not support MySQL stored procedures or procedural cursors. This project does not pretend that it does. The automatic rule is a trigger, which SQLite does support.

## 3. What Express.js does

Express is the small web server in `backend/server.js`. The browser does not talk to the database. The browser sends an HTTP request to Express, for example `GET http://localhost:5000/api/medicines`. Express runs one SQL statement and sends JSON back.

The frontend runs on port 3000. The API runs on port 5000. CORS is enabled so the browser is allowed to call port 5000 from port 3000.

## 4. How Express connects to SQLite

`backend/db.js` does four things when the API starts:

1. Open `backend/data/medicines.db` with `better-sqlite3`. The file is created if it is missing.
2. Run `PRAGMA foreign_keys = ON`.
3. Run `database/schema.sql` to create tables and the trigger.
4. If the `users` table is empty, run `database/seed.sql` once.

`better-sqlite3` methods used in the routes:

- `prepare(sql)` compiles a statement
- `get()` returns one row
- `all()` returns many rows
- `run()` is used for insert, update, and delete

Question marks in the SQL are placeholders. The values from the form are passed separately, so a name cannot change the SQL text.

## 5. What a database is

A database is an organised collection of data. This one holds users, categories, medicines, and quantity logs. The database engine, SQLite, stores the data in a file and answers SQL questions about it. The website is only a window onto that file.

## 6. What a primary key is

A primary key uniquely identifies one row in a table. It cannot be repeated and it cannot be null.

| Table | Primary key |
| --- | --- |
| users | `user_id` |
| categories | `category_id` |
| medicines | `medicine_id` |
| medicine_log | `log_id` |

`INTEGER PRIMARY KEY` in SQLite also means the value can grow automatically when a new row is inserted.

## 7. What a foreign key is

A foreign key is a column that must match a primary key in another table. It stops the database from storing a medicine for a category that does not exist.

Examples in this project:

- `medicines.user_id` must match `users.user_id`
- `medicines.category_id` must match `categories.category_id`
- `medicine_log.medicine_id` must match `medicines.medicine_id`

Foreign keys are enforced only after `PRAGMA foreign_keys = ON`. SQLite leaves them off unless the connection turns them on. `db.js` turns them on.

## 8. What a constraint is

A constraint is a rule the database refuses to break.

| Constraint | Where | What it does |
| --- | --- | --- |
| PRIMARY KEY | every table | one unique id per row |
| NOT NULL | name, email, quantity, expiry date, foreign keys | the column must have a value |
| UNIQUE | `users.email`, `categories.category_name` | no duplicate email or category name |
| CHECK (`quantity >= 0`) | medicines | quantity cannot be negative |
| FOREIGN KEY | medicines and medicine_log | ids must point at a real parent row |
| ON DELETE RESTRICT | user and category foreign keys | a user or category cannot be deleted while medicines still point at it |
| ON DELETE CASCADE | medicine_log | deleting a medicine deletes its log rows too |

The Express routes also check the form before the SQL runs, so the user sees a clear message such as "Quantity cannot be negative." The `CHECK` constraint is the database rule behind that.

## 9. Why four tables

Each table has one job.

- `users` is the household. There is one demo row: Demo User, `demo@example.com`.
- `categories` is the lookup list: Tablet, Syrup, Capsule, Cream, Other.
- `medicines` is the cabinet. Each row belongs to one user and one category.
- `medicine_log` remembers old and new quantities. The trigger fills it.

Putting the category name inside `medicines` would repeat "Tablet" on every tablet row. A separate `categories` table stores the name once. The medicine stores only `category_id`. That is the reason for the join.

No extra tables were added. Login, email, and notifications were not given tables.

## 10. Relationships

- One user has many medicines. One medicine has one user.
- One category has many medicines. One medicine has one category.
- One medicine has many log rows. One log row belongs to one medicine.

```mermaid
erDiagram
  USERS ||--o{ MEDICINES : owns
  CATEGORIES ||--o{ MEDICINES : classifies
  MEDICINES ||--o{ MEDICINE_LOG : records

  USERS {
    int user_id PK
    text name
    text email UK
  }
  CATEGORIES {
    int category_id PK
    text category_name UK
  }
  MEDICINES {
    int medicine_id PK
    int user_id FK
    int category_id FK
    text name
    int quantity
    text expiry_date
  }
  MEDICINE_LOG {
    int log_id PK
    int medicine_id FK
    int old_quantity
    int new_quantity
    text changed_at
  }
```

The `||--o{` symbol means one-to-many. The circle means the parent can exist before any child row does. A new category could have zero medicines. In the sample data, every category has at least one.

## 11. How an INNER JOIN works

`medicines` stores `category_id`, not the words "Tablet" or "Syrup". To show the name, the query matches that id to `categories.category_id`.

```sql
SELECT
  m.name,
  c.category_name,
  m.quantity,
  m.expiry_date
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id;
```

`m` and `c` are short names for the tables. `ON` is the match condition. `INNER JOIN` keeps a medicine only when a category row exists. A broken category id cannot appear in this list, because the foreign key already blocks that insert.

`GET /api/medicines` uses this join and adds a `CASE` expression for the status. `GET /api/logs` joins `medicine_log` to `medicines` so the log can show the medicine name as well as the id.

## 12. How GROUP BY works

`GROUP BY` puts rows into buckets and then calculates one result per bucket.

```sql
SELECT
  c.category_name,
  COUNT(m.medicine_id) AS total_medicines
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id
GROUP BY c.category_id, c.category_name
ORDER BY c.category_name;
```

All Tablet rows become one group. `COUNT` tells how many medicines are in that group. The Reports page calls `GET /api/reports/categories`, which runs this statement. With the original sample data, Tablet has 3 and the other non-empty groups have 2, except Other, which has 1.

`COUNT(*)` on the dashboard counts every medicine, with no grouping.

## 13. What HAVING does

`WHERE` filters rows before grouping. `HAVING` filters groups after grouping.

```sql
SELECT c.category_name, COUNT(m.medicine_id) AS total_medicines
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id
GROUP BY c.category_id, c.category_name
HAVING COUNT(m.medicine_id) > 1;
```

This keeps categories that contain more than one medicine. Other has one sample medicine, so it is left out. This query is in `queries.sql`. It does not have its own page.

You cannot write `WHERE COUNT(...) > 1`, because the count does not exist yet when `WHERE` runs.

## 14. What a subquery is

A subquery is a query inside another query. The inner query runs first and the outer query uses its result.

```sql
SELECT m.name, c.category_name, m.quantity
FROM medicines m
INNER JOIN categories c ON c.category_id = m.category_id
WHERE m.category_id = (
  SELECT category_id
  FROM medicines
  GROUP BY category_id
  ORDER BY COUNT(*) DESC, category_id ASC
  LIMIT 1
);
```

The inner query finds the category with the most medicines. If two categories are tied, the smaller `category_id` wins. The outer query lists medicines in that category. In the sample data that category is Tablet.

## 15. What a trigger is

A trigger is SQL that the database runs by itself when a table changes.

This project has one trigger, `log_quantity_change`, in `schema.sql`:

```sql
CREATE TRIGGER IF NOT EXISTS log_quantity_change
AFTER UPDATE OF quantity ON medicines
FOR EACH ROW
WHEN OLD.quantity <> NEW.quantity
BEGIN
  INSERT INTO medicine_log (medicine_id, old_quantity, new_quantity)
  VALUES (NEW.medicine_id, OLD.quantity, NEW.quantity);
END;
```

`AFTER UPDATE OF quantity` means: run after an update that sets the quantity column. Changing only the name does not run it, because `quantity` is not in the column list. If the update sets quantity to the same number it already had, `WHEN OLD.quantity <> NEW.quantity` stops the insert.

`changed_at` is not written by JavaScript. The column default `CURRENT_TIMESTAMP` fills it.

To show this in the viva:

1. Open Medicines and edit a quantity, for example change Cetirizine from 10 to 8.
2. Open Reports.
3. The new row under Recent Quantity Changes shows medicine id, old quantity 10, new quantity 8, and the time.
4. Open `schema.sql` and point at the trigger. The route in `server.js` only runs `UPDATE medicines`. It never runs `INSERT INTO medicine_log`.

Deleting the medicine removes those log rows because of `ON DELETE CASCADE`.

## 16. How OLD and NEW work

Inside an update trigger, `OLD` is the row before the change and `NEW` is the row after the change.

If quantity goes from 10 to 8:

- `OLD.quantity` is 10
- `NEW.quantity` is 8
- `NEW.medicine_id` is the id of the medicine that was updated

The log stores both numbers so the viva can show what changed.

## 17. How expired medicines are identified

Expiry dates are stored as text in the form `YYYY-MM-DD`. SQLite compares them with `date()`.

`date('now', 'localtime')` is today's date on the computer running the API. `localtime` is used so the date does not shift because of UTC.

| Status | Condition |
| --- | --- |
| Expired | `date(expiry_date) < date('now', 'localtime')` |
| Expiring Soon | date is greater than or equal to today, and less than or equal to today plus 30 days |
| Safe | date is after today plus 30 days |

Today and the 30th day are both "Expiring Soon". The sample row ORS expires today. Digene Gel expires 30 days from today. Both are expiring soon. Paracetamol, Benadryl Cough Syrup, and Betadine Ointment are expired in the original sample.

The same rules are used on the dashboard, the medicine list, and the reports. The badge colours are:

- Safe: green
- Expiring Soon: amber
- Expired: red

## 18. How dashboard counts are calculated

`GET /api/dashboard` runs one `COUNT` / `SUM` query:

```sql
SELECT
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
FROM medicines;
```

`CASE` returns 1 for a matching row and 0 otherwise. `SUM` adds those ones. `COALESCE` turns a null sum into 0 when the table is empty.

The attention list is a second query. It uses `UNION` to stack expired rows and expiring-soon rows. Both `SELECT`s return `medicine_id`, `name`, `expiry_date`, and `status`, in that order. `UNION` requires the column lists to match.

`MIN(expiry_date)` and `MAX(expiry_date)` are in `queries.sql`. They show the earliest and latest dates in the cabinet. They are not needed on the page.

## 19. How CRUD works

CRUD means Create, Read, Update, Delete.

| Action | HTTP | SQL |
| --- | --- | --- |
| Create | `POST /api/medicines` | `INSERT INTO medicines` |
| Read | `GET /api/medicines` | `SELECT ... INNER JOIN` |
| Update | `PUT /api/medicines/:id` | `UPDATE medicines SET ...` |
| Delete | `DELETE /api/medicines/:id` | `DELETE FROM medicines` |

Every new medicine uses `user_id = 1`, the demo user. The form sends `name`, `category_id`, `quantity`, and `expiry_date`.

Before the SQL, the route checks:

- name is present and at most 80 characters
- category id is a whole number that exists in `categories`
- quantity is a whole number from 0 to 9999
- expiry date is a real `YYYY-MM-DD` date

If the medicine id does not exist, edit and delete return "Medicine not found."

## 20. Complete workflow

Example: the user clicks Save Medicine.

1. The React form checks the fields.
2. `fetch()` sends JSON to `http://localhost:5000/api/medicines`.
3. Express reads the JSON and checks it again.
4. `better-sqlite3` runs `INSERT` or `UPDATE` on `medicines.db`.
5. If this was an update and the quantity changed, SQLite runs `log_quantity_change` and inserts a `medicine_log` row.
6. Express reads the saved row back, including the category name from the join, and returns JSON.
7. React asks for the list again and draws the table.
8. Refreshing the browser repeats the `GET`. The row is still there because it is in the SQLite file, not only in the page.

The frontend never opens `medicines.db`. There are no Next.js API routes.

## schema.sql, in order

1. `PRAGMA foreign_keys = ON` for anyone who runs the file in the `sqlite3` tool. The app also sets this in `db.js`.
2. `CREATE TABLE users` with primary key, `NOT NULL`, and `UNIQUE` email.
3. `CREATE TABLE categories` with a unique category name.
4. `CREATE TABLE medicines` with two foreign keys, `ON DELETE RESTRICT`, `NOT NULL` columns, default quantity 0, and `CHECK (quantity >= 0)`.
5. `CREATE TABLE medicine_log` with a foreign key and `ON DELETE CASCADE`. `changed_at` defaults to `CURRENT_TIMESTAMP`.
6. `CREATE TRIGGER log_quantity_change`.

`CREATE TABLE IF NOT EXISTS` means starting the server twice does not fail and does not wipe the tables.

## seed.sql

The file inserts:

- user 1, Demo User, `demo@example.com`
- five categories with fixed ids 1 to 5
- ten medicines whose expiry dates use `date('now', 'localtime', ...)`

`db.js` runs this only when `users` has zero rows. A restart does not duplicate the demo rows and does not overwrite edits.

## queries.sql

Run it from the project folder after the API has created the database:

```bash
sqlite3 backend/data/medicines.db < database/queries.sql
```

| No. | Topic | What the statement shows |
| --- | --- | --- |
| 1 | CREATE TABLE | The real tables again, with `IF NOT EXISTS` |
| 2 | SELECT | Id, name, quantity, expiry date |
| 3 | WHERE | Only expired medicines |
| 4 | LIKE | Names containing "vit" |
| 5 | ORDER BY | Soonest expiry first |
| 6 | AND / OR | The 30-day window, then expired or expiring soon |
| 7 | INNER JOIN | Medicine plus category name |
| 8 | COUNT() | Dashboard-style totals |
| 9 | MIN() and MAX() | Earliest and latest expiry |
| 10 | GROUP BY | Count per category |
| 11 | HAVING | Categories with more than one medicine |
| 12 | Subquery | Medicines in the largest category |
| 13 | EXISTS | Categories that have at least one medicine |
| 14 | UNION | Expired rows stacked with expiring-soon rows |
| 15 | Log join | Trigger output, if a quantity has been edited |
| 16 | INSERT, UPDATE, DELETE, trigger | Done inside `BEGIN TRANSACTION` ... `ROLLBACK` |

The rollback section adds a row named "Viva Demo Tablet", changes its quantity from 4 to 9, shows the log row the trigger wrote, deletes the medicine, and then undoes the whole transaction. After `ROLLBACK`, that demo medicine is gone. The trigger's log row is gone too, because it was inserted in the same transaction.

Three failing statements are left as comments at the bottom: a negative quantity, an unknown category id, and deleting the Tablet category while medicines still use it. Uncomment one only when you want to see the error. A negative quantity hits `CHECK`. Category 999 hits the foreign key. Deleting Tablet hits `ON DELETE RESTRICT`.

## Backend files

`backend/db.js` is the connection. It is not a class and it does not hide the SQL. It opens the file, enables foreign keys, and loads the schema and seed.

`backend/server.js` is the list of routes. Each route is an `app.get`, `app.post`, `app.put`, or `app.delete` with a `try/catch`. The helper functions near the top only check ids, dates, and the sort option. Sort values are chosen with `if` statements. The program does not paste the query string into `ORDER BY`.

There is no controller folder, no ORM, and no query builder.

## Frontend, briefly

The Next.js app has three pages:

- `/` dashboard
- `/medicines` table, search, filters, add, edit, delete
- `/reports` category counts, expired list, expiring-soon list, quantity logs

`frontend/lib/api.ts` calls Express with `fetch`. Pages keep the results in `useState` and load them in `useEffect`. The medicine form is `components/MedicineForm.tsx`. The table is `components/MedicineTable.tsx`. The side navigation is `components/Sidebar.tsx`.

Data on the page always comes from the API. The sample medicines are not typed into the React files.

## What a synopsis might include that this project simplified

- Email when a medicine expires: not built. There is no mail server and no scheduled job. The screen shows the status instead.
- MySQL stored procedures and cursors: not built. SQLite does not provide them. One trigger covers the automatic log.
- User registration and login: not built. The users table demonstrates the foreign key only.
- Charts: not built. The report is a table, which is easier to tie back to `GROUP BY`.

## Easy viva questions

**1. What problem does this project solve?**  
It records household medicines and shows which ones are expired or will expire within 30 days.

**2. Why is the database not inside the Next.js app?**  
The brief asks for a separate Express API. The browser calls port 5000. Only Express opens SQLite.

**3. Name the four tables.**  
`users`, `categories`, `medicines`, and `medicine_log`.

**4. Which relationship is one-to-many?**  
User to medicines, category to medicines, and medicine to logs. One parent, many children.

**5. Why is `email` UNIQUE?**  
Two users are not allowed to share an email address. In this project there is only the demo user, but the constraint is still part of the table.

**6. What happens if category id 999 is sent to the API?**  
Express looks up `categories` and returns "Invalid category ID." If that check were skipped, SQLite would reject the insert because of the foreign key.

**7. What happens if quantity is -1?**  
The API returns "Quantity cannot be negative." The table also has `CHECK (quantity >= 0)`, so SQLite would reject the row as well.

**8. What is the difference between RESTRICT and CASCADE here?**  
`RESTRICT` on category and user means those rows cannot be deleted while a medicine points at them. `CASCADE` on the log means deleting a medicine deletes its log rows.

**9. Why do we need `PRAGMA foreign_keys = ON`?**  
Without it, SQLite would accept a bad `category_id` even though the foreign key is written in `CREATE TABLE`.

**10. Write the join used for the medicine list.**  
`FROM medicines m INNER JOIN categories c ON c.category_id = m.category_id`.

**11. Where is GROUP BY used in the running app?**  
`GET /api/reports/categories` groups medicines by category and counts them. The Reports page shows that result.

**12. Give one HAVING example.**  
Categories with `COUNT(m.medicine_id) > 1`. It is in `queries.sql`.

**13. What does the subquery return?**  
The `category_id` that has the most medicines. The outer query lists those medicines.

**14. What does EXISTS check?**  
It checks whether a category has at least one matching medicine. The outer query does not need the medicine columns, so the inner query selects the constant `1`.

**15. Why UNION and not two separate pages for the attention list?**  
Expired and expiring soon are two conditions, but the dashboard shows them as one list. `UNION` stacks two `SELECT` results that have the same columns.

**16. Does the trigger run when only the name changes?**  
No. It is `AFTER UPDATE OF quantity`. It also refuses to log a quantity that did not change.

**17. Who inserts `medicine_log`?**  
The trigger. `server.js` never contains `INSERT INTO medicine_log`.

**18. What are OLD and NEW?**  
`OLD` is the row before the update. `NEW` is the row after the update. The log stores `OLD.quantity` and `NEW.quantity`.

**19. How does a search work?**  
`GET /api/medicines?search=vitamin` adds `name LIKE ?` with a pattern such as `%vitamin%`. `LIKE` matches part of the name. The value is bound as a parameter.

**20. What is not implemented, and why is that acceptable?**  
Email alerts and MySQL stored procedures are not implemented. SQLite has no stored procedures, and the project has no mail service. The expiry list and the quantity trigger are the DBMS features this viva demonstrates.

## Short demo order

1. Start the backend, then the frontend.
2. Open the dashboard and explain the three counts from the `SUM(CASE ...)` query.
3. Open Medicines and point at the category column. That value comes from the join, not from the medicines table alone.
4. Search for `vitamin`, then filter Category to Tablet and Status to Expired.
5. Edit one quantity. Open Reports and show the new log row. Open the trigger in `schema.sql`.
6. If a teacher wants raw SQL, run `database/queries.sql` and explain the `ROLLBACK` at the end.
