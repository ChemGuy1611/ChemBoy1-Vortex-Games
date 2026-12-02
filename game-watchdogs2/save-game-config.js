'use strict';

const { adapter } = require('./save-games-core.js');

module.exports = {
  gameId: 'watchdogs2',
  gameName: 'Watch Dogs 2',
  icon: 'savegame',
  menuTitle: 'Save games',
  pageTitle: 'Saves',
  pageId: 'watchdogs2-savegames',
  description: 'Sources: Ubisoft Connect and Epic cloud, Steam, Vortex backups, mods, and added folders.',
  priority: 50,
  liveSourceName: 'Ubisoft Connect',
  saveExtension: '.save',
  importExtensions: ['save', 'zip', '7z', 'rar'],
  addLocationTitle: 'Add a save location with numbered .save files or a 2688/3619 folder',
  noLocationsMessage: 'No save locations were found. Add a folder containing numbered .save files or a 2688/3619 folder.',
  defaultVersionId: '2688',
  versions: [
    { id: '2688', folder: '2688', label: 'Ubisoft Connect / Epic cloud (2688)' },
    { id: '3619', folder: '3619', label: 'Steam via Ubisoft Connect (3619)' },
  ],
  adapter,
};
