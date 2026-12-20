const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const bin = path.join(
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'patch-package.cmd' : 'patch-package',
);

if (!fs.existsSync(bin)) {
  process.exit(0);
}

const result = spawnSync(bin, { stdio: 'inherit' });
process.exit(result.status === null ? 1 : result.status);
