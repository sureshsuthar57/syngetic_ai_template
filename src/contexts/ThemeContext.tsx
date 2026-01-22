import React, { createContext, useContext, useState, useEffect } from 'react';

type Theme = 'dark' | 'light';

interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
    setTheme: (theme: Theme) => void;
    isDarkMode: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};

interface ThemeProviderProps {
    children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
    const [theme, setThemeState] = useState<Theme>(() => {
        // Check localStorage first, then system preference
        const savedTheme = localStorage.getItem('workflow-theme') as Theme;
        if (savedTheme) {
            return savedTheme;
        }

        // Check system preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }

        return 'light';
    });

    const toggleTheme = () => {
        setThemeState(prev => prev === 'dark' ? 'light' : 'dark');
    };

    const setTheme = (newTheme: Theme) => {
        setThemeState(newTheme);
    };

    useEffect(() => {
        // Save theme to localStorage
        localStorage.setItem('workflow-theme', theme);

        // Apply theme to document
        document.documentElement.classList.remove('dark', 'light');
        document.documentElement.classList.add(theme);

        // Update CSS custom properties for theme-aware colors
        if (theme === 'dark') {
            document.documentElement.style.setProperty('--workflow-bg', '#0f172a');
            document.documentElement.style.setProperty('--workflow-sidebar', '#1e293b');
            document.documentElement.style.setProperty('--workflow-border', '#334155');
            document.documentElement.style.setProperty('--workflow-text', '#f1f5f9');
            document.documentElement.style.setProperty('--workflow-text-secondary', '#cbd5e1');
            document.documentElement.style.setProperty('--palette-width-expanded', '320px');
            document.documentElement.style.setProperty('--palette-width-collapsed', '0px');
            document.documentElement.style.setProperty('--palette-transition-duration', '200ms');
            document.documentElement.style.setProperty('--palette-body-max-height', 'calc(100vh - 200px)');
            document.documentElement.style.setProperty('--palette-body-transition', 'max-height 200ms ease-in-out');
        } else {
            document.documentElement.style.setProperty('--workflow-bg', '#ffffff');
            document.documentElement.style.setProperty('--workflow-sidebar', '#f8fafc');
            document.documentElement.style.setProperty('--workflow-border', '#e2e8f0');
            document.documentElement.style.setProperty('--workflow-text', '#0f172a');
            document.documentElement.style.setProperty('--workflow-text-secondary', '#475569');
            document.documentElement.style.setProperty('--palette-width-expanded', '320px');
            document.documentElement.style.setProperty('--palette-width-collapsed', '0px');
            document.documentElement.style.setProperty('--palette-transition-duration', '200ms');
            document.documentElement.style.setProperty('--palette-body-max-height', 'calc(100vh - 200px)');
            document.documentElement.style.setProperty('--palette-body-transition', 'max-height 200ms ease-in-out');
        }
    }, [theme]);

    const value: ThemeContextType = {
        theme,
        toggleTheme,
        setTheme,
        isDarkMode: theme === 'dark',
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};

export default ThemeProvider;





















