const { spawn } = require('child_process');

// Runs a Node script asynchronously. An in-memory MongoDB lives in this process, so the
// event loop must keep running while the child talks to it (execFileSync would deadlock).
function runNode(script, args = [], { env, inherit = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { env, stdio: inherit ? 'inherit' : 'pipe' });
    let output = '';
    if (!inherit) {
      child.stdout.on('data', (d) => (output += d));
      child.stderr.on('data', (d) => (output += d));
    }
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(output);
      else {
        const err = new Error(`${script} exited with code ${code}`);
        err.stdout = output;
        reject(err);
      }
    });
  });
}

module.exports = { runNode };
