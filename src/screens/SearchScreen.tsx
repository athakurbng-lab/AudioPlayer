import React, { useState, useMemo } from 'react';
import {
    View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet,
} from 'react-native';
import Fuse from 'fuse.js';
import { useColors } from '../store/themeStore';
import { Spacing, Radius, Fonts } from '../theme';
import { getAllSongs } from '../database/db';
import { playQueue } from '../services/AudioService';
import { Song } from '../types';
import MiniPlayer from '../components/MiniPlayer';

export default function SearchScreen() {
    const colors = useColors();
    const [query, setQuery] = useState('');
    const [allSongs, setAllSongs] = useState<Song[]>([]);
    const [loaded, setLoaded] = useState(false);

    const fuse = useMemo(
        () => new Fuse(allSongs, { keys: ['displayName', 'artist', 'album'], threshold: 0.35 }),
        [allSongs]
    );

    const results = useMemo(() => {
        if (!query.trim()) return allSongs.slice(0, 30);
        return fuse.search(query).map((r) => r.item);
    }, [query, fuse, allSongs]);

    React.useEffect(() => {
        if (!loaded) {
            getAllSongs().then((songs) => { setAllSongs(songs); setLoaded(true); });
        }
    }, [loaded]);

    async function playSong(song: Song, index?: number) {
        const idx = typeof index === 'number' && results[index]?.id === song.id
            ? index
            : results.findIndex((s) => s.id === song.id);
        if (idx < 0) return;
        await playQueue(results, idx);
    }

    function formatDuration(ms: number) {
        const s = Math.floor(ms / 1000);
        return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <Text style={[styles.title, { color: colors.text }]}>Search</Text>
            </View>

            <View style={[styles.searchWrap, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={{ color: colors.textMuted }}>⌕ </Text>
                <TextInput
                    testID="input-search-query"
                    accessibilityLabel="Search Query Input"
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search any song, artist, album…"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.input, { color: colors.text }]}
                    autoCapitalize="none"
                />
                {query ? (
                    <TouchableOpacity onPress={() => setQuery('')}>
                        <Text style={{ color: colors.textMuted }}>✕</Text>
                    </TouchableOpacity>
                ) : null}
            </View>

            <FlatList
                data={results}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingBottom: 140 }}
                renderItem={({ item, index }) => (
                    <TouchableOpacity
                        testID="search-result-row"
                        accessibilityLabel={item.displayName}
                        onPress={() => playSong(item, index)}
                        style={[styles.row, { borderBottomColor: colors.border }]}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.icon, { backgroundColor: colors.surfaceElevated }]}>
                            <Text style={{ color: colors.primary }}>♪</Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{item.displayName}</Text>
                            <Text style={{ color: colors.textSecondary, fontSize: Fonts.sizes.sm }} numberOfLines={1}>
                                {item.artist ?? 'Unknown'} {item.album ? `· ${item.album}` : ''}
                            </Text>
                        </View>
                        <Text style={{ color: colors.textMuted, fontSize: Fonts.sizes.sm }}>{formatDuration(item.duration)}</Text>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <Text style={[styles.empty, { color: colors.textMuted }]}>
                        {query ? 'No results found.' : 'Start typing to search…'}
                    </Text>
                }
            />

            <MiniPlayer />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        paddingHorizontal: Spacing.xl, paddingTop: 56, paddingBottom: Spacing.md,
        borderBottomWidth: 1,
    },
    title: { fontSize: Fonts.sizes.xxl, fontWeight: '800' },
    searchWrap: {
        flexDirection: 'row', alignItems: 'center', margin: Spacing.lg,
        paddingHorizontal: Spacing.md, borderRadius: Radius.lg, height: 44,
    },
    input: { flex: 1, fontSize: Fonts.sizes.md, height: '100%' },
    row: {
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, gap: Spacing.md,
    },
    icon: { width: 42, height: 42, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
    name: { fontSize: Fonts.sizes.md, fontWeight: '600' },
    empty: { textAlign: 'center', padding: Spacing.xxxl, fontSize: Fonts.sizes.md },
});
