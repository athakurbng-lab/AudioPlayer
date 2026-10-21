import { useEffect } from 'react';
import { pause } from './AudioService';
import { usePlayerStore } from '../store/playerStore';

export function startSleepTimer(minutes: number) {
    const end = Date.now() + minutes * 60 * 1000;
    usePlayerStore.getState().setSleepTimerEnd(end);
}

export function cancelSleepTimer() {
    usePlayerStore.getState().setSleepTimerEnd(null);
}

export function useSleepTimer() {
    const sleepTimerEnd = usePlayerStore((s) => s.sleepTimerEnd);

    useEffect(() => {
        if (!sleepTimerEnd) return;
        const remaining = sleepTimerEnd - Date.now();
        if (remaining <= 0) {
            pause();
            cancelSleepTimer();
            return;
        }
        const timer = setTimeout(() => {
            pause();
            cancelSleepTimer();
        }, remaining);
        return () => clearTimeout(timer);
    }, [sleepTimerEnd]);
}
