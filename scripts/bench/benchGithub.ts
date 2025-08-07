import { mkdirSync, writeFileSync } from 'fs';
import { startServer, stopServer } from './runServer.js';
import { makeEphemeralEnv } from './env.js';

async function main() {
  mkdirSync('bench-results', { recursive: true });
  const env = makeEphemeralEnv();
  const server = await startServer(env);
  const base = `http://localhost:${env.PORT}/api`;

  const results: any = { steps: [] };
  const step = async (name: string, fn: () => Promise<void>) => {
    const t0 = Date.now();
    let ok = true;
    let error: string | undefined;
    try {
      await fn();
    } catch (e: any) {
      ok = false;
      error = e?.message || String(e);
    }
    const t1 = Date.now();
    results.steps.push({ name, ok, ms: t1 - t0, error });
  };

  let launchId = '';

  await step('create_launch', async () => {
    const res = await fetch(`${base}/launches`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'GitHub Bench', productType: 'api', integrations: { githubRepo: process.env.GITHUB_REPOSITORY } }),
    });
    const json = await res.json();
    launchId = json.launch.id;
  });

  await step('sync_github', async () => {
    const res = await fetch(`${base}/launches/${launchId}/sync`, { method: 'POST' });
    if (!res.ok) throw new Error('sync failed');
  });

  writeFileSync('bench-results/github.json', JSON.stringify(results, null, 2));
  await stopServer(server);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


