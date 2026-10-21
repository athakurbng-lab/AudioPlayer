import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useColors } from '../store/themeStore';
import { Spacing } from '../theme';

// Screens
import LibraryScreen from '../screens/LibraryScreen';
import PlaylistsScreen from '../screens/PlaylistsScreen';
import PlaylistDetailScreen from '../screens/PlaylistDetailScreen';
import SearchScreen from '../screens/SearchScreen';
import SettingsScreen from '../screens/SettingsScreen';
import PlayerScreen from '../screens/PlayerScreen';
import ShareReceiverScreen from '../screens/ShareReceiverScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();
const LibStack = createStackNavigator();
const PLStack = createStackNavigator();

function LibraryStack() {
    return (
        <LibStack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
            <LibStack.Screen name="LibraryMain" component={LibraryScreen} />
        </LibStack.Navigator>
    );
}

function PlaylistStack() {
    return (
        <PLStack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
            <PLStack.Screen name="PlaylistsMain" component={PlaylistsScreen} />
            <PLStack.Screen name="PlaylistDetail" component={PlaylistDetailScreen} />
        </PLStack.Navigator>
    );
}

function TabBarIcon({ focused, label, colors }: { focused: boolean; label: string; colors: any }) {
    const icons: Record<string, string> = {
        Library: '♪', Playlists: '≡', Search: '⌕', Settings: '⚙',
    };
    return (
        <View style={styles.tabItem}>
            <Text style={[styles.tabIcon, { color: focused ? colors.primary : colors.textMuted }]}>
                {icons[label] ?? '•'}
            </Text>
            <Text
                style={[styles.tabLabel, { color: focused ? colors.primary : colors.textMuted }]}
                numberOfLines={1}
            >
                {label}
            </Text>
        </View>
    );
}

function MainTabs() {
    const colors = useColors();
    return (
        <Tab.Navigator
            id={undefined}
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: colors.tabBar,
                    borderTopColor: colors.border,
                    borderTopWidth: 1,
                    paddingBottom: Spacing.xs,
                },
                tabBarShowLabel: false,
                tabBarIcon: ({ focused }) => (
                    <TabBarIcon focused={focused} label={route.name} colors={colors} />
                ),
            })}
        >
            <Tab.Screen 
                name="Library" 
                component={LibraryStack} 
                options={{ tabBarAccessibilityLabel: "Tab-Library" }}
            />
            <Tab.Screen 
                name="Playlists" 
                component={PlaylistStack} 
                options={{ tabBarAccessibilityLabel: "Tab-Playlists" }}
            />
            <Tab.Screen 
                name="Search" 
                component={SearchScreen} 
                options={{ tabBarAccessibilityLabel: "Tab-Search" }}
            />
            <Tab.Screen 
                name="Settings" 
                component={SettingsScreen} 
                options={{ tabBarAccessibilityLabel: "Tab-Settings" }}
            />
        </Tab.Navigator>
    );
}

export default function AppNavigator() {
    const colors = useColors();
    return (
        <NavigationContainer
            theme={{
                dark: true,
                colors: {
                    primary: colors.primary,
                    background: colors.background,
                    card: colors.surface,
                    text: colors.text,
                    border: colors.border,
                    notification: colors.accent,
                },
                fonts: { regular: { fontFamily: 'System', fontWeight: '400' }, medium: { fontFamily: 'System', fontWeight: '500' }, bold: { fontFamily: 'System', fontWeight: '700' }, heavy: { fontFamily: 'System', fontWeight: '900' } },
            }}
        >
            <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Main" component={MainTabs} />
                <Stack.Screen
                    name="Player"
                    component={PlayerScreen}
                    options={{ presentation: 'card', animation: 'slide_from_bottom' }}
                />
                <Stack.Screen name="ShareReceiver" component={ShareReceiverScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

const styles = StyleSheet.create({
    tabItem: { alignItems: 'center', justifyContent: 'center', gap: 2, minWidth: 64 },
    tabIcon: { fontSize: 20 },
    tabLabel: { fontSize: 10, fontWeight: '600', textAlign: 'center' },
});
