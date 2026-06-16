import { useColorScheme } from 'react-native';
import { LIGHT_THEME, DARK_THEME, OCEAN_THEME, SUNSET_THEME, NEON_THEME } from '../utils/constants';
import { ThemeColors } from '../types';
import { useCounterStore } from '../store/counterStore';

export function useTheme(): { colors: ThemeColors; isDark: boolean } {
  const systemScheme = useColorScheme();
  const themePreference = useCounterStore((s) => s.themePreference);

  if (themePreference === 'ocean') {
    return { colors: OCEAN_THEME, isDark: true };
  }
  if (themePreference === 'sunset') {
    return { colors: SUNSET_THEME, isDark: true };
  }
  if (themePreference === 'neon') {
    return { colors: NEON_THEME, isDark: true };
  }

  const isDark =
    themePreference === 'system'
      ? systemScheme === 'dark'
      : themePreference === 'dark';

  return {
    colors: isDark ? DARK_THEME : LIGHT_THEME,
    isDark,
  };
}
