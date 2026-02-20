import { useEffect, useRef } from 'react';
import TrackPlayer from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';

export function useSleepTimer() {
    const { sleepTimerEnd, setSleepTimerEnd } = usePlayerStore();
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    function startTimer(durationMs: number) {
        clearTimer();
        const end = Date.now() + durationMs;
        setSleepTimerEnd(end);
        timerRef.current = setTimeout(async () => {
            await TrackPlayer.pause();
            setSleepTimerEnd(null);
        }, durationMs);
    }

    function clearTimer() {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        setSleepTimerEnd(null);
    }

    // Restore timer after re-render if end time is in the future
    useEffect(() => {
        if (sleepTimerEnd && sleepTimerEnd > Date.now()) {
            const remaining = sleepTimerEnd - Date.now();
            timerRef.current = setTimeout(async () => {
                await TrackPlayer.pause();
                setSleepTimerEnd(null);
            }, remaining);
        }
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    return { startTimer, clearTimer };
}
