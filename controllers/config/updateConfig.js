const asyncWrapper = require('../../middleware/asyncWrapper');
const loadConfig = require('../../utils/loadConfig');
const writeJsonAtomic = require('../../utils/writeJsonAtomic');

// @desc      Update config
// @route     PUT /api/config/
// @access    Public
const updateConfig = asyncWrapper(async (req, res, next) => {
  const existingConfig = await loadConfig();

  const newConfig = {
    ...existingConfig,
    ...req.body,
  };

  await writeJsonAtomic('data/config.json', newConfig);

  res.status(200).send({
    success: true,
    data: newConfig,
  });
});

module.exports = updateConfig;
