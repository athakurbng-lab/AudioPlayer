import * as SQLite from 'expo-sqlite';
import { ALL_TABLES } from './schema';
import { Song, Playlist, SongState, Bookmark } from '../types';
import uuid from '../utils/uuid';

let db: SQLite.SQLiteDatabase;

export async function initDB() {
    db = await SQLite.openDatabaseAsync('audioplayer.db');
    await db.execAsync('PRAGMA journal_mode = WAL;');
    await db.execAsync('PRAGMA foreign_keys = ON;');
    for (const sql of ALL_TABLES) {
        await db.execAsync(sql);
    }
}

export function getDB() {
    return db;
}

// ─── SONGS ───────────────────────────────────────────────────────────────────

export async function upsertSong(song: Omit<Song, 'id'> & { id?: string }): Promise<Song> {
    const id = song.id || uuid();
    await db.runAsync(
        `INSERT INTO songs (id, filePath, displayName, artist, album, artwork, duration, addedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(filePath) DO UPDATE SET
       artist = excluded.artist,
       album = excluded.album,
       artwork = excluded.artwork,
       duration = excluded.duration;`,
        [id, song.filePath, song.displayName, song.artist ?? null, song.album ?? null, song.artwork ?? null, song.duration, song.addedAt]
    );
    const result = await db.getFirstAsync<Song>('SELECT * FROM songs WHERE filePath = ?', [song.filePath]);
    return result!;
}

export async function getAllSongs(): Promise<Song[]> {
    return db.getAllAsync<Song>('SELECT * FROM songs ORDER BY displayName COLLATE NOCASE ASC');
}

export async function getSongById(id: string): Promise<Song | null> {
    return db.getFirstAsync<Song>('SELECT * FROM songs WHERE id = ?', [id]);
}

export async function renameSong(id: string, displayName: string): Promise<void> {
    await db.runAsync('UPDATE songs SET displayName = ? WHERE id = ?', [displayName, id]);
}

export async function deleteSong(id: string): Promise<void> {
    await db.runAsync('DELETE FROM songs WHERE id = ?', [id]);
}

// ─── PLAYLISTS ────────────────────────────────────────────────────────────────

export async function createPlaylist(name: string, parentPlaylistId: string | null = null): Promise<Playlist> {
    const id = uuid();
    const now = Date.now();
    await db.runAsync(
        'INSERT INTO playlists (id, name, parentPlaylistId, sortKey, sortOrder, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        [id, name, parentPlaylistId, 'dateAdded', 'desc', now]
    );
    return { id, name, parentPlaylistId, sortKey: 'dateAdded', sortOrder: 'desc', createdAt: now };
}

export async function getRootPlaylists(): Promise<Playlist[]> {
    return db.getAllAsync<Playlist>('SELECT * FROM playlists WHERE parentPlaylistId IS NULL ORDER BY name COLLATE NOCASE ASC');
}

export async function getChildPlaylists(parentId: string): Promise<Playlist[]> {
    return db.getAllAsync<Playlist>('SELECT * FROM playlists WHERE parentPlaylistId = ? ORDER BY name COLLATE NOCASE ASC', [parentId]);
}

export async function getAllPlaylists(): Promise<Playlist[]> {
    return db.getAllAsync<Playlist>('SELECT * FROM playlists ORDER BY name COLLATE NOCASE ASC');
}

export async function renamePlaylist(id: string, name: string): Promise<void> {
    await db.runAsync('UPDATE playlists SET name = ? WHERE id = ?', [name, id]);
}

export async function deletePlaylist(id: string): Promise<void> {
    await db.runAsync('DELETE FROM playlists WHERE id = ?', [id]);
}

export async function updatePlaylistSort(id: string, sortKey: string, sortOrder: string): Promise<void> {
    await db.runAsync('UPDATE playlists SET sortKey = ?, sortOrder = ? WHERE id = ?', [sortKey, sortOrder, id]);
}

// ─── PLAYLIST SONGS ───────────────────────────────────────────────────────────

export async function addSongToPlaylist(playlistId: string, songId: string): Promise<boolean> {
    const existing = await db.getFirstAsync(
        'SELECT 1 FROM playlist_songs WHERE playlistId = ? AND songId = ?',
        [playlistId, songId]
    );
    if (existing) return false; // duplicate, skip
    await db.runAsync(
        'INSERT INTO playlist_songs (playlistId, songId, addedAt) VALUES (?, ?, ?)',
        [playlistId, songId, Date.now()]
    );
    return true;
}

