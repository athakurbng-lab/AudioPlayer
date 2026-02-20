import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import { DarkColors, LightColors, AppColors } from '../theme/colors';

type ThemeMode = 'system' | 'dark' | 'light';

interface ThemeState {
    mode: ThemeMode;
    setMode: (mode: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set) => ({
            mode: 'system',
            setMode: (mode) => set({ mode }),
        }),
        {
            name: 'theme-store',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);

export function useColors(): AppColors {
    const themeMode = useThemeStore((s) => s.mode);
    const systemScheme = useColorScheme();
    const isDark =
        themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');
    return isDark ? DarkColors : LightColors;
}
