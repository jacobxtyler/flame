const { readFile, copyFile } = require('fs/promises');
const writeJsonAtomic = require('../../utils/writeJsonAtomic');
const Config = require('../../models/Config');

const up = async (query) => {
  await copyFile('utils/init/initialConfig.json', 'data/config.json');

  const initConfigFile = await readFile('data/config.json', 'utf-8');
  const parsedNewConfig = JSON.parse(initConfigFile);

  const existingConfig = await Config.findAll({ raw: true });

  for (let pair of existingConfig) {
    const { key, value, valueType } = pair;

    let newValue = value;

    if (valueType == 'number') {
      newValue = parseFloat(value);
    } else if (valueType == 'boolean') {
      newValue = value == 1;
    }

    parsedNewConfig[key] = newValue;
  }

  await writeJsonAtomic('data/config.json', parsedNewConfig);

  await query.dropTable('config');
};

const down = async (query) => {};

module.exports = {
  up,
  down,
};
