const { readFile } = require('fs/promises');
const readConfigFile = require('../readConfigFile');
const writeJsonAtomic = require('../writeJsonAtomic');

const normalizeTheme = async () => {
  // open main config file
  const config = await readConfigFile();

  // open default themes file
  const themesFile = await readFile('utils/init/themes.json', 'utf8');
  const { themes } = JSON.parse(themesFile);

  // find theme
  const theme = themes.find((t) => t.name === config.defaultTheme);

  if (theme) {
    // save theme in new format
    // PAB - primary;accent;background
    const { primary: p, accent: a, background: b } = theme.colors;
    const normalizedTheme = `${p};${a};${b}`;

    await writeJsonAtomic('data/config.json', {
      ...config,
      defaultTheme: normalizedTheme,
    });
  }
};

module.exports = normalizeTheme;
