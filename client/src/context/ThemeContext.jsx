// ---------------------------------------------------------------------------
// Light / Dark theme state persisted in localStorage (dark default, ChatGPT style).
// ---------------------------------------------------------------------------
import { createContext, useContext, useEffect, useState } from 'react';

const THEME_KEY = 'pcb_theme';
const ThemeContext = createContext(null);
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
