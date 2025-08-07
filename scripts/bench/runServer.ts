import { spawn } from 'child_process';
import { once } from 'events';

export async function startServer(env: Record<string, string>) {
  const child = spawn('npm', ['run', 'dev:server'], {
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitForHealth(env.PORT || '3333');
  return child;
}

async function waitForHealth(port: string) {
  const url = `http://localhost:${port}/api/health`;
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Server did not become healthy');
}

export async function stopServer(proc: any) {
  if (!proc?.kill) return;
  proc.kill('SIGTERM');
  try {
    await once(proc, 'exit');
  } catch {}
}


