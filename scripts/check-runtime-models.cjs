const fs = require('node:fs');
const path = require('node:path');

function validateModel(file) {
  const data = fs.readFileSync(file);
  if (data.toString('utf8', 0, 42).startsWith('version https://git-lfs.github.com/spec/v1')) {
    throw new Error(`${file}: Git LFS pointer found instead of model data. Restore the binary asset before deploying.`);
  }
  if (data.length < 20 || data.toString('ascii', 0, 4) !== 'glTF' ||
      data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) {
    throw new Error(`${file}: invalid or truncated GLB model.`);
  }
}

function checkRuntimeModels(root = path.join(__dirname, '..', 'public', 'models')) {
  const files = [path.join(root, 'space-kit.glb')];
  function collect(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) collect(file);
      else if (entry.name.endsWith('.glb')) files.push(file);
    }
  }
  collect(path.join(root, 'web'));
  for (const file of files) validateModel(file);
  return files.length;
}

if (require.main === module) {
  console.log(`Validated ${checkRuntimeModels()} runtime GLB models.`);
}

module.exports = { validateModel, checkRuntimeModels };
