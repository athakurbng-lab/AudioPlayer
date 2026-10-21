import React, { useEffect, useState } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, StyleSheet, Alert,
    Modal, TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useColors } from '../store/themeStore';
import { Spacing, Radius, Fonts } from '../theme';
import {
    getSongsInPlaylist, getChildPlaylists, createPlaylist, addSongToPlaylist,
    removeSongFromPlaylist, updatePlaylistSort, getMostPlayedSongs, getRecentlyPlayedSongs,
    getAllSongs, getPlaylistTotalDuration,
} from '../database/db';
import { playQueue } from '../services/AudioService';
import { usePlayerStore } from '../store/playerStore';
import { Song, Playlist, SortKey, SortOrder } from '../types';
import MiniPlayer from '../components/MiniPlayer';

const SORT_KEYS: { key: SortKey; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'dateAdded', label: 'Date Added' },
    { key: 'lastPlayed', label: 'Recently Played' },
    { key: 'playCount', label: 'Play Count' },
];

export default function PlaylistDetailScreen() {
    const route = useRoute<any>();
    const navigation = useNavigation<any>();
    const colors = useColors();
    const playerStore = usePlayerStore();
    const playlist: Playlist = route.params?.playlist;
    const smartType: string | undefined = route.params?.smartType;

    const [songs, setSongs] = useState<Song[]>([]);
    const [subPlaylists, setSubPlaylists] = useState<Playlist[]>([]);
    const [sortKey, setSortKey] = useState<SortKey>(playlist.sortKey as SortKey ?? 'dateAdded');
    const [sortOrder, setSortOrder] = useState<SortOrder>(playlist.sortOrder as SortOrder ?? 'desc');
    const [sortVisible, setSortVisible] = useState(false);
    const [addSongModalVisible, setAddSongModalVisible] = useState(false);
    const [allSongs, setAllSongs] = useState<Song[]>([]);
    const [subPlaylistName, setSubPlaylistName] = useState('');
    const [subModalVisible, setSubModalVisible] = useState(false);
    const [totalDuration, setTotalDuration] = useState(0);

    useEffect(() => { loadContent(); }, [sortKey, sortOrder]);

    async function loadContent() {
        if (smartType === 'mostPlayed') {
            const res = await getMostPlayedSongs();
            setSongs(res);
            setTotalDuration(res.reduce((acc, song) => acc + (song.duration || 0), 0));
            return;
        }
        if (smartType === 'recentlyPlayed') {
            const res = await getRecentlyPlayedSongs();
            setSongs(res);
            setTotalDuration(res.reduce((acc, song) => acc + (song.duration || 0), 0));
            return;
        }
        const [s, p, dur] = await Promise.all([
            getSongsInPlaylist(playlist.id, sortKey, sortOrder),
            getChildPlaylists(playlist.id),
            getPlaylistTotalDuration(playlist.id),
        ]);
        setSongs(s);
        setSubPlaylists(p);
        setTotalDuration(dur);
    }

    async function changeSort(key: SortKey, order: SortOrder) {
        setSortKey(key); setSortOrder(order);
        if (!smartType) {
            await updatePlaylistSort(playlist.id, key, order);
        }
        setSortVisible(false);
    }

    async function playSong(index: number) {
        await playQueue(songs, index);
    }

    async function handleAddSong(song: Song) {
        const added = await addSongToPlaylist(playlist.id, song.id);
        if (!added) Alert.alert('Already in playlist', `"${song.displayName}" is already in this playlist.`);
        loadContent();
    }

    async function handleRemoveSong(song: Song) {
        Alert.alert('Remove Song', `Remove "${song.displayName}" from playlist?`, [
            { text: 'Remove', style: 'destructive', onPress: async () => { await removeSongFromPlaylist(playlist.id, song.id); loadContent(); } },
            { text: 'Cancel', style: 'cancel' },
        ]);
    }

    async function openAddSongModal() {
        const all = await getAllSongs();
        setAllSongs(all);
        setAddSongModalVisible(true);
    }

    async function createSub() {
        if (!subPlaylistName.trim()) return;
        await createPlaylist(subPlaylistName.trim(), playlist.id);
        setSubModalVisible(false); setSubPlaylistName('');
        loadContent();
    }

    function formatDuration(ms: number) {
        const s = Math.floor(ms / 1000);
        return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
    }

    function formatTotalDuration(ms: number) {
        if (!ms) return null;
        const totalMinutes = Math.floor(ms / 60000);
        const days = Math.floor(totalMinutes / 1440);
        const hours = Math.floor((totalMinutes % 1440) / 60);
        const minutes = totalMinutes % 60;
        
        let parts = [];
        if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
        if (hours > 0) parts.push(`${hours} hr`);
        if (minutes > 0 || parts.length === 0) parts.push(`${minutes} min`);
        
        return `Total Duration: ${parts.join(' ')}`;
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <TouchableOpacity 
                    testID="btn-playlist-detail-back"
                    accessibilityLabel="Back to Playlists"
                    onPress={() => {
                        if (navigation.canGoBack()) navigation.goBack();
                        else navigation.navigate('Main');
                    }}
                >
                    <Text style={[styles.back, { color: colors.primary }]}>‹ Back</Text>
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{playlist.name}</Text>
                {!smartType && (
                    <View style={styles.headerActions}>
                        <TouchableOpacity 
                            testID="btn-playlist-add-song"
                            accessibilityLabel="Add Song to Playlist"
                            onPress={openAddSongModal}
                        >
                            <Text style={[styles.actionBtn, { color: colors.primary }]}>+ Song</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            testID="btn-playlist-add-folder"
                            accessibilityLabel="Add Folder"
                            onPress={() => setSubModalVisible(true)}
                        >
                            <Text style={[styles.actionBtn, { color: colors.primary }]}>+ Folder</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Sort Bar */}
            <TouchableOpacity
                style={[styles.sortBar, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
                onPress={() => setSortVisible(true)}
            >
                <Text style={{ color: colors.textSecondary, fontSize: Fonts.sizes.sm }}>
                    Sort: {SORT_KEYS.find((k) => k.key === sortKey)?.label ?? 'Name'} {sortOrder === 'asc' ? '↑' : '↓'}
                </Text>
                <TouchableOpacity onPress={() => changeSort(sortKey, sortOrder === 'asc' ? 'desc' : 'asc')}>
                    <Text style={{ color: colors.primary, fontSize: Fonts.sizes.sm, fontWeight: '600' }}>
                        {sortOrder === 'asc' ? 'A→Z' : 'Z→A'}
                    </Text>
                </TouchableOpacity>
            </TouchableOpacity>

            <FlatList
                data={[...subPlaylists.map((p) => ({ type: 'playlist', data: p })), ...songs.map((s) => ({ type: 'song', data: s }))]}
                keyExtractor={(item: any) => (item.type === 'playlist' ? `pl-${item.data.id}` : `sg-${item.data.id}`)}
                contentContainerStyle={{ paddingBottom: 140 }}
                renderItem={({ item, index }: any) => {
                    if (item.type === 'playlist') {
                        const pl: Playlist = item.data;
                        return (
                            <TouchableOpacity
                                style={[styles.row, { borderBottomColor: colors.border }]}
                                onPress={() => navigation.push('PlaylistDetail', { playlist: pl })}
                            >
                                <View style={[styles.icon, { backgroundColor: colors.primaryLight }]}>
                                    <Text style={{ fontSize: 18 }}>≡</Text>
                                </View>
                                <Text style={[styles.rowName, { color: colors.text }]}>{pl.name}</Text>
                                <Text style={{ color: colors.textMuted }}>›</Text>
                            </TouchableOpacity>
                        );
                    }
                    const song: Song = item.data;
                    const songIndex = songs.indexOf(song);
                    return (
                        <TouchableOpacity
                            onPress={() => playSong(songIndex)}
                            onLongPress={() => handleRemoveSong(song)}
                            style={[styles.row, { borderBottomColor: colors.border }]}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.icon, { backgroundColor: colors.surfaceElevated }]}>
                                <Text style={{ color: colors.primary }}>♪</Text>
                            </View>
                            <View style={{ flex: 1, gap: 2 }}>
                                <Text style={[styles.rowName, { color: playerStore.currentSong?.id === song.id ? colors.primary : colors.text }]} numberOfLines={1}>
                                    {song.displayName}
                                </Text>
                                <Text style={{ color: colors.textSecondary, fontSize: Fonts.sizes.sm }} numberOfLines={1}>
                                    {song.artist ?? 'Unknown'}
                                </Text>
                            </View>
                            <Text style={{ color: colors.textMuted, fontSize: Fonts.sizes.sm }}>{formatDuration(song.duration)}</Text>
                        </TouchableOpacity>
                    );
                }}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={[{ color: colors.textMuted, textAlign: 'center', fontSize: Fonts.sizes.md }]}>
                            This playlist is empty.{'\n'}Tap "+ Song" to add songs.
                        </Text>
                    </View>
                }
                ListFooterComponent={
                    totalDuration > 0 ? (
                        <View style={{ padding: Spacing.xl, alignItems: 'center' }}>
                            <Text style={{ color: colors.textSecondary, fontSize: Fonts.sizes.md, fontWeight: '600' }}>
                                {formatTotalDuration(totalDuration)}
                            </Text>
                        </View>
                    ) : null
                }
            />

            <MiniPlayer />

            {/* Sort Modal */}
            <Modal visible={sortVisible} transparent animationType="slide">
                <TouchableOpacity style={styles.overlay} onPress={() => setSortVisible(false)}>
                    <View style={[styles.sheetModal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.sheetTitle, { color: colors.text }]}>Sort By</Text>
                        {SORT_KEYS.map(({ key, label }) =>
                            (['asc', 'desc'] as SortOrder[]).map((order) => (
                                <TouchableOpacity
                                    key={`${key}-${order}`}
                                    onPress={() => changeSort(key, order)}
                                    style={[styles.sheetRow, sortKey === key && sortOrder === order && { backgroundColor: colors.primary + '22' }]}
                                >
                                    <Text style={[styles.sheetRowText, { color: sortKey === key && sortOrder === order ? colors.primary : colors.text }]}>
                                        {label} {order === 'asc' ? '↑' : '↓'}
                                    </Text>
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Add Song Modal */}
            <Modal visible={addSongModalVisible} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.sheetModal, { backgroundColor: colors.surface, maxHeight: '80%' }]}>
                        <View style={styles.sheetHeader}>
                            <Text style={[styles.sheetTitle, { color: colors.text }]}>Add Song</Text>
                            <TouchableOpacity onPress={() => setAddSongModalVisible(false)}>
                                <Text style={{ color: colors.textSecondary }}>Done</Text>
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={allSongs}
                            keyExtractor={(s) => s.id}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={styles.sheetRow} onPress={() => { handleAddSong(item); setAddSongModalVisible(false); }}>
                                    <Text style={[styles.sheetRowText, { color: colors.text }]} numberOfLines={1}>{item.displayName}</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>

            {/* Sub-playlist Modal */}
            <Modal visible={subModalVisible} transparent animationType="slide">
                <KeyboardAvoidingView 
                    style={styles.overlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                    <View style={[styles.sheetModal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.sheetTitle, { color: colors.text }]}>New Folder</Text>
                        <TextInput
                            testID="input-folder-name"
                            accessibilityLabel="Folder Name Input"
                            value={subPlaylistName}
                            onChangeText={setSubPlaylistName}
                            placeholder="Folder name"
                            placeholderTextColor={colors.textMuted}
                            style={[styles.modalInput, { color: colors.text, borderColor: colors.border }]}
                            autoFocus
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity onPress={() => { setSubModalVisible(false); setSubPlaylistName(''); }}>
                                <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                testID="btn-save-folder"
                                accessibilityLabel="Save Folder Button"
                                onPress={createSub} 
                                style={[styles.createBtn, { backgroundColor: colors.primary }]}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700' }}>Create</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        paddingHorizontal: Spacing.xl, paddingTop: 56, paddingBottom: Spacing.md,
        borderBottomWidth: 1, gap: Spacing.xs,
    },
    back: { fontSize: Fonts.sizes.md, marginBottom: Spacing.xs },
    title: { fontSize: Fonts.sizes.xl, fontWeight: '800' },
    headerActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xs },
    actionBtn: { fontSize: Fonts.sizes.sm, fontWeight: '600' },
    sortBar: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        margin: Spacing.lg, padding: Spacing.sm, borderRadius: Radius.md, borderWidth: 1,
    },
    row: {
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, gap: Spacing.md,
    },
    icon: { width: 42, height: 42, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
    rowName: { flex: 1, fontSize: Fonts.sizes.md, fontWeight: '600' },
    empty: { padding: Spacing.xxxl, alignItems: 'center' },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    sheetModal: {
        borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
        padding: Spacing.xl, paddingBottom: Spacing.xxxl, gap: Spacing.sm,
    },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    sheetTitle: { fontSize: Fonts.sizes.xl, fontWeight: '700' },
    sheetRow: { paddingVertical: Spacing.md, borderRadius: Radius.sm, paddingHorizontal: Spacing.sm },
    sheetRowText: { fontSize: Fonts.sizes.md },
    modalInput: {
        borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md, fontSize: Fonts.sizes.md,
    },
    modalActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    createBtn: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, borderRadius: Radius.md },
});
