import React from 'react';
import { Button } from '@/components/ui/button';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
    className?: string;
    variant?: 'default' | 'outline' | 'ghost';
    size?: 'sm' | 'lg' | 'icon';
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({
    className,
    variant = 'outline',
    size = 'sm'
}) => {
    const { theme, toggleTheme, isDarkMode } = useTheme();

    return (
        <Button
            variant={variant}
            size={size}
            onClick={toggleTheme}
            className={cn(
                "transition-all duration-200 hover:scale-105",
                isDarkMode
                    ? "border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
                    : "border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                className
            )}
            title={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
        >
            {isDarkMode ? (
                <Sun className="w-4 h-4 mr-2" />
            ) : (
                <Moon className="w-4 h-4 mr-2" />
            )}
            {theme === 'dark' ? 'Light' : 'Dark'}
        </Button>
    );
};

export default ThemeToggle;





