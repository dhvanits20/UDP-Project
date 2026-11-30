const { preparePlayableGame } = require('./gameExtractor');

/**
 * Legacy helper maintained for compatibility — delegates to unified preparePlayableGame.
 */
const extractGameZip = async (zipWebPath, gameTitle) => {
  const result = await preparePlayableGame({ gameWebUrl: zipWebPath, title: gameTitle });
  return result.game_entry_point;
};

module.exports = { extractGameZip };
