const { rename, unlink, writeFile } = require('fs/promises');

// Write to a temp file and rename over the target, so a crash mid-write
// can never leave the target truncated or empty.
const writeJsonAtomic = async (path, data) => {
  const tmpPath = `${path}.tmp`;

  try {
    await writeFile(tmpPath, JSON.stringify(data));
    await rename(tmpPath, path);
  } catch (err) {
    await unlink(tmpPath).catch(() => {});
    throw err;
  }
};

module.exports = writeJsonAtomic;
