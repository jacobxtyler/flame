const { copyFile, readFile } = require('fs/promises');
const checkFileExists = require('./checkFileExists');
const writeJsonAtomic = require('./writeJsonAtomic');
const Logger = require('./Logger');
const logger = new Logger();

const defaultConfig = require('./init/initialConfig.json');

// Read and parse the config file. A missing, empty or corrupt file is
// replaced with the defaults (a corrupt file is kept as *.corrupt-<ts>).
const readConfigFile = async (path = 'data/config.json') => {
  if (await checkFileExists(path)) {
    const raw = await readFile(path, 'utf-8');

    if (raw.trim() !== '') {
      try {
        return JSON.parse(raw);
      } catch (err) {
        const backup = `${path}.corrupt-${Date.now()}`;
        await copyFile(path, backup);
        logger.log(
          `${path} is not valid JSON (${err.message}); saved copy to ${backup}`,
          'ERROR'
        );
      }
    } else {
      logger.log(`${path} is empty`, 'ERROR');
    }

    logger.log(`Resetting ${path} to defaults`, 'ERROR');
  }

  const config = { ...defaultConfig };
  await writeJsonAtomic(path, config);
  return config;
};

module.exports = readConfigFile;
