import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Modal, TextInput,
    FlatList, ScrollView, Dimensions, Image, Pressable, Animated,
    InteractionManager, KeyboardAvoidingView, Platform
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useColors } from '../store/themeStore';
import { usePlayerStore } from '../store/playerStore';
import {
    play, pause, seekTo, setSpeed, skipToNext, skipToPrevious, getStatus,
} from '../services/AudioService';
import { setOnPlaybackStatus } from '../services/AudioService';
import { addBookmark, getBookmarks, deleteBookmark } from '../database/db';
import { Bookmark, PlaybackMode } from '../types';
import { Spacing, Fonts, Radius } from '../theme';
import { Spacing as SP } from '../theme';
import { SPEED_OPTIONS } from '../types';

const { width } = Dimensions.get('window');

function formatTime(ms: number) {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return `${m}:${(s % 60).toString().padStart(2, '0')}`;
}

export default function PlayerScreen({ navigation }: any) {
    const colors = useColors();
    const currentSong = usePlayerStore(s => s.currentSong);
    const isPlaying = usePlayerStore(s => s.isPlaying);
    const setIsPlaying = usePlayerStore(s => s.setIsPlaying);
    const speed = usePlayerStore(s => s.speed);
    const storeSetSpeed = usePlayerStore(s => s.setSpeed);
    const playbackMode = usePlayerStore(s => s.playbackMode);
    const cyclePlaybackMode = usePlayerStore(s => s.cyclePlaybackMode);
    const sleepTimerEnd = usePlayerStore(s => s.sleepTimerEnd);
    const setSleepTimerEnd = usePlayerStore(s => s.setSleepTimerEnd);
    const setProgress = usePlayerStore(s => s.setProgress);
    const skipTime = usePlayerStore(s => s.skipTime);

    const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
    const [showBookmarks, setShowBookmarks] = useState(false);
    const [showSpeedPicker, setShowSpeedPicker] = useState(false);
    const [showSleepTimer, setShowSleepTimer] = useState(false);
    const [bookmarkLabel, setBookmarkLabel] = useState('');
    const [addBookmarkVisible, setAddBookmarkVisible] = useState(false);
    const [sleepMinutes, setSleepMinutes] = useState('30');
    const [countdown, setCountdown] = useState('');
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        const task = InteractionManager.runAfterInteractions(() => {
            setIsReady(true);
        });
        return () => task.cancel();
    }, []);
    const tapCountRef = useRef(0);
    const tapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastTapSideRef = useRef<'left' | 'right'>('right');
    const [skipIndicator, setSkipIndicator] = useState<{ side: 'left' | 'right', time: number, visible: boolean }>({ side: 'left', time: 5, visible: false });
    const skipAnim = useRef(new Animated.Value(0)).current;
    const skipAccumulator = useRef<number>(0);
    const skipTimeout = useRef<NodeJS.Timeout | null>(null);
    const skipBaseTime = useRef<number | null>(null);

    function showSkipIndicator(side: 'left' | 'right', time: number) {
        setSkipIndicator({ side, time, visible: true });
        skipAnim.setValue(1);
        Animated.timing(skipAnim, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
        }).start(({ finished }) => {
            if (finished) {
                setSkipIndicator((s) => ({ ...s, visible: false }));
            }
        });
    }

    const [bookmarkPosition, setBookmarkPosition] = useState<number | null>(null);

    // Unmount cleanup to prevent leaking pending skip states or timeouts
    useEffect(() => {
        return () => {
            if (skipTimeout.current) {
                clearTimeout(skipTimeout.current);
                skipTimeout.current = null;
                skipBaseTime.current = null;
                skipAccumulator.current = 0;
                usePlayerStore.getState().setIsSkipping(false);
            }
            if (tapTimeoutRef.current) {
                clearTimeout(tapTimeoutRef.current);
                tapTimeoutRef.current = null;
            }
        };
    }, []);

    // Load bookmarks and cancel pending skips on track change
    useEffect(() => {
        if (currentSong) getBookmarks(currentSong.id).then(setBookmarks);

        if (skipTimeout.current) {
            clearTimeout(skipTimeout.current);
            skipTimeout.current = null;
            skipBaseTime.current = null;
            skipAccumulator.current = 0;
            usePlayerStore.getState().setIsSkipping(false);
        }
    }, [currentSong?.id]);

    // Sleep timer countdown
    useEffect(() => {
        if (!sleepTimerEnd) { setCountdown(''); return; }
        const id = setInterval(() => {
            const rem = Math.max(0, sleepTimerEnd - Date.now());
            if (rem === 0) {
                pause();
                setSleepTimerEnd(null);
                clearInterval(id);
                setCountdown('');
            } else {
                const m = Math.floor(rem / 60000);
                const s = Math.floor((rem % 60000) / 1000);
                setCountdown(`${m}:${s.toString().padStart(2, '0')}`);
            }
        }, 1000);
        return () => clearInterval(id);
    }, [sleepTimerEnd]);

    async function handlePlayPause() {
        if (isPlaying) {
            setIsPlaying(false);
            pause();
        } else {
            setIsPlaying(true);
            play();
        }
    }

    async function handleSetSpeed(s: number) {
        storeSetSpeed(s);
        await setSpeed(s);
        setShowSpeedPicker(false);
    }

    function openAddBookmarkModal() {
        setBookmarkPosition(usePlayerStore.getState().positionMs);
        setAddBookmarkVisible(true);
    }

    async function handleAddBookmark() {
        if (!currentSong || !bookmarkLabel.trim()) return;
        const targetPos = bookmarkPosition ?? usePlayerStore.getState().positionMs;
        await addBookmark(currentSong.id, bookmarkLabel.trim(), targetPos);
        const updated = await getBookmarks(currentSong.id);
        setBookmarks(updated);
        setBookmarkLabel('');
        setBookmarkPosition(null);
        setAddBookmarkVisible(false);
    }

    async function handleDeleteBookmark(id: string) {
        await deleteBookmark(id);
        if (currentSong) setBookmarks(await getBookmarks(currentSong.id));
    }

    async function handleJumpToBookmark(bm: Bookmark) {
        await seekTo(bm.positionMs / 1000);
        setShowBookmarks(false);
    }

    function handleStartSleepTimer() {
        const m = parseInt(sleepMinutes, 10);
        if (isNaN(m) || m <= 0) return;
        setSleepTimerEnd(Date.now() + m * 60 * 1000);
        setShowSleepTimer(false);
    }

    function triggerSkip(amountSecs: number, side: 'left' | 'right') {
        const { positionMs, durationMs, setIsSkipping } = usePlayerStore.getState();
        const status = getStatus();
        const currentSecs = status ? status.currentTime : positionMs / 1000;
        const durSecs = status ? status.duration : durationMs / 1000;

        if (skipTimeout.current) {
            clearTimeout(skipTimeout.current);
        }

        if (skipBaseTime.current === null) {
            skipBaseTime.current = currentSecs;
        }

        setIsSkipping(true);

        skipAccumulator.current += amountSecs;
        let newSecs = skipBaseTime.current + skipAccumulator.current;
        
        if (newSecs < 0) newSecs = 0;
        if (durSecs && newSecs > durSecs) newSecs = durSecs - 0.1;

        // UI instantly updates
        setProgress(newSecs * 1000, durationMs);
        
        // Show indicator with total accumulated time so far
        showSkipIndicator(side, Math.abs(skipAccumulator.current));

        // Debounce native seek
        skipTimeout.current = setTimeout(async () => {
            await seekTo(newSecs);
            skipTimeout.current = null;
            skipBaseTime.current = null;
            skipAccumulator.current = 0;
            setIsSkipping(false);
        }, 500);
    }

    async function skipBackward() {
        triggerSkip(-skipTime, 'left');
    }

    async function skipForward() {
        triggerSkip(skipTime, 'right');
    }

    function handleArtworkPress(e: any) {
        const { locationX } = e.nativeEvent;
        const artworkWidth = width - Spacing.xl * 2;
        const side = locationX < artworkWidth / 2 ? 'left' : 'right';

        // Reset count if they switch sides while tapping
        if (lastTapSideRef.current !== side) {
            tapCountRef.current = 0;
            lastTapSideRef.current = side;
        }

        tapCountRef.current += 1;
        const taps = tapCountRef.current;

        if (tapTimeoutRef.current) {
            clearTimeout(tapTimeoutRef.current);
        }

        // Instantly trigger skip on every tap after the first.
        // Even taps add skipTime. Odd taps add 0 (just to keep the debouncer and UI alive).
        if (taps >= 2) {
            const isEven = taps % 2 === 0;
            const amount = isEven ? skipTime : 0;
            if (side === 'left') {
                triggerSkip(-amount, 'left');
            } else {
                triggerSkip(amount, 'right');
            }
        }

        // Reset the tap counter if the user stops tapping for 500ms
        tapTimeoutRef.current = setTimeout(() => {
            tapCountRef.current = 0;
        }, 500);
    }

    const MODE_ICONS: Record<PlaybackMode, string> = { off: '➡️', all: '🔁', one: '🔂', shuffle: '🔀' };
    const MODE_BADGES: Record<PlaybackMode, string | null> = { off: null, all: '∞', one: '1', shuffle: null };

    return (
        <View style={[styles.screen, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity 
                    testID="btn-player-back"
                    accessibilityLabel="Close Player"
                    onPress={() => {
                        if (navigation.canGoBack()) {
                            navigation.goBack();
                        } else {
                            navigation.navigate('Main');
                        }
                    }} 
                    style={styles.backBtn}
                >
                    <Text style={{ color: colors.text, fontSize: 22 }}>‹</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.textMuted }]}>Now Playing</Text>
                <TouchableOpacity 
                    testID="btn-header-bookmarks"
                    accessibilityLabel="View Bookmarks"
                    onPress={() => setShowBookmarks(true)} 
                    style={styles.backBtn}
                >
                    <Text style={{ color: colors.primary, fontSize: 18 }}>🔖</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    testID="btn-header-sleep"
                    accessibilityLabel="Header Sleep Timer"
                    onPress={() => setShowSleepTimer(true)} 
                    style={styles.menuBtn}
                >
                    <Text style={{ color: colors.textMuted, fontSize: 18 }}>🌙 {countdown}</Text>
                </TouchableOpacity>
            </View>

            {!isReady ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: colors.textMuted }}>Loading...</Text>
                </View>
            ) : (
                <>

            {/* Artwork */}
            <Pressable onPress={handleArtworkPress}>
                <View style={[styles.artwork, { backgroundColor: colors.surfaceElevated, overflow: 'hidden' }]}>
                    <Text style={{ fontSize: 80 }}>♪</Text>
                    {skipIndicator.visible && (
                        <Animated.View 
                            pointerEvents="none"
                            style={[
                                styles.skipIndicatorOverlay,
                                skipIndicator.side === 'left' ? { left: 0 } : { right: 0 },
                                { opacity: skipAnim }
                            ]}
                        >
                            <View style={[
                                styles.skipIndicatorRipple,
                                skipIndicator.side === 'left' ? { borderTopRightRadius: 1000, borderBottomRightRadius: 1000 } : { borderTopLeftRadius: 1000, borderBottomLeftRadius: 1000 }
                            ]}>
                                <Text style={styles.skipIndicatorText}>
                                    {skipIndicator.side === 'left' ? '-' : '+'}{skipIndicator.time}s
                                </Text>
                            </View>
                        </Animated.View>
                    )}
                </View>
            </Pressable>

            {/* Song info */}
            <View style={styles.infoRow}>
                <View style={{ flex: 1 }}>
                    <Text style={[styles.songTitle, { color: colors.text }]} numberOfLines={2}>
                        {currentSong?.displayName ?? 'No Song'}
                    </Text>
                    <Text style={[styles.artist, { color: colors.textSecondary }]} numberOfLines={1}>
                        {currentSong?.artist ?? 'Unknown Artist'}
                    </Text>
                </View>
            </View>

            {/* Seek Bar */}
            <ProgressBar />

            {/* Controls */}
            <View style={styles.controls}>
                <TouchableOpacity 
                    testID="btn-cycle-mode"
                    accessibilityLabel="Cycle Playback Mode"
                    onPress={cyclePlaybackMode} 
                    style={styles.sideBtn}
                >
                    <Text style={{ color: playbackMode !== 'off' ? colors.primary : colors.textMuted, fontSize: 20 }}>
                        {MODE_ICONS[playbackMode]}
                    </Text>
                    {MODE_BADGES[playbackMode] && <Text style={[styles.badge, { color: colors.primary }]}>{MODE_BADGES[playbackMode]}</Text>}
                </TouchableOpacity>

                <TouchableOpacity 
                    testID="btn-previous"
                    accessibilityLabel="Previous Track"
                    onPress={() => skipToPrevious()} 
                    style={styles.ctrlBtn}
                >
                    <Text style={{ color: colors.text, fontSize: 26 }}>⏮</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    testID="btn-play-pause"
                    accessibilityLabel="Play Pause"
                    onPress={handlePlayPause} 
                    style={[styles.playBtn, { backgroundColor: colors.primary }]}
                >
                    {isPlaying ? (
                        <View style={styles.pauseBars}>
                            <View style={styles.pauseBar} />
                            <View style={styles.pauseBar} />
                        </View>
                    ) : (
                        <View style={styles.playTriangle} />
                    )}
                </TouchableOpacity>

                <TouchableOpacity 
                    testID="btn-next"
                    accessibilityLabel="Next Track"
                    onPress={() => skipToNext(playbackMode)} 
                    style={styles.ctrlBtn}
                >
                    <Text style={{ color: colors.text, fontSize: 26 }}>⏭</Text>
                </TouchableOpacity>

                {/* Symmetrical spacer to keep play controls centered */}
                <View style={styles.sideBtn} />
            </View>

            {/* Bottom Row: Speed / Sleep Timer */}
            <View style={styles.bottomRow}>
                <TouchableOpacity 
                    testID="btn-speed-picker"
                    accessibilityLabel="Playback Speed"
                    onPress={() => setShowSpeedPicker(true)} 
                    style={[styles.pill, { borderColor: colors.primary }]}
                >
                    <Text style={{ color: colors.primary, fontSize: Fonts.sizes.sm, fontWeight: '700' }}>{speed}×</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    testID="btn-add-bookmark"
                    accessibilityLabel="Add Bookmark"
                    onPress={openAddBookmarkModal} 
                    style={[styles.pill, { borderColor: colors.border }]}
                >
                    <Text style={{ color: colors.text, fontSize: Fonts.sizes.sm }}>+ Bookmark</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    testID="btn-sleep-timer"
                    accessibilityLabel="Sleep Timer"
                    onPress={() => countdown ? (setSleepTimerEnd(null)) : setShowSleepTimer(true)}
                    style={[styles.pill, { borderColor: sleepTimerEnd ? colors.accent : colors.border }]}
                >
                    <Text style={{ color: sleepTimerEnd ? colors.accent : colors.textMuted, fontSize: Fonts.sizes.sm }}>
                        {countdown ? `⏰ ${countdown}` : '⏰ Sleep'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Speed Picker Modal */}
            <Modal visible={showSpeedPicker} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.modal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Playback Speed</Text>
                        <ScrollView>
                            {SPEED_OPTIONS.map((s) => (
                                <TouchableOpacity key={s} onPress={() => handleSetSpeed(s)} style={[styles.optRow, { borderBottomColor: colors.border }]}>
                                    <Text style={[styles.optText, { color: s === speed ? colors.primary : colors.text }]}>{s}×</Text>
                                    {s === speed && <Text style={{ color: colors.primary }}>✓</Text>}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity onPress={() => setShowSpeedPicker(false)} style={{ padding: SP.md }}>
                            <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Bookmarks Modal */}
            <Modal visible={showBookmarks} transparent animationType="fade">
                <View style={styles.centerOverlay}>
                    <View style={[styles.centerModal, { backgroundColor: colors.surface, maxHeight: '80%' }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Bookmarks</Text>
                        {bookmarks.length === 0 && (
                            <Text style={{ color: colors.textMuted, padding: SP.lg }}>No bookmarks yet.</Text>
                        )}
                        <FlatList
                            data={bookmarks}
                            keyExtractor={(b) => b.id}
                            renderItem={({ item: b }) => (
                                <View style={[styles.bmRow, { borderBottomColor: colors.border }]}>
                                    <TouchableOpacity style={{ flex: 1 }} onPress={() => handleJumpToBookmark(b)}>
                                        <Text style={{ color: colors.text, fontWeight: '600' }}>{b.label}</Text>
                                        <Text style={{ color: colors.textMuted, fontSize: Fonts.sizes.sm }}>{formatTime(b.positionMs)}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity 
                                        accessibilityLabel="Delete Bookmark"
                                        onPress={() => handleDeleteBookmark(b.id)}
                                    >
                                        <Text style={{ color: colors.accent, fontSize: 18, padding: 4 }}>✕</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        />
                        <TouchableOpacity 
                            testID="btn-close-bookmarks"
                            accessibilityLabel="Close Bookmarks"
                            onPress={() => setShowBookmarks(false)} 
                            style={{ padding: SP.md }}
                        >
                            <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Add Bookmark Modal */}
            <Modal visible={addBookmarkVisible} transparent animationType="fade">
                <KeyboardAvoidingView 
                    style={styles.centerOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <View style={[styles.centerModal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Add Bookmark at {formatTime(bookmarkPosition ?? usePlayerStore.getState().positionMs)}</Text>
                        <TextInput
                            testID="input-bookmark-label"
                            accessibilityLabel="Bookmark Name Input"
                            value={bookmarkLabel}
                            onChangeText={setBookmarkLabel}
                            placeholder="Bookmark name"
                            placeholderTextColor={colors.textMuted}
                            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                            autoFocus
                        />
                        <View style={styles.rowBtns}>
                            <TouchableOpacity onPress={() => setAddBookmarkVisible(false)}>
                                <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                testID="btn-save-bookmark"
                                accessibilityLabel="Save Bookmark Button"
                                onPress={handleAddBookmark} 
                                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Sleep Timer Modal */}
            <Modal visible={showSleepTimer} transparent animationType="fade">
                <KeyboardAvoidingView 
                    style={styles.centerOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <View style={[styles.centerModal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Sleep Timer</Text>
                        <TextInput
                            testID="input-sleep-minutes"
                            accessibilityLabel="Sleep Minutes Input"
                            value={sleepMinutes}
                            onChangeText={setSleepMinutes}
                            keyboardType="numeric"
                            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                            placeholder="Minutes"
                            placeholderTextColor={colors.textMuted}
                        />
                        <View style={styles.rowBtns}>
                            <TouchableOpacity onPress={() => setShowSleepTimer(false)}>
                                <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                testID="btn-start-sleep-timer"
                                accessibilityLabel="Start Sleep Timer"
                                onPress={handleStartSleepTimer} 
                                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700' }}>Start</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
            </>
            )}
        </View>
    );
}

function ProgressBar() {
    const colors = useColors();
    const positionMs = usePlayerStore(s => s.positionMs);
    const durationMs = usePlayerStore(s => s.durationMs);

    const [seeking, setSeeking] = useState(false);
    const [seekValue, setSeekValue] = useState(0);
    const isSeeking = useRef(false);

    useEffect(() => {
        if (!isSeeking.current) {
            setSeekValue(positionMs);
        }
    }, [positionMs]);

    async function handleSeekComplete(v: number) {
        usePlayerStore.getState().setProgress(v, durationMs);
        setSeekValue(v);
        await seekTo(v / 1000);
        isSeeking.current = false;
        setSeeking(false);
    }

    const duration = durationMs || 1;
    const rawPosition = seeking ? seekValue : positionMs;
    const position = Math.min(Math.max(rawPosition, 0), duration);

    return (
        <View style={styles.seekRow}>
            <Text style={[styles.timeText, { color: colors.textMuted }]}>{formatTime(position)}</Text>
            <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={duration}
                value={position}
                onValueChange={(v) => { 
                    if (seekValue !== v) {
                        isSeeking.current = true; 
                        setSeeking(true); 
                        setSeekValue(v); 
                    }
                }}
                onSlidingComplete={handleSeekComplete}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.border}
                thumbTintColor={colors.primary}
            />
            <Text style={[styles.timeText, { color: colors.textMuted }]}>{formatTime(duration)}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, paddingTop: 50, paddingHorizontal: Spacing.xl },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xl },
    backBtn: { width: 40, alignItems: 'center' },
    menuBtn: { width: 40, alignItems: 'center' },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: Fonts.sizes.sm, fontWeight: '600', letterSpacing: 1 },
    artwork: {
        width: width - Spacing.xl * 2, height: width - Spacing.xl * 2,
        borderRadius: Radius.xl, alignItems: 'center', justifyContent: 'center',
        marginBottom: Spacing.xl, position: 'relative',
    },
    skipIndicatorOverlay: {
        position: 'absolute', top: 0, bottom: 0, width: '50%',
        justifyContent: 'center', alignItems: 'center',
    },
    skipIndicatorRipple: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        width: '100%', height: '100%',
        justifyContent: 'center', alignItems: 'center',
    },
    skipIndicatorText: {
        color: '#fff', fontSize: Fonts.sizes.xl, fontWeight: '800'
    },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.lg },
    songTitle: { fontSize: Fonts.sizes.xl, fontWeight: '800', lineHeight: 28 },
    artist: { fontSize: Fonts.sizes.md, marginTop: 4 },
    seekRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.lg },
    slider: { flex: 1 },
    timeText: { fontSize: Fonts.sizes.xs, width: 40, textAlign: 'center' },
    controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl, paddingHorizontal: Spacing.sm },
    sideBtn: { width: 44, alignItems: 'center' },
    ctrlBtn: { padding: Spacing.xs, alignItems: 'center', justifyContent: 'center' },
    playBtn: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
    playTriangle: { width: 0, height: 0, backgroundColor: 'transparent', borderStyle: 'solid', borderLeftWidth: 18, borderRightWidth: 0, borderBottomWidth: 12, borderTopWidth: 12, borderLeftColor: '#fff', borderRightColor: 'transparent', borderBottomColor: 'transparent', borderTopColor: 'transparent', marginLeft: 6 },
    pauseBars: { flexDirection: 'row', justifyContent: 'space-between', width: 16, height: 20 },
    pauseBar: { width: 5, height: '100%', backgroundColor: '#fff', borderRadius: 2 },
    badge: { fontSize: 10, position: 'absolute', top: -4, right: -4, fontWeight: '800' },

    bottomRow: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.md },
    pill: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.full, borderWidth: 1 },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    centerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: Spacing.xl },
    modal: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.xl, maxHeight: '70%', gap: Spacing.md },
    centerModal: { borderRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.md },
    modalTitle: { fontSize: Fonts.sizes.xl, fontWeight: '700' },
    optRow: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
    optText: { fontSize: Fonts.sizes.md },
    bmRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
    input: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md, fontSize: Fonts.sizes.md },
    rowBtns: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    saveBtn: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, borderRadius: Radius.md },
});
