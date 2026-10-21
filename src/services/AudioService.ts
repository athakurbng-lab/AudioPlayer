import { AudioPlayer, setIsAudioActiveAsync, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Song, PlaybackMode } from '../types';

let player: AudioPlayer | null = null;
let currentQueue: Song[] = [];
let currentIndex = 0;
let unplayedIndices: number[] = [];
let playbackHistory: number[] = [];

type StatusCallback = (info: { playing: boolean; currentTime: number; duration: number; didJustFinish: boolean }) => void;
type TrackChangeCallback = (song: Song | null) => void;
type CompleteCallback = () => void;

let onStatusCb: StatusCallback | null = null;
let onTrackChangeCb: TrackChangeCallback | null = null;
let onCompleteCb: CompleteCallback | null = null;

let prevPlaying = false;
let lastCurrentTime = -1;
let hasHandledCompletion = false;

export async function setupPlayer() {
    await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
        shouldRouteThroughEarpiece: false,
    });
    await setIsAudioActiveAsync(true);
}

export function setOnTrackChange(cb: TrackChangeCallback) { onTrackChangeCb = cb; }
export function setOnPlaybackStatus(cb: StatusCallback) { onStatusCb = cb; }
export function setOnComplete(cb: CompleteCallback) { onCompleteCb = cb; }

function setupPlayerListeners(p: AudioPlayer) {
    p.addListener('playbackStatusUpdate', (status) => {
        const playing = status.playing;
        const currentTime = status.currentTime;
        const duration = status.duration;

        // Detect finish: native didJustFinish flag, or fallback for edge cases
        const didJustFinish =
            Boolean(status.didJustFinish) ||
            (prevPlaying && !playing && duration > 0 && Math.abs(currentTime - duration) < 1.0);

        onStatusCb?.({ playing, currentTime, duration, didJustFinish });

        if (playing && !prevPlaying) {
            activateKeepAwakeAsync();
        } else if (!playing && prevPlaying && !didJustFinish) {
            deactivateKeepAwake();
        }

        if (didJustFinish && !hasHandledCompletion && onCompleteCb) {
            hasHandledCompletion = true;
            onCompleteCb();
        }

        prevPlaying = playing;
        lastCurrentTime = currentTime;
    });
}

async function loadAndPlay(song: Song) {
    if (!song || !song.filePath) return;
    try {
        hasHandledCompletion = false;
        prevPlaying = false;

        if (player) {
            player.pause();
            player.replace({ uri: encodeURI(song.filePath) });
        } else {
            player = createAudioPlayer({ uri: encodeURI(song.filePath) }, { updateInterval: 1000 });
            setupPlayerListeners(player);
        }

        player.setActiveForLockScreen(true, {
            title: song.displayName,
            artist: song.artist ?? 'Unknown',
        });

        // Play immediately without yielding to JS timer to avoid Doze suspension
        player.play();
        onTrackChangeCb?.(song);
    } catch (e) {
        console.warn('[AudioService] loadAndPlay error:', e);
    }
}

export async function playQueue(queue: Song[], startIndex = 0) {
    if (!queue || queue.length === 0) return;
    const validIndex = Math.max(0, Math.min(startIndex, queue.length - 1));
    currentQueue = queue;
    currentIndex = validIndex;
    playbackHistory = [validIndex];
    unplayedIndices = queue.map((_, i) => i).filter((i) => i !== validIndex);
    await loadAndPlay(queue[validIndex]);
}

export function play() { player?.play(); }
export function pause() {
    player?.pause();
    deactivateKeepAwake();
}

export async function seekTo(seconds: number): Promise<void> {
    if (!player) return;
    hasHandledCompletion = false;
    await player.seekTo(seconds);
}

export async function setSpeed(rate: number) {
    if (!player) return;
    player.setPlaybackRate(rate);
}

export async function skipToNext(mode: PlaybackMode | 'off' | 'one' | 'all' = 'off', shuffle = false) {
    if (!player || currentQueue.length === 0) return;

    // Handle backwards compatibility if legacy (repeat, shuffle) is passed
    const effectiveMode: PlaybackMode =
        mode === 'shuffle' || shuffle ? 'shuffle' : (mode as PlaybackMode);

    if (effectiveMode === 'one') {
        hasHandledCompletion = false;
        await player.seekTo(0);
        player.play();
        return;
    }

    if (effectiveMode === 'shuffle') {
        if (currentQueue.length <= 1) {
            hasHandledCompletion = false;
            await player.seekTo(0);
            player.play();
            return;
        }

        // Replenish unplayed pool if exhausted
        if (unplayedIndices.length === 0) {
            unplayedIndices = currentQueue
                .map((_, i) => i)
                .filter((i) => i !== currentIndex);
        }

        // Pick a random unplayed track
        const randomPick = Math.floor(Math.random() * unplayedIndices.length);
        const nextIndex = unplayedIndices[randomPick];
        unplayedIndices.splice(randomPick, 1);

        currentIndex = nextIndex;
        playbackHistory.push(currentIndex);
        if (playbackHistory.length > 50) playbackHistory.shift();
    } else {
        if (currentIndex + 1 >= currentQueue.length && effectiveMode === 'off') {
            hasHandledCompletion = true;
            deactivateKeepAwake();
            player?.pause();
            return;
        }

        currentIndex = (currentIndex + 1) % currentQueue.length;
        playbackHistory.push(currentIndex);
        if (playbackHistory.length > 50) playbackHistory.shift();
    }

    await loadAndPlay(currentQueue[currentIndex]);
}

export async function skipToPrevious() {
    if (!player || currentQueue.length === 0) return;

    // Rewind to beginning if song has been playing for more than 3 seconds
    if (player.currentTime > 3) {
        await player.seekTo(0);
        player.play();
        return;
    }

    if (playbackHistory.length > 1) {
        playbackHistory.pop(); // Pop current song
        currentIndex = playbackHistory[playbackHistory.length - 1];
    } else {
        currentIndex = Math.max(0, currentIndex - 1);
    }

    await loadAndPlay(currentQueue[currentIndex]);
}

export function getCurrentSong(): Song | null {
    return currentQueue[currentIndex] ?? null;
}

export function getStatus() {
    if (!player) return null;
    return {
        playing: player.playing,
        currentTime: player.currentTime,
        duration: player.duration,
    };
}
