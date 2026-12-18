const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const apiFile = path.join(__dirname, 'index.js');
const viteFile = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');

if (!fs.existsSync(viteFile)) {
  console.error('Dependencies are missing. Run `npm install` once, then `npm start`.');
  process.exit(1);
}

const children = [];
let stopping = false;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
}

function launch(label, file, env = process.env) {
  const child = spawn(process.execPath, [file], {
    cwd: root,
    env,
    stdio: 'inherit',
    windowsHide: true
  });
  children.push(child);
  child.on('error', error => {
    console.error(`${label} could not start: ${error.message}`);
    stop(1);
  });
  child.on('exit', code => {
    if (!stopping) {
      console.error(`${label} stopped.`);
      stop(code || 1);
    }
  });
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

launch('API', apiFile, { ...process.env, PORT: '4174' });
launch('Vite', viteFile);
