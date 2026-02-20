import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Modal, TextInput,
    FlatList, ScrollView, Dimensions, Image
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useColors } from '../store/themeStore';
import { usePlayerStore } from '../store/playerStore';
import {
    play, pause, seekTo, setSpeed, skipToNext, skipToPrevious, getStatus,
} from '../services/AudioService';
import { setOnPlaybackStatus } from '../services/AudioService';
import { addBookmark, getBookmarks, deleteBookmark } from '../database/db';
import { Bookmark } from '../types';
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
    const {
        currentSong, isPlaying, setIsPlaying, speed, setSpeed: storeSetSpeed,
        repeatMode, setRepeatMode, shuffle, toggleShuffle,
        sleepTimerEnd, setSleepTimerEnd, positionMs, durationMs, setProgress,
    } = usePlayerStore();

    const [seeking, setSeeking] = useState(false);
    const [seekValue, setSeekValue] = useState(0);
    const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
    const [showBookmarks, setShowBookmarks] = useState(false);
    const [showSpeedPicker, setShowSpeedPicker] = useState(false);
    const [showSleepTimer, setShowSleepTimer] = useState(false);
    const [bookmarkLabel, setBookmarkLabel] = useState('');
    const [addBookmarkVisible, setAddBookmarkVisible] = useState(false);
    const [sleepMinutes, setSleepMinutes] = useState('30');
    const [countdown, setCountdown] = useState('');
    const isSeeking = useRef(false);

    // Sync seek slider with store position
    useEffect(() => {
        if (!isSeeking.current) {
            setSeekValue(positionMs);
        }
    }, [positionMs]);

    // Load bookmarks
    useEffect(() => {
        if (currentSong) getBookmarks(currentSong.id).then(setBookmarks);
    }, [currentSong]);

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
        if (isPlaying) await pause();
        else await play();
    }

    async function handleSeekComplete(v: number) {
        isSeeking.current = false;
        setSeeking(false);
        await seekTo(v / 1000);
    }

    async function handleSetSpeed(s: number) {
        storeSetSpeed(s);
        await setSpeed(s);
        setShowSpeedPicker(false);
    }

    async function handleAddBookmark() {
        if (!currentSong || !bookmarkLabel.trim()) return;
        await addBookmark(currentSong.id, bookmarkLabel.trim(), positionMs);
        const updated = await getBookmarks(currentSong.id);
        setBookmarks(updated);
        setBookmarkLabel('');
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

    async function skipBackward5() {
        let newPos = positionMs - 5000;
        if (newPos < 0) newPos = 0;
        await seekTo(newPos / 1000);
    }

    async function skipForward5() {
        let newPos = positionMs + 5000;
        if (durationMs && newPos > durationMs) {
            newPos = durationMs - 100;
        }
        await seekTo(newPos / 1000);
    }

    const position = seeking ? seekValue : positionMs;
    const duration = durationMs || 1;

    const REPEAT_ICONS: Record<string, string> = { off: '🔁', one: '🔂', all: '🔁' };
    const REPEAT_MODES: Array<'off' | 'one' | 'all'> = ['off', 'one', 'all'];
    function cycleRepeat() {
        const idx = REPEAT_MODES.indexOf(repeatMode);
        setRepeatMode(REPEAT_MODES[(idx + 1) % REPEAT_MODES.length]);
    }

    return (
        <View style={[styles.screen, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Text style={{ color: colors.text, fontSize: 22 }}>‹</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.textMuted }]}>Now Playing</Text>
                <TouchableOpacity onPress={() => setShowBookmarks(true)} style={styles.backBtn}>
                    <Text style={{ color: colors.primary, fontSize: 18 }}>🔖</Text>
                </TouchableOpacity>
            </View>

            {/* Artwork */}
            <View style={[styles.artwork, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={{ fontSize: 80 }}>♪</Text>
            </View>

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
            <View style={styles.seekRow}>
                <Text style={[styles.timeText, { color: colors.textMuted }]}>{formatTime(position)}</Text>
                <Slider
                    style={styles.slider}
                    minimumValue={0}
                    maximumValue={duration}
                    value={position}
                    onValueChange={(v) => { isSeeking.current = true; setSeeking(true); setSeekValue(v); }}
                    onSlidingComplete={handleSeekComplete}
                    minimumTrackTintColor={colors.primary}
                    maximumTrackTintColor={colors.border}
                    thumbTintColor={colors.primary}
                />
                <Text style={[styles.timeText, { color: colors.textMuted }]}>{formatTime(duration)}</Text>
            </View>

            {/* Controls */}
            <View style={styles.controls}>
                <TouchableOpacity onPress={cycleRepeat} style={styles.sideBtn}>
                    <Text style={{ color: repeatMode !== 'off' ? colors.primary : colors.textMuted, fontSize: 20 }}>
                        {REPEAT_ICONS[repeatMode]}
                    </Text>
                    {repeatMode !== 'off' && <Text style={[styles.badge, { color: colors.primary }]}>{repeatMode === 'one' ? '1' : '∞'}</Text>}
                </TouchableOpacity>

                <TouchableOpacity onPress={() => skipToPrevious()} style={styles.ctrlBtn}>
                    <Text style={{ color: colors.text, fontSize: 26 }}>⏮</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={skipBackward5} style={styles.ctrlBtn}>
                    <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>-5s</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handlePlayPause} style={[styles.playBtn, { backgroundColor: colors.primary }]}>
                    {isPlaying ? (
                        <View style={styles.pauseBars}>
                            <View style={styles.pauseBar} />
                            <View style={styles.pauseBar} />
                        </View>
                    ) : (
                        <View style={styles.playTriangle} />
                    )}
                </TouchableOpacity>

                <TouchableOpacity onPress={skipForward5} style={styles.ctrlBtn}>
                    <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>+5s</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => skipToNext(repeatMode, shuffle)} style={styles.ctrlBtn}>
                    <Text style={{ color: colors.text, fontSize: 26 }}>⏭</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={toggleShuffle} style={styles.sideBtn}>
                    <Text style={{ color: shuffle ? colors.primary : colors.textMuted, fontSize: 20 }}>🔀</Text>
                </TouchableOpacity>
            </View>

            {/* Bottom Row: Speed / Sleep Timer */}
            <View style={styles.bottomRow}>
                <TouchableOpacity onPress={() => setShowSpeedPicker(true)} style={[styles.pill, { borderColor: colors.primary }]}>
                    <Text style={{ color: colors.primary, fontSize: Fonts.sizes.sm, fontWeight: '700' }}>{speed}×</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setAddBookmarkVisible(true)} style={[styles.pill, { borderColor: colors.border }]}>
                    <Text style={{ color: colors.text, fontSize: Fonts.sizes.sm }}>+ Bookmark</Text>
                </TouchableOpacity>

                <TouchableOpacity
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
            <Modal visible={showBookmarks} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.modal, { backgroundColor: colors.surface }]}>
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
                                    <TouchableOpacity onPress={() => handleDeleteBookmark(b.id)}>
                                        <Text style={{ color: colors.accent }}>✕</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        />
                        <TouchableOpacity onPress={() => setShowBookmarks(false)} style={{ padding: SP.md }}>
                            <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Add Bookmark Modal */}
            <Modal visible={addBookmarkVisible} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.modal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Add Bookmark at {formatTime(positionMs)}</Text>
                        <TextInput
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
                            <TouchableOpacity onPress={handleAddBookmark} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
                                <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Sleep Timer Modal */}
            <Modal visible={showSleepTimer} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.modal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Sleep Timer</Text>
                        <TextInput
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
                            <TouchableOpacity onPress={handleStartSleepTimer} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
                                <Text style={{ color: '#fff', fontWeight: '700' }}>Start</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, paddingTop: 50, paddingHorizontal: Spacing.xl },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xl },
    backBtn: { width: 40, alignItems: 'center' },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: Fonts.sizes.sm, fontWeight: '600', letterSpacing: 1 },
    artwork: {
        width: width - Spacing.xl * 2, height: width - Spacing.xl * 2,
        borderRadius: Radius.xl, alignItems: 'center', justifyContent: 'center',
        marginBottom: Spacing.xl,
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
    modal: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.xl, maxHeight: '70%', gap: Spacing.md },
    modalTitle: { fontSize: Fonts.sizes.xl, fontWeight: '700' },
    optRow: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
    optText: { fontSize: Fonts.sizes.md },
    bmRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
    input: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md, fontSize: Fonts.sizes.md },
    rowBtns: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    saveBtn: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, borderRadius: Radius.md },
});
