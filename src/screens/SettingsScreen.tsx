import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Switch } from 'react-native';
import { useColors, useThemeStore } from '../store/themeStore';
import { usePlayerStore } from '../store/playerStore';
import { Spacing, Radius, Fonts } from '../theme';
import MiniPlayer from '../components/MiniPlayer';

export default function SettingsScreen() {
    const colors = useColors();
    const { mode, setMode } = useThemeStore();
    const { skipTime, setSkipTime } = usePlayerStore();

    const SKIP_TIMES = [5, 10, 15, 30];
    const cycleSkipTime = () => {
        const currentIndex = SKIP_TIMES.indexOf(skipTime);
        const nextIndex = (currentIndex + 1) % SKIP_TIMES.length;
        setSkipTime(SKIP_TIMES[nextIndex]);
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
            </View>

            {/* Appearance */}
            <View style={[styles.section, { borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>APPEARANCE</Text>
                {(['system', 'dark', 'light'] as const).map((t) => (
                    <TouchableOpacity
                        key={t}
                        testID={`btn-theme-${t}`}
                        accessibilityLabel={`Theme ${t}`}
                        onPress={() => setMode(t)}
                        style={[styles.row, { borderBottomColor: colors.border }]}
                        activeOpacity={0.7}
                    >
                        <Text style={[styles.rowLabel, { color: colors.text }]}>
                            {t === 'system' ? '🖥 Follow System' : t === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}
                        </Text>
                        {mode === t && <Text style={{ color: colors.primary, fontWeight: '700' }}>✓</Text>}
                    </TouchableOpacity>
                ))}
            </View>

            {/* Playback */}
            <View style={[styles.section, { borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>PLAYBACK</Text>
                <TouchableOpacity
                    testID="btn-skip-time"
                    accessibilityLabel="Double-Tap Skip Time"
                    style={[styles.row, { borderBottomColor: colors.border }]}
                    onPress={cycleSkipTime}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.rowLabel, { color: colors.text }]}>Double-Tap Skip Time</Text>
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>{skipTime}s</Text>
                </TouchableOpacity>
            </View>

            {/* About */}
            <View style={[styles.section, { borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>ABOUT</Text>
                <View style={[styles.row, { borderBottomColor: colors.border }]}>
                    <Text style={[styles.rowLabel, { color: colors.text }]}>Version</Text>
                    <Text style={[styles.rowValue, { color: colors.textSecondary }]}>1.0.0</Text>
                </View>
                <View style={[styles.row, { borderBottomColor: colors.border }]}>
                    <Text style={[styles.rowLabel, { color: colors.text }]}>Engine</Text>
                    <Text style={[styles.rowValue, { color: colors.textSecondary }]}>react-native-track-player</Text>
                </View>
                <TouchableOpacity
                    style={[styles.row, { borderBottomColor: colors.border }]}
                    onPress={() => Alert.alert('AudioPlayer', 'An advanced audio player built with React Native (Expo).')}
                >
                    <Text style={[styles.rowLabel, { color: colors.text }]}>About AudioPlayer</Text>
                    <Text style={{ color: colors.textMuted }}>›</Text>
                </TouchableOpacity>
            </View>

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
    section: {
        marginTop: Spacing.xl, marginHorizontal: Spacing.lg,
        borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden',
    },
    sectionTitle: {
        fontSize: Fonts.sizes.xs, fontWeight: '700', letterSpacing: 1.2,
        paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    },
    row: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    rowLabel: { fontSize: Fonts.sizes.md },
    rowValue: { fontSize: Fonts.sizes.sm },
});
