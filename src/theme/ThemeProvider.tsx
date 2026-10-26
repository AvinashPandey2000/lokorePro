import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

import { darkTheme, lightTheme } from './tokens';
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
  return (
    <ThemeContext.Provider value={resolved === 'dark' ? darkTheme : lightTheme}>
      {children}
    </ThemeContext.Provider>
  );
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
