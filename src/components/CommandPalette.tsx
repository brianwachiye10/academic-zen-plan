import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  LayoutDashboard,
  Calendar,
  BookOpen,
  ClipboardList,
  Timer,
  Settings,
  Wallet,
  Brain,
  MapPin,
  Sparkles,
  User,
  CalendarDays,
  LogOut,
  Plus,
  Search,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';

interface CommandItem {
  id: string;
  icon: React.ElementType;
  label: string;
  shortcut?: string;
  action: () => void;
  group: 'navigation' | 'actions' | 'account';
  keywords?: string[];
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const haptic = useHapticFeedback();

  // Handle keyboard shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
        haptic.trigger('light');
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [haptic]);

  const runCommand = useCallback((action: () => void) => {
    setOpen(false);
    haptic.trigger('medium');
    action();
  }, [haptic]);

  const navigationCommands: CommandItem[] = [
    {
      id: 'dashboard',
      icon: LayoutDashboard,
      label: 'Go to Dashboard',
      shortcut: 'G D',
      action: () => navigate('/'),
      group: 'navigation',
      keywords: ['home', 'main', 'overview'],
    },
    {
      id: 'timetable',
      icon: CalendarDays,
      label: 'Go to Timetable',
      shortcut: 'G T',
      action: () => navigate('/timetable'),
      group: 'navigation',
      keywords: ['schedule', 'classes', 'weekly'],
    },
    {
      id: 'calendar',
      icon: Calendar,
      label: 'Go to Calendar',
      shortcut: 'G C',
      action: () => navigate('/calendar'),
      group: 'navigation',
      keywords: ['events', 'dates', 'schedule'],
    },
    {
      id: 'courses',
      icon: BookOpen,
      label: 'Go to Courses',
      shortcut: 'G O',
      action: () => navigate('/courses'),
      group: 'navigation',
      keywords: ['subjects', 'classes', 'modules'],
    },
    {
      id: 'assignments',
      icon: ClipboardList,
      label: 'Go to Assignments',
      shortcut: 'G A',
      action: () => navigate('/assignments'),
      group: 'navigation',
      keywords: ['tasks', 'homework', 'todo', 'work'],
    },
    {
      id: 'study-timer',
      icon: Timer,
      label: 'Go to Study Timer',
      shortcut: 'G S',
      action: () => navigate('/study'),
      group: 'navigation',
      keywords: ['pomodoro', 'focus', 'timer', 'productivity'],
    },
    {
      id: 'budget',
      icon: Wallet,
      label: 'Go to Budget',
      shortcut: 'G B',
      action: () => navigate('/budget'),
      group: 'navigation',
      keywords: ['money', 'expenses', 'finance', 'spending'],
    },
    {
      id: 'study-planner',
      icon: Brain,
      label: 'Go to Study Planner',
      shortcut: 'G P',
      action: () => navigate('/study-planner'),
      group: 'navigation',
      keywords: ['plan', 'topics', 'learning'],
    },
    {
      id: 'locations',
      icon: MapPin,
      label: 'Go to Locations',
      shortcut: 'G L',
      action: () => navigate('/locations'),
      group: 'navigation',
      keywords: ['places', 'spots', 'study spots', 'library'],
    },
    {
      id: 'inspiration',
      icon: Sparkles,
      label: 'Go to Inspiration',
      shortcut: 'G I',
      action: () => navigate('/inspiration'),
      group: 'navigation',
      keywords: ['quotes', 'motivation', 'bible', 'verse'],
    },
    {
      id: 'settings',
      icon: Settings,
      label: 'Go to Settings',
      shortcut: 'G ,',
      action: () => navigate('/settings'),
      group: 'navigation',
      keywords: ['preferences', 'config', 'options'],
    },
  ];

  const actionCommands: CommandItem[] = [
    {
      id: 'new-assignment',
      icon: Plus,
      label: 'Create New Assignment',
      action: () => navigate('/assignments'),
      group: 'actions',
      keywords: ['add', 'task', 'homework'],
    },
    {
      id: 'new-event',
      icon: Plus,
      label: 'Create New Event',
      action: () => navigate('/calendar'),
      group: 'actions',
      keywords: ['add', 'schedule', 'appointment'],
    },
    {
      id: 'start-timer',
      icon: Timer,
      label: 'Start Study Session',
      action: () => navigate('/study'),
      group: 'actions',
      keywords: ['pomodoro', 'focus', 'begin'],
    },
    {
      id: 'record-expense',
      icon: Wallet,
      label: 'Record Expense',
      action: () => navigate('/budget'),
      group: 'actions',
      keywords: ['add', 'spending', 'money', 'transaction'],
    },
  ];

  const accountCommands: CommandItem[] = [
    {
      id: 'profile',
      icon: User,
      label: 'View Profile',
      action: () => navigate('/profile'),
      group: 'account',
      keywords: ['account', 'user', 'me'],
    },
    ...(user ? [{
      id: 'logout',
      icon: LogOut,
      label: 'Sign Out',
      action: () => signOut(),
      group: 'account' as const,
      keywords: ['logout', 'exit', 'leave'],
    }] : []),
  ];

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        
        <CommandGroup heading="Navigation">
          {navigationCommands.map((command) => (
            <CommandItem
              key={command.id}
              value={`${command.label} ${command.keywords?.join(' ') || ''}`}
              onSelect={() => runCommand(command.action)}
              className="flex items-center gap-3 cursor-pointer"
            >
              <command.icon className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1">{command.label}</span>
              {command.shortcut && (
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                  {command.shortcut}
                </kbd>
              )}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Quick Actions">
          {actionCommands.map((command) => (
            <CommandItem
              key={command.id}
              value={`${command.label} ${command.keywords?.join(' ') || ''}`}
              onSelect={() => runCommand(command.action)}
              className="flex items-center gap-3 cursor-pointer"
            >
              <command.icon className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1">{command.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Account">
          {accountCommands.map((command) => (
            <CommandItem
              key={command.id}
              value={`${command.label} ${command.keywords?.join(' ') || ''}`}
              onSelect={() => runCommand(command.action)}
              className="flex items-center gap-3 cursor-pointer"
            >
              <command.icon className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1">{command.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

// Search button component that can be placed in the header
export function CommandPaletteButton({ className }: { className?: string }) {
  const haptic = useHapticFeedback();

  const openCommandPalette = () => {
    haptic.trigger('light');
    // Dispatch keyboard event to open command palette
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      metaKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  return (
    <button
      onClick={openCommandPalette}
      className={`inline-flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-sm text-muted-foreground transition-all hover:bg-muted hover:text-foreground ${className}`}
    >
      <Search className="h-4 w-4" />
      <span className="hidden sm:inline">Search...</span>
      <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-background px-1.5 font-mono text-[10px] font-medium sm:flex">
        <span className="text-xs">⌘</span>K
      </kbd>
    </button>
  );
}
