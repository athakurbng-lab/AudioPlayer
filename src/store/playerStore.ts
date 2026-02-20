import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Song, RepeatMode } from '../types';

interface PlayerStore {
    currentSong: Song | null;
    isPlaying: boolean;
    speed: number;
    repeatMode: RepeatMode;
    shuffle: boolean;
    sleepTimerEnd: number | null;
    positionMs: number;
    durationMs: number;
    setCurrentSong: (song: Song | null) => void;
    setIsPlaying: (v: boolean) => void;
    setSpeed: (v: number) => void;
    setRepeatMode: (v: RepeatMode) => void;
    toggleShuffle: () => void;
    setSleepTimerEnd: (v: number | null) => void;
    setProgress: (pos: number, dur: number) => void;
}

export const usePlayerStore = create<PlayerStore>()(
    persist(
        (set) => ({
            currentSong: null,
            isPlaying: false,
            speed: 1.0,
            repeatMode: 'off',
            shuffle: false,
            sleepTimerEnd: null,
            positionMs: 0,
            durationMs: 0,
            setCurrentSong: (song) => set({ currentSong: song }),
            setIsPlaying: (isPlaying) => set({ isPlaying }),
            setSpeed: (speed) => set({ speed }),
            setRepeatMode: (repeatMode) => set({ repeatMode }),
            toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),
            setSleepTimerEnd: (sleepTimerEnd) => set({ sleepTimerEnd }),
            setProgress: (pos, dur) => set({ positionMs: pos, durationMs: dur }),
        }),
        {
            name: 'player-store',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (s) => ({
                speed: s.speed,
                repeatMode: s.repeatMode,
                shuffle: s.shuffle,
                sleepTimerEnd: s.sleepTimerEnd,
            }),
        }
    )
);
