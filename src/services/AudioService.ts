import { AudioPlayer, setIsAudioActiveAsync, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Song } from '../types';

let player: AudioPlayer | null = null;
let currentQueue: Song[] = [];
let currentIndex = 0;

type StatusCallback = (info: { playing: boolean; currentTime: number; duration: number; didJustFinish: boolean }) => void;
type TrackChangeCallback = (song: Song | null) => void;
type CompleteCallback = () => void;

let onStatusCb: StatusCallback | null = null;
let onTrackChangeCb: TrackChangeCallback | null = null;
let onCompleteCb: CompleteCallback | null = null;

let statusInterval: ReturnType<typeof setInterval> | null = null;
let prevPlaying = false;
let lastCurrentTime = -1;

export async function setupPlayer() {
    await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'mixWithOthers',
        shouldRouteThroughEarpiece: false,
    });
    await setIsAudioActiveAsync(true);
}

export function setOnTrackChange(cb: TrackChangeCallback) { onTrackChangeCb = cb; }
export function setOnPlaybackStatus(cb: StatusCallback) { onStatusCb = cb; }
export function setOnComplete(cb: CompleteCallback) { onCompleteCb = cb; }

function startPolling() {
    stopPolling();
    statusInterval = setInterval(async () => {
        if (!player) return;
        const playing = player.playing;
        const currentTime = player.currentTime;
        const duration = player.duration;

        // Detect finish: was playing, now not playing, at end of track
        const didJustFinish =
            prevPlaying && !playing && duration > 0 && Math.abs(currentTime - duration) < 0.5;

        onStatusCb?.({ playing, currentTime, duration, didJustFinish });

        if (didJustFinish && onCompleteCb) {
            onCompleteCb();
        }

        prevPlaying = playing;
        lastCurrentTime = currentTime;
    }, 1000);
}

function stopPolling() {
    if (statusInterval) { clearInterval(statusInterval); statusInterval = null; }
}

async function loadAndPlay(song: Song) {
    stopPolling();
    try {
        prevPlaying = false;

        if (player) {
            player.pause();
            player.replace({ uri: encodeURI(song.filePath) });
        } else {
            player = createAudioPlayer({ uri: encodeURI(song.filePath) }, { updateInterval: 1000 });
        }

        // Give it a moment to initialise then play
        await new Promise((r) => setTimeout(r, 300));
        player.play();
        onTrackChangeCb?.(song);
        startPolling();
    } catch (e) {
        console.warn('[AudioService] loadAndPlay error:', e);
    }
}

export async function playQueue(queue: Song[], startIndex = 0) {
    currentQueue = queue;
    currentIndex = startIndex;
    await loadAndPlay(queue[startIndex]);
}

export function play() { player?.play(); }
export function pause() { player?.pause(); }

export async function seekTo(seconds: number) {
    if (!player) return;
    player.seekTo(seconds);
}

export async function setSpeed(rate: number) {
    if (!player) return;
    player.setPlaybackRate(rate);
}

export async function skipToNext(repeat: 'off' | 'one' | 'all' = 'off', shuffle = false) {
    if (!player || currentQueue.length === 0) return;
    if (repeat === 'one') {
        player.seekTo(0);
        player.play();
        return;
    }
    if (shuffle) {
        currentIndex = Math.floor(Math.random() * currentQueue.length);
    } else {
        currentIndex = (currentIndex + 1) % currentQueue.length;
        if (currentIndex === 0 && repeat === 'off') {
            player?.pause();
            return;
        }
    }
    await loadAndPlay(currentQueue[currentIndex]);
}

export async function skipToPrevious() {
    if (!player || currentQueue.length === 0) return;
    currentIndex = Math.max(0, currentIndex - 1);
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
