import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/playerStore';
import {
    setOnTrackChange,
    setOnPlaybackStatus,
    setOnComplete,
    skipToNext,
} from './AudioService';
import { updateLastPosition, incrementPlayCount } from '../database/db';
import { Song } from '../types';

export function usePlaybackEvents() {
    const lastSaveRef = useRef<number>(0);
    const songRef = useRef<Song | null>(null);

    useEffect(() => {
        setOnTrackChange((song) => {
            usePlayerStore.getState().setCurrentSong(song);
            songRef.current = song;
        });

        setOnPlaybackStatus(({ playing, currentTime, duration, didJustFinish }) => {
            const state = usePlayerStore.getState();
            state.setIsPlaying(playing);
            
            // Do not overwrite position if a debounced skip is currently accumulating
            if (!state.isSkipping) {
                state.setProgress(currentTime * 1000, duration * 1000);
            }

            const songId = songRef.current?.id;
            if (!songId) return;

            // Save position every ~5 seconds
            const now = Date.now();
            if (now - lastSaveRef.current > 5000) {
                lastSaveRef.current = now;
                updateLastPosition(songId, currentTime * 1000).catch(() => { });
            }
        });

        setOnComplete(async () => {
            const song = songRef.current;
            if (song) {
                const status = getStatus();
                if (status) {
                    const { currentTime, duration } = status;
                    if (duration > 0 && duration - currentTime < 3) {
                        incrementPlayCount(song.id).catch(() => { });
                    }
                }
            }
            const { playbackMode } = usePlayerStore.getState();
            await skipToNext(playbackMode);
        });
    }, []);
}

// Import getStatus here to avoid circular dependency in callback
import { getStatus } from './AudioService';
