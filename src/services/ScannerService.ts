import * as MediaLibrary from 'expo-media-library';
import { upsertSong } from '../database/db';
import { Song } from '../types';

export async function requestMediaPermission(): Promise<boolean> {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    return status === 'granted';
}

export async function scanAudioFiles(): Promise<Song[]> {
    const results: Song[] = [];
    let after: string | undefined = undefined;
    let hasMore = true;

    while (hasMore) {
        const page = await MediaLibrary.getAssetsAsync({
            mediaType: MediaLibrary.MediaType.audio,
            first: 100,
            after,
        });

        for (const asset of page.assets) {
            const song = await upsertSong({
                filePath: asset.uri,
                displayName: asset.filename.replace(/\.[^/.]+$/, ''),
                artist: undefined,
                album: undefined,
                artwork: undefined,
                duration: Math.round(asset.duration * 1000),
                addedAt: asset.creationTime,
            });
            results.push(song);
        }

        if (page.hasNextPage) {
            after = page.endCursor;
        } else {
            hasMore = false;
        }
    }

    return results;
}
