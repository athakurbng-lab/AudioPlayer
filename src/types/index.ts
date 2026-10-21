export interface Song {
    id: string;
    filePath: string;
    displayName: string;
    artist?: string;
    album?: string;
    artwork?: string;
    duration: number;
    addedAt: number;
}

export interface Playlist {
    id: string;
    name: string;
    parentPlaylistId: string | null;
    sortKey: string;
    sortOrder: string;
    createdAt: number;
}

export interface SongState {
    songId: string;
    lastPosition: number;
    lastPlayedAt: number;
    playCount: number;
}

export interface Bookmark {
    id: string;
    songId: string;
    label: string;
    positionMs: number;
    createdAt: number;
}

export type PlaybackMode = 'off' | 'all' | 'one' | 'shuffle';
export type RepeatMode = 'off' | 'one' | 'all';
export type SortKey = 'name' | 'dateAdded' | 'lastPlayed' | 'playCount';
export type SortOrder = 'asc' | 'desc';

export const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0];
