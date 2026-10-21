import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useColors } from '../store/themeStore';
import { usePlayerStore } from '../store/playerStore';
import { play, pause, skipToNext } from '../services/AudioService';
import { Spacing, Fonts, Radius } from '../theme';

export default function MiniPlayer() {
    const colors = useColors();
    const navigation = useNavigation<any>();
    const currentSong = usePlayerStore(s => s.currentSong);
    const isPlaying = usePlayerStore(s => s.isPlaying);
    const playbackMode = usePlayerStore(s => s.playbackMode);

    if (!currentSong) return null;

    return (
        <TouchableOpacity
            testID="mini-player"
            accessibilityLabel="Mini Player"
            onPress={() => navigation.navigate('Player')}
            style={[styles.container, { backgroundColor: colors.surface, borderTopColor: colors.border }]}
            activeOpacity={0.9}
        >
            {/* Artwork */}
            <View style={[styles.artwork, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#fff', fontSize: 18 }}>♪</Text>
            </View>

            {/* Song info */}
            <View style={styles.info}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                    {currentSong.displayName}
                </Text>
                <Text style={[styles.artist, { color: colors.textSecondary }]} numberOfLines={1}>
                    {currentSong.artist ?? 'Unknown Artist'}
                </Text>
            </View>

            {/* Controls */}
            <View style={styles.controls}>
                <TouchableOpacity
                    testID="mini-play-pause"
                    accessibilityLabel="Mini Play Pause"
                    onPress={async (e) => {
                        e.stopPropagation();
                        if (isPlaying) await pause();
                        else await play();
                    }}
                    style={styles.btn}
                >
                    <Text style={[styles.btnText, { color: colors.primary }]}>
                        {isPlaying ? '⏸' : '▶'}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    testID="mini-next"
                    accessibilityLabel="Mini Next"
                    onPress={async (e) => {
                        e.stopPropagation();
                        await skipToNext(playbackMode);
                    }}
                    style={styles.btn}
                >
                    <Text style={[styles.btnText, { color: colors.primary }]}>⏭</Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row', alignItems: 'center',
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 64, paddingHorizontal: Spacing.md,
        borderTopWidth: 1, elevation: 8, shadowOpacity: 0.2, shadowRadius: 4,
    },
    artwork: {
        width: 44, height: 44, borderRadius: Radius.sm,
        alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md,
    },
    info: { flex: 1 },
    title: { fontSize: Fonts.sizes.md, fontWeight: '700' },
    artist: { fontSize: Fonts.sizes.sm, marginTop: 2 },
    controls: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
    btn: { padding: Spacing.sm },
    btnText: { fontSize: 22 },
});
