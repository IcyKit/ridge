import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { applyTheme, type ThemePreference } from '@/shared/lib/theme';

export function ThemeModeMenu() {
  const { theme, setTheme } = useTheme();

  const selectTheme = (next: ThemePreference) => {
    setTheme(next);
    applyTheme(next);
    localStorage.setItem('ridge-theme', next);
  };

  const icon =
    theme === 'dark' ? (
      <Moon className="size-4" />
    ) : theme === 'light' ? (
      <Sun className="size-4" />
    ) : (
      <Monitor className="size-4" />
    );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="size-[40px] shrink-0"
          aria-label="Переключить тему оформления"
        >
          {icon}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => selectTheme('light')}>
          <Sun className="size-4 mr-2" />
          Светлая тема
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => selectTheme('dark')}>
          <Moon className="size-4 mr-2" />
          Тёмная тема
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => selectTheme('system')}>
          <Monitor className="size-4 mr-2" />
          Системная
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
