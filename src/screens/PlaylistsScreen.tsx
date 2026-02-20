import React, { useEffect, useState } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, TextInput, Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useColors } from '../store/themeStore';
import { Spacing, Radius, Fonts } from '../theme';
import {
    getRootPlaylists, createPlaylist, renamePlaylist, deletePlaylist,
    getChildPlaylists,
} from '../database/db';
import { Playlist } from '../types';
import MiniPlayer from '../components/MiniPlayer';

export default function PlaylistsScreen() {
    const colors = useColors();
    const navigation = useNavigation<any>();
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [newName, setNewName] = useState('');

    useEffect(() => { loadPlaylists(); }, []);

    async function loadPlaylists() {
        const list = await getRootPlaylists();
        setPlaylists(list);
    }

    async function handleCreate() {
        if (!newName.trim()) return;
        await createPlaylist(newName.trim(), null);
        setNewName(''); setModalVisible(false);
        loadPlaylists();
    }

    function handleOpen(playlist: Playlist) {
        navigation.navigate('PlaylistDetail', { playlist });
    }

    function handleLongPress(playlist: Playlist) {
        Alert.alert(playlist.name, undefined, [
            { text: 'Rename', onPress: () => handleRename(playlist) },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => { await deletePlaylist(playlist.id); loadPlaylists(); },
            },
            { text: 'Cancel', style: 'cancel' },
        ]);
    }

    function handleRename(playlist: Playlist) {
        Alert.prompt('Rename Playlist', 'New name:', async (name) => {
            if (name?.trim()) { await renamePlaylist(playlist.id, name.trim()); loadPlaylists(); }
        }, 'plain-text', playlist.name);
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <Text style={[styles.title, { color: colors.text }]}>Playlists</Text>
                <TouchableOpacity
                    onPress={() => setModalVisible(true)}
                    style={[styles.fab, { backgroundColor: colors.primary }]}
                >
                    <Text style={styles.fabText}>+</Text>
                </TouchableOpacity>
            </View>

            {/* Smart Playlists */}
            <View style={styles.smartSection}>
                {[
                    { name: '⭐ Most Played', type: 'mostPlayed' },
                    { name: '🕒 Recently Played', type: 'recentlyPlayed' },
                ].map((sp) => (
                    <TouchableOpacity
                        key={sp.type}
                        style={[styles.smartRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => navigation.navigate('PlaylistDetail', { smartType: sp.type, playlist: { id: sp.type, name: sp.name, parentPlaylistId: null, sortKey: 'playCount', sortOrder: 'desc', createdAt: 0 } })}
                    >
                        <Text style={[styles.smartName, { color: colors.text }]}>{sp.name}</Text>
                        <Text style={{ color: colors.textMuted }}>›</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <FlatList
                data={playlists}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingBottom: 140 }}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        onPress={() => handleOpen(item)}
                        onLongPress={() => handleLongPress(item)}
                        style={[styles.row, { borderBottomColor: colors.border }]}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.icon, { backgroundColor: colors.primaryLight }]}>
                            <Text style={{ fontSize: 20 }}>≡</Text>
                        </View>
                        <View style={styles.rowInfo}>
                            <Text style={[styles.rowName, { color: colors.text }]}>{item.name}</Text>
                        </View>
                        <Text style={{ color: colors.textMuted, fontSize: 20 }}>›</Text>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                            No playlists yet.{'\n'}Tap + to create one.
                        </Text>
                    </View>
                }
            />

            <MiniPlayer />

            {/* Create Playlist Modal */}
            <Modal visible={modalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={[styles.modal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>New Playlist</Text>
                        <TextInput
                            value={newName}
                            onChangeText={setNewName}
                            placeholder="Playlist name"
                            placeholderTextColor={colors.textMuted}
                            style={[styles.modalInput, { color: colors.text, borderColor: colors.border }]}
                            autoFocus
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity onPress={() => { setModalVisible(false); setNewName(''); }}>
                                <Text style={{ color: colors.textSecondary, fontSize: Fonts.sizes.md }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleCreate}
                                style={[styles.createBtn, { backgroundColor: colors.primary }]}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700' }}>Create</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        paddingHorizontal: Spacing.xl, paddingTop: 56, paddingBottom: Spacing.md,
        borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    },
    title: { fontSize: Fonts.sizes.xxl, fontWeight: '800' },
    fab: {
        width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center',
    },
    fabText: { color: '#fff', fontSize: 24, lineHeight: 28 },
    smartSection: { padding: Spacing.lg, gap: Spacing.sm },
    smartRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1,
    },
    smartName: { fontSize: Fonts.sizes.md, fontWeight: '600' },
    row: {
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, gap: Spacing.md,
    },
    icon: { width: 46, height: 46, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
    rowInfo: { flex: 1 },
    rowName: { fontSize: Fonts.sizes.md, fontWeight: '600' },
    empty: { padding: Spacing.xxxl, alignItems: 'center' },
    emptyText: { textAlign: 'center', fontSize: Fonts.sizes.md, lineHeight: 24 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    modal: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.lg },
    modalTitle: { fontSize: Fonts.sizes.xl, fontWeight: '700' },
    modalInput: {
        borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md,
        fontSize: Fonts.sizes.md,
    },
    modalActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    createBtn: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, borderRadius: Radius.md },
});
