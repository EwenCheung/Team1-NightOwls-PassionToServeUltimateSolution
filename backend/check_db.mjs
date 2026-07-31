import postgres from 'postgres';
import { readFileSync } from 'fs';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split('\n')
    .filter(l => l.includes('=') && !l.startsWith('#'))
    .map(l => { const i = l.indexOf('='); return [l.slice(0,i).trim(), l.slice(i+1).trim()]; })
);

const sql = postgres(env.DATABASE_URL);
const ops = await sql`SELECT operator_id, name, email FROM operators LIMIT 10`;
console.log('operators:', JSON.stringify(ops));
const evts = await sql`SELECT event_id, title, max_volunteers FROM events WHERE max_volunteers > 0 LIMIT 10`;
console.log('volunteer events:', JSON.stringify(evts));
await sql.end();
