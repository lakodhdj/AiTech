import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const rootDirectory = process.cwd();
const viteScript = resolve(rootDirectory, 'node_modules/vite/bin/vite.js');
const serverScript = resolve(rootDirectory, 'server/server.js');

const childProcesses = [];
let shuttingDown = false;

function startProcess(label, args) {
  const child = spawn(process.execPath, args, {
    cwd: rootDirectory,
    stdio: 'inherit',
  });

  child.on('exit', (code) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    for (const processHandle of childProcesses) {
      if (processHandle.pid && processHandle.pid !== child.pid) {
        processHandle.kill();
      }
    }

    process.exit(code ?? 0);
  });

  childProcesses.push(child);
  console.log(`${label} started (pid: ${child.pid})`);
}

function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  for (const child of childProcesses) {
    child.kill();
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startProcess('API server', ['--disable-warning=ExperimentalWarning', serverScript]);
startProcess('Vite dev server', [viteScript]);
