import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal, TextInput,
} from 'react-native';
import ReceiveSharingIntent from 'react-native-receive-sharing-intent';
import { useColors } from '../store/themeStore';
import { Spacing, Radius, Fonts } from '../theme';
import {
    getAllPlaylists, createPlaylist, upsertSong, addSongToPlaylist,
} from '../database/db';
import { Playlist } from '../types';

export default function ShareReceiverScreen() {
    const colors = useColors();
    const [sharedFile, setSharedFile] = useState<{ filePath: string; fileName: string } | null>(null);
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [newName, setNewName] = useState('');
    const [createModalVisible, setCreateModalVisible] = useState(false);

    useEffect(() => {
        ReceiveSharingIntent.getReceivedFiles(
            async (files: any[]) => {
                if (files && files[0]) {
                    setSharedFile({ filePath: files[0].filePath ?? files[0].contentUri, fileName: files[0].fileName ?? 'Shared Song' });
                }
                ReceiveSharingIntent.clearReceivedFiles();
            },
            (err: any) => console.warn('[ShareReceiver]', err),
            'com.audioplayer.app'
        );
        loadPlaylists();
    }, []);

    async function loadPlaylists() {
        setPlaylists(await getAllPlaylists());
    }

    async function addToPlaylist(playlist: Playlist) {
        if (!sharedFile) return;
        const cleanName = sharedFile.fileName.replace(/\.[^/.]+$/, '');
        const song = await upsertSong({
            filePath: sharedFile.filePath,
            displayName: cleanName,
            addedAt: Date.now(),
            duration: 0,
        });
        const added = await addSongToPlaylist(playlist.id, song.id);
        if (added) {
            Alert.alert('Added!', `"${cleanName}" added to "${playlist.name}".`);
        } else {
            Alert.alert('Already exists', `"${cleanName}" is already in "${playlist.name}".`);
        }
        setSharedFile(null);
    }

    async function createAndAdd() {
        if (!newName.trim() || !sharedFile) return;
        const playlist = await createPlaylist(newName.trim(), null);
        setCreateModalVisible(false);
        setNewName('');
        await addToPlaylist(playlist);
    }

    if (!sharedFile) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background }]}>
                <Text style={[styles.placeholder, { color: colors.textMuted }]}>
                    Share an audio file to AudioPlayer to add it to a playlist.
                </Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <Text style={[styles.title, { color: colors.text }]}>Add to Playlist</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                    🎵 {sharedFile.fileName}
                </Text>
            </View>

            {/* Create new option */}
            <TouchableOpacity
                style={[styles.createRow, { borderColor: colors.primary }]}
                onPress={() => setCreateModalVisible(true)}
            >
                <Text style={[styles.createText, { color: colors.primary }]}>+ Create New Playlist</Text>
            </TouchableOpacity>

            <FlatList
                data={playlists}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={[styles.row, { borderBottomColor: colors.border }]}
                        onPress={() => addToPlaylist(item)}
                    >
                        <View style={[styles.icon, { backgroundColor: colors.surfaceElevated }]}>
                            <Text>≡</Text>
                        </View>
                        <Text style={[styles.rowName, { color: colors.text }]}>{item.name}</Text>
                        <Text style={{ color: colors.textMuted }}>›</Text>
                    </TouchableOpacity>
                )}
            />

            {/* Create Playlist Modal */}
            <Modal visible={createModalVisible} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.modal, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>New Playlist</Text>
                        <TextInput
                            value={newName}
                            onChangeText={setNewName}
                            placeholder="Playlist name"
                            placeholderTextColor={colors.textMuted}
                            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                            autoFocus
                        />
                        <View style={styles.actions}>
                            <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                                <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={createAndAdd} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
                                <Text style={{ color: '#fff', fontWeight: '700' }}>Create & Add</Text>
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
    placeholder: { textAlign: 'center', padding: 40, fontSize: Fonts.sizes.md },
    header: {
        paddingHorizontal: Spacing.xl, paddingTop: 56, paddingBottom: Spacing.md,
        borderBottomWidth: 1, gap: Spacing.xs,
    },
    title: { fontSize: Fonts.sizes.xxl, fontWeight: '800' },
    subtitle: { fontSize: Fonts.sizes.md },
    createRow: {
        margin: Spacing.lg, padding: Spacing.md, borderRadius: Radius.md,
        borderWidth: 1, alignItems: 'center',
    },
    createText: { fontSize: Fonts.sizes.md, fontWeight: '700' },
    row: {
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, gap: Spacing.md,
    },
    icon: { width: 40, height: 40, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
    rowName: { flex: 1, fontSize: Fonts.sizes.md, fontWeight: '600' },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    modal: {
        borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
        padding: Spacing.xl, gap: Spacing.lg,
    },
    modalTitle: { fontSize: Fonts.sizes.xl, fontWeight: '700' },
    input: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md, fontSize: Fonts.sizes.md },
    actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    saveBtn: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, borderRadius: Radius.md },
});
