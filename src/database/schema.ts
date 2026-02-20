export const CREATE_SONGS_TABLE = `
  CREATE TABLE IF NOT EXISTS songs (
    id TEXT PRIMARY KEY,
    filePath TEXT UNIQUE NOT NULL,
    displayName TEXT NOT NULL,
    artist TEXT,
    album TEXT,
    artwork TEXT,
    duration INTEGER DEFAULT 0,
    addedAt INTEGER NOT NULL
  );
`;

export const CREATE_PLAYLISTS_TABLE = `
  CREATE TABLE IF NOT EXISTS playlists (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    parentPlaylistId TEXT,
    sortKey TEXT DEFAULT 'dateAdded',
    sortOrder TEXT DEFAULT 'desc',
    createdAt INTEGER NOT NULL
  );
`;

export const CREATE_PLAYLIST_SONGS_TABLE = `
  CREATE TABLE IF NOT EXISTS playlist_songs (
    playlistId TEXT NOT NULL,
    songId TEXT NOT NULL,
    addedAt INTEGER NOT NULL,
    PRIMARY KEY (playlistId, songId),
    FOREIGN KEY (playlistId) REFERENCES playlists(id) ON DELETE CASCADE,
    FOREIGN KEY (songId) REFERENCES songs(id) ON DELETE CASCADE
  );
`;

export const CREATE_SONG_STATE_TABLE = `
  CREATE TABLE IF NOT EXISTS song_state (
    songId TEXT PRIMARY KEY,
    lastPosition INTEGER DEFAULT 0,
    lastPlayedAt INTEGER DEFAULT 0,
    playCount INTEGER DEFAULT 0,
    FOREIGN KEY (songId) REFERENCES songs(id) ON DELETE CASCADE
  );
`;

export const CREATE_BOOKMARKS_TABLE = `
  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    songId TEXT NOT NULL,
    label TEXT NOT NULL,
    positionMs INTEGER NOT NULL,
    createdAt INTEGER NOT NULL,
    FOREIGN KEY (songId) REFERENCES songs(id) ON DELETE CASCADE
  );
`;

export const ALL_TABLES = [
  CREATE_SONGS_TABLE,
  CREATE_PLAYLISTS_TABLE,
  CREATE_PLAYLIST_SONGS_TABLE,
  CREATE_SONG_STATE_TABLE,
  CREATE_BOOKMARKS_TABLE,
];
