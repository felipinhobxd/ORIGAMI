import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '../i18n/Language';

export type Theme = 'dark' | 'light';
export const themeKey = 'origami.theme';

function readTheme(): Theme {
  try {
    return localStorage.getItem(themeKey) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({
  theme: 'dark', setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f3f6fb' : '#050914');
    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // Keep the selected theme for this tab when browser storage is unavailable.
    }
  }, [theme]);
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function ThemeToggle() {
  const { t } = useLanguage();
  const { theme, setTheme } = useContext(ThemeContext);
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = t(next === 'light' ? 'useLightTheme' : 'useDarkTheme');
  return <button type="button" className="icon-button theme-toggle" aria-label={label} title={label}
    onClick={() => setTheme(next)}>
    {next === 'light' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
  </button>;
}
