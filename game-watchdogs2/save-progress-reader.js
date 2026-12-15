'use strict';

const fs = require('node:fs');

function createSaveProgressReader({ readContent = filePath => fs.promises.readFile(filePath), extractProgress }) {
  if (typeof readContent !== 'function' || typeof extractProgress !== 'function') {
    throw new Error('A save progress reader requires readContent and extractProgress functions.');
  }

  return async function readProgress(filePath, save) {
    try {
      const content = await readContent(filePath, save);
      return await extractProgress(content, filePath, save);
    } catch {
      return undefined;
    }
  };
}

module.exports = { createSaveProgressReader };
