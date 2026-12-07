// Applies schema.sql (+ seed.sql). Usage:  npm run db:setup   |   npm run db:reset
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is missing. Copy .env.example to .env and edit it first.');
  process.exit(1);
}
const client = new pg.Client({
  connectionString: url,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined
});

try {
  await client.connect();
  console.log('Applying schema.sql ...');
  await client.query(await readFile(path.join(root, 'schema.sql'), 'utf8'));
  console.log('Applying seed.sql ...');
  await client.query(await readFile(path.join(root, 'seed.sql'), 'utf8'));
  const { rows } = await client.query(`
    SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM categories) AS categories,
           (SELECT count(*) FROM products) AS products, (SELECT count(*) FROM orders) AS orders,
           (SELECT count(*) FROM payments) AS payments`);
  console.log('Database ready:', rows[0]);
} catch (err) {
  console.error('Database setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
