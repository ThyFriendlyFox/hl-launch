import { randomUUID } from 'crypto';
import { resolve } from 'path';

export function makeEphemeralEnv() {
  const id = randomUUID().slice(0, 8);
  const db = resolve(process.cwd(), `.tmp/bench-${id}.db`);
  const port = String(3500 + Math.floor(Math.random() * 200));
  return { DATABASE_URL: db, PORT: port, HOST: '127.0.0.1' };
}


