import type { Database } from 'sql.js';
import { copy } from '../locale';
import { customers, dashboardDay, facts } from './data-engine';

export function populateDatabase(database: Database) {
  database.run('CREATE TABLE customers (id TEXT PRIMARY KEY, name TEXT, region TEXT)');
  database.run('CREATE TABLE orders (id TEXT PRIMARY KEY, customer_id TEXT, amount INTEGER, day INTEGER)');
  database.run('CREATE TABLE activity (day INTEGER, region TEXT, visits INTEGER, carts INTEGER, orders INTEGER)');
  for (const row of customers) database.run('INSERT INTO customers VALUES (?, ?, ?)', [row.id, row.name, row.region]);
  for (const row of facts) database.run('INSERT INTO orders VALUES (?, ?, ?, ?)', [row.id, row.customer, row.amount, row.day]);
  for (let day = 1; day <= 14; day++) {
    for (const row of dashboardDay(day, false)) database.run('INSERT INTO activity VALUES (?, ?, ?, ?, ?)', [day, row.region, row.sessions, row.carts, row.orders]);
  }
  database.run('CREATE INDEX idx_orders_customer ON orders(customer_id)');
  database.run('PRAGMA hard_heap_limit = 33554432');
  database.run('PRAGMA query_only = ON');
}

export const queries = {
  group: {
    label: copy('Somma per giorno', 'Sum by day', 'Suma por día'),
    text: 'SELECT day, COUNT(*) AS order_count, SUM(amount) AS revenue_eur\nFROM orders\nGROUP BY day\nORDER BY day;',
  },
  join: {
    label: copy('Clienti e ordini', 'Orders and customers', 'Clientes y pedidos'),
    text: "SELECT o.id, c.name, COALESCE(c.region, 'unknown') AS region, o.amount\nFROM orders AS o\nLEFT JOIN customers AS c ON c.id = o.customer_id\nORDER BY o.id;",
  },
  rank: {
    label: copy('Ranking per area', 'Ranking by region', 'Clasificación por región'),
    text: 'SELECT day, region, orders,\n       DENSE_RANK() OVER (PARTITION BY region ORDER BY orders DESC) AS position\nFROM activity\nORDER BY region, position, day;',
  },
  funnel: {
    label: copy('Funnel con CTE', 'Funnel with a CTE', 'Embudo con CTE'),
    text: 'WITH funnel AS (\n  SELECT day, SUM(visits) AS visits, SUM(carts) AS carts, SUM(orders) AS orders\n  FROM activity GROUP BY day\n)\nSELECT day, visits, carts, orders, ROUND(100.0 * orders / visits, 2) AS conversion_pct\nFROM funnel ORDER BY day;',
  },
  rolling: {
    label: copy('Media mobile SQL', 'SQL moving average', 'Media móvil en SQL'),
    text: "SELECT day, orders,\n       ROUND(AVG(orders) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg\nFROM activity\nWHERE region = 'EU'\nORDER BY day;",
  },
  index: {
    label: copy('Ricerca per chiave', 'Lookup by key', 'Búsqueda por clave'),
    text: "SELECT id, customer_id, amount\nFROM orders\nWHERE customer_id = 'C-10'\nORDER BY id;",
  },
};

export type QueryResult = { columns: string[]; rows: (string | number | null)[][]; truncated: boolean };
