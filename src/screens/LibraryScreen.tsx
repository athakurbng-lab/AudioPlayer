import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput,
    ActivityIndicator, Alert, Image, RefreshControl,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { useColors } from '../store/themeStore';
import { Spacing, Radius, Fonts } from '../theme';
import { getAllSongs, renameSong } from '../database/db';
import { scanAudioFiles } from '../services/ScannerService';
import { playQueue } from '../services/AudioService';
import { usePlayerStore } from '../store/playerStore';
import { Song } from '../types';
import MiniPlayer from '../components/MiniPlayer';

export default function LibraryScreen() {
    const colors = useColors();
    const playerStore = usePlayerStore();
    const [songs, setSongs] = useState<Song[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState('');
    const [permissionStatus, setPermissionStatus] = useState<string | null>(null);

    const [permissionResponse, requestPermission] = MediaLibrary.usePermissions();

    useEffect(() => {
        loadLibrary();
    }, []);

    const loadLibrary = useCallback(async () => {
        setLoading(true);

        // Check / request permission
        let status = permissionResponse?.status;
        if (status !== 'granted') {
            const result = await requestPermission();
            status = result.status;
        }

        setPermissionStatus(status ?? null);

        if (status === 'granted') {
            try {
                await scanAudioFiles();
            } catch (e) {
                console.warn('[LibraryScreen] scan error:', e);
            }
            const all = await getAllSongs();
            setSongs(all);
        } else {
            setSongs([]);
        }

        setLoading(false);
    }, [permissionResponse, requestPermission]);

    async function onRefresh() {
        setRefreshing(true);
        await loadLibrary();
        setRefreshing(false);
    }

    async function playSong(song: Song, index: number) {
        const filtered = getFiltered();
        await playQueue(filtered, index);
    }

    function getFiltered() {
        if (!search.trim()) return songs;
        const q = search.toLowerCase();
        return songs.filter(
            (s) =>
                s.displayName.toLowerCase().includes(q) ||
                (s.artist ?? '').toLowerCase().includes(q) ||
                (s.album ?? '').toLowerCase().includes(q)
        );
    }

    function handleRename(song: Song) {
        Alert.prompt(
            'Rename Song',
            'Enter a new display name:',
            async (newName) => {
                if (newName && newName.trim()) {
                    await renameSong(song.id, newName.trim());
                    setSongs((prev) => prev.map((s) => (s.id === song.id ? { ...s, displayName: newName.trim() } : s)));
                }
            },
            'plain-text',
            song.displayName
        );
    }

    function formatDuration(ms: number): string {
        const s = Math.floor(ms / 1000);
        const m = Math.floor(s / 60);
        const secs = s % 60;
        return `${m}:${secs.toString().padStart(2, '0')}`;
    }

    const filtered = getFiltered();

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <Text style={[styles.title, { color: colors.text }]}>Library</Text>
                <Text style={[styles.count, { color: colors.textMuted }]}>{songs.length} songs</Text>
            </View>

            {/* Search */}
            <View style={[styles.searchWrap, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={{ color: colors.textMuted }}>⌕ </Text>
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search songs, artists…"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.searchInput, { color: colors.text }]}
                />
            </View>

            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator color={colors.primary} size="large" />
                    <Text style={[styles.loadingText, { color: colors.textMuted }]}>Scanning audio files…</Text>
                </View>
            ) : permissionStatus !== 'granted' ? (
                <View style={styles.centered}>
                    <Text style={{ fontSize: 48 }}>🔒</Text>
                    <Text style={[styles.emptyText, { color: colors.text, fontWeight: '700', marginTop: Spacing.lg }]}>
                        Permission Required
                    </Text>
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                        AudioPlayer needs access to your Audio files to show your library.
                    </Text>
                    <TouchableOpacity
                        onPress={loadLibrary}
                        style={[styles.grantBtn, { backgroundColor: colors.primary }]}
                    >
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: Fonts.sizes.md }}>
                            Grant Permission
                        </Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ paddingBottom: 140 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            onPress={() => playSong(item, index)}
                            onLongPress={() => handleRename(item)}
                            style={[styles.songRow, { borderBottomColor: colors.border }]}
                            activeOpacity={0.7}
                        >
                            {item.artwork ? (
                                <Image source={{ uri: item.artwork }} style={[styles.artwork, { borderRadius: Radius.sm }]} />
                            ) : (
                                <View style={[styles.artwork, styles.artworkFallback, { backgroundColor: colors.surfaceElevated, borderRadius: Radius.sm }]}>
                                    <Text style={{ color: colors.primary, fontSize: 18 }}>♪</Text>
                                </View>
                            )}
                            <View style={styles.songInfo}>
                                <Text style={[styles.songName, { color: playerStore.currentSong?.id === item.id ? colors.primary : colors.text }]} numberOfLines={1}>
                                    {item.displayName}
                                </Text>
                                <Text style={[styles.songMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                                    {item.artist ?? 'Unknown Artist'} {item.album ? `· ${item.album}` : ''}
                                </Text>
                            </View>
                            <Text style={[styles.duration, { color: colors.textMuted }]}>{formatDuration(item.duration)}</Text>
                        </TouchableOpacity>
                    )}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Text style={{ fontSize: 48 }}>🎵</Text>
                            <Text style={[styles.emptyText, { color: colors.textMuted, marginTop: Spacing.lg }]}>
                                {search ? 'No results found' : 'No audio files found.\nPull down to rescan.'}
                            </Text>
                        </View>
                    }
                />
            )}

            <MiniPlayer />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        paddingHorizontal: Spacing.xl,
        paddingTop: 56,
        paddingBottom: Spacing.md,
        borderBottomWidth: 1,
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: Spacing.sm,
    },
    title: { fontSize: Fonts.sizes.xxl, fontWeight: '800' },
    count: { fontSize: Fonts.sizes.sm },
    searchWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: Spacing.lg,
        paddingHorizontal: Spacing.md,
        borderRadius: Radius.lg,
        height: 44,
    },
    searchInput: { flex: 1, fontSize: Fonts.sizes.md, height: '100%' },
    songRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
        gap: Spacing.md,
    },
    artwork: { width: 50, height: 50 },
    artworkFallback: { alignItems: 'center', justifyContent: 'center' },
    songInfo: { flex: 1, gap: 3 },
    songName: { fontSize: Fonts.sizes.md, fontWeight: '600' },
    songMeta: { fontSize: Fonts.sizes.sm },
    duration: { fontSize: Fonts.sizes.sm },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxxl, gap: Spacing.md },
    loadingText: { fontSize: Fonts.sizes.sm, marginTop: Spacing.md },
    emptyText: { fontSize: Fonts.sizes.md, textAlign: 'center', lineHeight: 24 },
    grantBtn: { marginTop: Spacing.lg, paddingHorizontal: Spacing.xxl, paddingVertical: Spacing.md, borderRadius: Radius.lg },
});
