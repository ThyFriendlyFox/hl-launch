import { mkdirSync, writeFileSync } from 'fs';
import { spawn } from 'child_process';

async function main() {
  mkdirSync('bench-results', { recursive: true });
  const log: string[] = [];

  const proc = spawn('npm', ['run', 'dev:cli', '--', 'menu']);
  proc.stdout.on('data', (d) => log.push(d.toString()));
  proc.stderr.on('data', (d) => log.push(d.toString()));

  // Give the menu time to render
  await new Promise((r) => setTimeout(r, 1500));

  // Send Down, Enter (create), then type name and Enter; send Enter through prompts using 
  // default choices; finally, send Down to exit and Enter.
  // This is a simple smoke check; for full UX assertions use node-pty (can be added later).
  proc.stdin.write('\x1B[B'); // Down
  proc.stdin.write('\r'); // Enter -> Create
  await sleep(300);
  proc.stdin.write('Bench TUI Launch');
  proc.stdin.write('\r');
  await sleep(200);
  proc.stdin.write('\r'); // description empty
  await sleep(200);
  proc.stdin.write('\r'); // product type default
  await sleep(200);
  proc.stdin.write('\r'); // target date empty
  await sleep(200);
  proc.stdin.write('\r'); // github empty
  await sleep(200);
  proc.stdin.write('\r'); // slack empty
  await sleep(800);

  // Exit
  proc.stdin.write('\x1B[B'); // Down
  proc.stdin.write('\x1B[B'); // Down
  proc.stdin.write('\x1B[B'); // Down
  proc.stdin.write('\x1B[B'); // Down
  proc.stdin.write('\x1B[B'); // Down to Exit
  proc.stdin.write('\r');

  await new Promise((r) => setTimeout(r, 800));
  proc.kill('SIGTERM');
  writeFileSync('bench-results/tui.log', log.join(''));
}

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


