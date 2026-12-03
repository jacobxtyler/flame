const readConfigFile = require('../readConfigFile');
const writeJsonAtomic = require('../writeJsonAtomic');
const initialConfig = require('./initialConfig.json');

const initConfig = async () => {
  const parsedConfig = await readConfigFile();

  // Add new config pairs if necessary
  for (let key in initialConfig) {
    if (!Object.keys(parsedConfig).includes(key)) {
      parsedConfig[key] = initialConfig[key];
    }
  }

  await writeJsonAtomic('data/config.json', parsedConfig);
};

module.exports = initConfig;