export async function removeSongFromPlaylist(playlistId: string, songId: string): Promise<void> {
    await db.runAsync('DELETE FROM playlist_songs WHERE playlistId = ? AND songId = ?', [playlistId, songId]);
}

export async function getSongsInPlaylist(playlistId: string, sortKey: string = 'dateAdded', sortOrder: string = 'desc'): Promise<Song[]> {
    const sortMap: Record<string, string> = {
        name: 's.displayName COLLATE NOCASE',
        dateAdded: 'ps.addedAt',
        lastPlayed: 'COALESCE(ss.lastPlayedAt, 0)',
        playCount: 'COALESCE(ss.playCount, 0)',
    };
    const col = sortMap[sortKey] ?? 'ps.addedAt';
    const dir = sortOrder === 'asc' ? 'ASC' : 'DESC';
    return db.getAllAsync<Song>(
        `SELECT s.* FROM songs s
     INNER JOIN playlist_songs ps ON ps.songId = s.id
     LEFT JOIN song_state ss ON ss.songId = s.id
     WHERE ps.playlistId = ?
     ORDER BY ${col} ${dir}`,
        [playlistId]
    );
}

// ─── SONG STATE ───────────────────────────────────────────────────────────────

export async function getSongState(songId: string): Promise<SongState | null> {
    return db.getFirstAsync<SongState>('SELECT * FROM song_state WHERE songId = ?', [songId]);
}

export async function updateLastPosition(songId: string, position: number): Promise<void> {
    const now = Date.now();
    await db.runAsync(
        `INSERT INTO song_state (songId, lastPosition, lastPlayedAt, playCount) VALUES (?, ?, ?, 0)
     ON CONFLICT(songId) DO UPDATE SET lastPosition = excluded.lastPosition, lastPlayedAt = excluded.lastPlayedAt;`,
        [songId, position, now]
    );
}

export async function incrementPlayCount(songId: string): Promise<void> {
    await db.runAsync(
        `INSERT INTO song_state (songId, lastPosition, lastPlayedAt, playCount) VALUES (?, 0, ?, 1)
     ON CONFLICT(songId) DO UPDATE SET playCount = playCount + 1, lastPlayedAt = ?;`,
        [songId, Date.now(), Date.now()]
    );
}

export async function getMostPlayedSongs(limit = 50): Promise<Song[]> {
    return db.getAllAsync<Song>(
        `SELECT s.* FROM songs s
     INNER JOIN song_state ss ON ss.songId = s.id
     ORDER BY ss.playCount DESC
     LIMIT ?`,
        [limit]
    );
}

export async function getRecentlyPlayedSongs(limit = 50): Promise<Song[]> {
    return db.getAllAsync<Song>(
        `SELECT s.* FROM songs s
     INNER JOIN song_state ss ON ss.songId = s.id
     WHERE ss.lastPlayedAt > 0
     ORDER BY ss.lastPlayedAt DESC
     LIMIT ?`,
        [limit]
    );
}

// ─── BOOKMARKS ────────────────────────────────────────────────────────────────

export async function addBookmark(songId: string, label: string, positionMs: number): Promise<Bookmark> {
    const id = uuid();
    const now = Date.now();
    await db.runAsync(
        'INSERT INTO bookmarks (id, songId, label, positionMs, createdAt) VALUES (?, ?, ?, ?, ?)',
        [id, songId, label, positionMs, now]
    );
    return { id, songId, label, positionMs, createdAt: now };
}

export async function getBookmarks(songId: string): Promise<Bookmark[]> {
    return db.getAllAsync<Bookmark>('SELECT * FROM bookmarks WHERE songId = ? ORDER BY positionMs ASC', [songId]);
}

export async function deleteBookmark(id: string): Promise<void> {
    await db.runAsync('DELETE FROM bookmarks WHERE id = ?', [id]);
}

export async function getPlaylistTotalDuration(playlistId: string): Promise<number> {
    const query = `
        WITH RECURSIVE playlist_tree(id) AS (
            SELECT id FROM playlists WHERE id = ?
            UNION ALL
            SELECT p.id FROM playlists p
            INNER JOIN playlist_tree pt ON p.parentPlaylistId = pt.id
        )
        SELECT COALESCE(SUM(s.duration), 0) AS totalDuration
        FROM playlist_tree pt
        INNER JOIN playlist_songs ps ON pt.id = ps.playlistId
        INNER JOIN songs s ON ps.songId = s.id
    `;
    const result = await db.getFirstAsync<{ totalDuration: number }>(query, [playlistId]);
    return result?.totalDuration ?? 0;
}
