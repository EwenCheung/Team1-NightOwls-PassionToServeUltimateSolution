import postgres from 'postgres';

// Single shared connection pool for the whole app (every model file used to
// open its own postgres() client, which alone was enough to exhaust the
// connection cap). Import `sql` from here instead of calling postgres()
// directly in a model file.
//
// prepare: false is required because DATABASE_URL now points at Supabase's
// transaction-mode pooler (port 6543), which doesn't support prepared
// statements — postgres.js uses them by default. See backend/.env.example for
// why we're on transaction mode instead of session mode.
export const sql = postgres(process.env.DATABASE_URL, { prepare: false });
