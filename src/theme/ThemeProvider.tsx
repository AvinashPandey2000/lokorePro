import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, useColorScheme, useWindowDimensions } from 'react-native';

import { createTheme, lightTheme } from './tokens';
import type { Theme } from './tokens';

const ThemeContext = createContext<Theme>(lightTheme);

interface ThemeProviderProps {
  children: ReactNode;
  /** Forces a scheme (tests, previews). Defaults to the system setting. */
  scheme?: 'light' | 'dark';
}

export function ThemeProvider({ children, scheme }: ThemeProviderProps) {
  const system = useColorScheme();
  const resolved = scheme ?? (system === 'dark' ? 'dark' : 'light');
  const { width, height } = useWindowDimensions();
  const shortSide = Math.min(width, height);
  const theme = useMemo(() => createTheme(resolved, shortSide), [resolved, shortSide]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The active theme. Every screen and component reads colours through this. */
export const useTheme = (): Theme => useContext(ThemeContext);

/**
 * Builds a theme-aware stylesheet once per theme change:
 *
 *   const useStyles = makeStyles((theme) => ({ root: { backgroundColor: theme.colors.card } }));
 *   const styles = useStyles();
 */
export const makeStyles =
  <T extends StyleSheet.NamedStyles<T>>(factory: (theme: Theme) => T) =>
  (): T => {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme)), [theme]);
  };
