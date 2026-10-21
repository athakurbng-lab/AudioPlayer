import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Song, RepeatMode, PlaybackMode } from '../types';

const PLAYBACK_MODES: PlaybackMode[] = ['off', 'all', 'one', 'shuffle'];

interface PlayerStore {
    currentSong: Song | null;
    isPlaying: boolean;
    speed: number;
    skipTime: number;
    playbackMode: PlaybackMode;
    repeatMode: RepeatMode;
    shuffle: boolean;
    sleepTimerEnd: number | null;
    positionMs: number;
    durationMs: number;
    isSkipping: boolean;
    setCurrentSong: (song: Song | null) => void;
    setIsPlaying: (v: boolean) => void;
    setSpeed: (v: number) => void;
    setSkipTime: (v: number) => void;
    setPlaybackMode: (mode: PlaybackMode) => void;
    cyclePlaybackMode: () => void;
    setRepeatMode: (v: RepeatMode) => void;
    toggleShuffle: () => void;
    setSleepTimerEnd: (v: number | null) => void;
    setProgress: (pos: number, dur: number) => void;
    setIsSkipping: (v: boolean) => void;
}

export const usePlayerStore = create<PlayerStore>()(
    persist(
        (set) => ({
            currentSong: null,
            isPlaying: false,
            speed: 1.0,
            skipTime: 5,
            playbackMode: 'off',
            repeatMode: 'off',
            shuffle: false,
            sleepTimerEnd: null,
            positionMs: 0,
            durationMs: 0,
            isSkipping: false,
            setCurrentSong: (song) => set({ currentSong: song }),
            setIsPlaying: (isPlaying) => set({ isPlaying }),
            setSpeed: (speed) => set({ speed }),
            setSkipTime: (skipTime) => set({ skipTime }),
            setPlaybackMode: (mode) => set({
                playbackMode: mode,
                repeatMode: mode === 'one' ? 'one' : mode === 'all' ? 'all' : 'off',
                shuffle: mode === 'shuffle',
            }),
            cyclePlaybackMode: () => set((s) => {
                const idx = PLAYBACK_MODES.indexOf(s.playbackMode);
                const nextMode = PLAYBACK_MODES[(idx + 1) % PLAYBACK_MODES.length];
                return {
                    playbackMode: nextMode,
                    repeatMode: nextMode === 'one' ? 'one' : nextMode === 'all' ? 'all' : 'off',
                    shuffle: nextMode === 'shuffle',
                };
            }),
            setRepeatMode: (repeatMode) => set({
                repeatMode,
                playbackMode: repeatMode,
                shuffle: false,
            }),
            toggleShuffle: () => set((s) => {
                const nextMode: PlaybackMode = s.playbackMode === 'shuffle' ? 'off' : 'shuffle';
                return {
                    playbackMode: nextMode,
                    repeatMode: 'off',
                    shuffle: nextMode === 'shuffle',
                };
            }),
            setSleepTimerEnd: (sleepTimerEnd) => set({ sleepTimerEnd }),
            setProgress: (pos, dur) => set({ positionMs: pos, durationMs: dur }),
            setIsSkipping: (isSkipping) => set({ isSkipping }),
        }),
        {
            name: 'player-store',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (s) => ({
                speed: s.speed,
                skipTime: s.skipTime,
                playbackMode: s.playbackMode,
                sleepTimerEnd: s.sleepTimerEnd,
            }),
            merge: (persistedState: any, currentState: PlayerStore) => {
                const merged = { ...currentState, ...persistedState };
                // If migrating from legacy storage without explicit playbackMode, default to 'off'
                // to fix the issue where shuffle was previously stuck ON in AsyncStorage.
                if (!persistedState?.playbackMode) {
                    merged.playbackMode = 'off';
                }
                merged.repeatMode = merged.playbackMode === 'one' ? 'one' : merged.playbackMode === 'all' ? 'all' : 'off';
                merged.shuffle = merged.playbackMode === 'shuffle';
                return merged;
            },
        }
    )
);
