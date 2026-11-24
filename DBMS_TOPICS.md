# DBMS topics used

## In the running app

| Topic | Where to see it |
| --- | --- |
| DDL and data types | [Table definitions](database/schema.sql#L10-L44) use `CREATE TABLE`, `INTEGER`, and `TEXT`. Expiry dates use ISO text such as `2026-12-20`. |
| Primary keys and constraints | [Schema](database/schema.sql#L10-L44). `PRIMARY KEY` identifies each row. `UNIQUE` protects category names and emails. `NOT NULL`, `DEFAULT`, and `CHECK` define required values, defaults, and allowed quantities. |
| Foreign keys and referential integrity | [Medicines and logs](database/schema.sql#L23-L44) link users, categories, medicines, and logs. `RESTRICT` protects parent records in use. `CASCADE` deletes a medicine's logs when that medicine is deleted. |
| One-to-many relationships and reduced duplication | [Categories and medicines](database/schema.sql#L17-L33). A category label is stored once. Multiple medicines can point to its ID. |
| CRUD and seed data | [Seed inserts](database/seed.sql#L7-L27) create the sample cabinet. [Medicine routes](backend/server.js#L143-L283) select, insert, update, and delete rows. |
| `WHERE`, `LIKE`, and `ORDER BY` | [Medicine list route](backend/server.js#L143-L185). Filters narrow the rows and `ORDER BY` controls their display order. |
| `JOIN` and aliases | [Medicine selection](backend/server.js#L34-L46) uses `m` and `c` to attach a category name to each medicine. [Log report](backend/server.js#L357-L379) joins history to the medicine name. |
| Date functions, `BETWEEN`, and `CASE` | [Expiry rules](backend/server.js#L21-L32) label a row as expired, due within 30 days, or safe. |
| `COUNT`, `FILTER`, and `GROUP BY` | [Dashboard](backend/server.js#L302-L334) counts all rows and matching expiry rows. [Category report](backend/server.js#L336-L355) counts each category separately. |
| Trigger and `OLD` / `NEW` | [Quantity trigger](database/schema.sql#L49-L56) records changes automatically. `CURRENT_TIMESTAMP` fills the time. |
| Prepared statements | [CRUD routes](backend/server.js#L187-L283) fill `?` placeholders with supplied values. |
| Transactions | [Startup seeding](backend/db.js#L21-L30) writes the initial rows together. [Demo rollback](database/queries.sql#L62-L81) undoes the classroom example. |

## In the standalone SQL demo

- [`MIN` and `MAX`](database/queries.sql#L32-L37) return the earliest and latest expiry dates.
- [`HAVING`](database/queries.sql#L39-L45) keeps categories with at least two medicine records.
- [Subquery](database/queries.sql#L47-L50) looks up the Tablet category ID.
- [`EXISTS`](database/queries.sql#L52-L55) keeps categories with at least one medicine.
- [`UNION`](database/queries.sql#L57-L60) combines out-of-stock and expired medicine names and removes duplicate names.
