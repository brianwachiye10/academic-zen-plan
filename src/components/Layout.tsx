import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  BookOpen, 
  ClipboardList, 
  Timer, 
  Settings,
  Menu,
  Wallet,
  Brain,
  MapPin,
  Sparkles,
  User,
  CalendarDays,
  ChevronLeft,
  Grid3X3,
  ChevronRight,
  Home,
  ListTodo,
  LucideIcon,
  Search
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { useNativeApp } from '@/hooks/useNativeApp';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import { InstallBanner } from '@/components/InstallBanner';
import { CommandPalette } from '@/components/CommandPalette';
import { MoodIndicator } from '@/components/mood/MoodIndicator';
import { preloadRoute } from '@/lib/routePreload';

interface LayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  icon: LucideIcon;
  label: string;
  path: string;
  activeIcon?: LucideIcon;
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: CalendarDays, label: 'Timetable', path: '/timetable' },
  { icon: Calendar, label: 'Calendar', path: '/calendar' },
  { icon: BookOpen, label: 'Courses', path: '/courses' },
  { icon: ClipboardList, label: 'Assignments', path: '/assignments' },
  { icon: Timer, label: 'Study Timer', path: '/study' },
  { icon: Wallet, label: 'Budget', path: '/budget' },
  { icon: Brain, label: 'Study Planner', path: '/study-planner' },
  { icon: MapPin, label: 'Locations', path: '/locations' },
  { icon: Sparkles, label: 'Inspiration', path: '/inspiration' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

// Bottom nav items for mobile (most important - 4 items + more)
const mobileNavItems: NavItem[] = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: CalendarDays, label: 'Schedule', path: '/timetable' },
  { icon: Wallet, label: 'Budget', path: '/budget' },
  { icon: ListTodo, label: 'Tasks', path: '/assignments' },
];

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNavItem, setActiveNavItem] = useState<string | null>(null);
  const location = useLocation();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const { isNative, isKeyboardVisible } = useNativeApp();
  const haptic = useHapticFeedback();

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Handle nav item press with haptic feedback
  const handleNavPress = (path: string) => {
    setActiveNavItem(path);
    haptic.trigger('light');
    // Reset animation state after transition
    setTimeout(() => setActiveNavItem(null), 200);
  };

  // Desktop Sidebar
  const DesktopSidebar = () => (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-card border-r border-border transition-all duration-300 hidden md:block",
        sidebarOpen ? "w-64" : "w-16"
      )}
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        {sidebarOpen && (
          <h1 className="text-xl font-bold gradient-text">
            AcademicHub
          </h1>
        )}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-muted transition-colors"
        >
          {sidebarOpen ? <ChevronLeft size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Command Palette Trigger */}
      {sidebarOpen && (
        <div className="px-4 py-3">
          <button
            onClick={() => {
              const event = new KeyboardEvent('keydown', {
                key: 'k',
                metaKey: true,
                bubbles: true,
              });
              document.dispatchEvent(event);
            }}
            className="w-full flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
          >
            <Search className="h-4 w-4" />
            <span className="flex-1 text-left">Search...</span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-background px-1.5 font-mono text-[10px] font-medium">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>
        </div>
      )}

      <nav className="p-4 space-y-1 overflow-y-auto scrollbar-hide" style={{ maxHeight: 'calc(100vh - 240px)' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              onMouseEnter={() => preloadRoute(item.path)}
              onFocus={() => preloadRoute(item.path)}
              onTouchStart={() => preloadRoute(item.path)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon size={20} className="flex-shrink-0" />
              {sidebarOpen && (
                <span className="font-medium">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Profile Section */}
      {user && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border bg-card">
          <Link
            to="/profile"
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
              location.pathname === '/profile'
                ? "bg-primary text-primary-foreground shadow-md"
                : "hover:bg-muted"
            )}
          >
            <Avatar className="h-8 w-8">
              <AvatarFallback>
                <User size={16} />
              </AvatarFallback>
            </Avatar>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.email}</p>
                <p className="text-xs text-muted-foreground">View Profile</p>
              </div>
            )}
          </Link>
        </div>
      )}
    </aside>
  );

  // Mobile Header
  const MobileHeader = () => (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 glass-strong flex items-center justify-between px-4 md:hidden safe-area-top top-nav-safe">
      <h1 className="text-lg font-bold gradient-text">
        AcademicHub
      </h1>

      <div className="flex items-center gap-2">
        {/* Mood Indicator */}
        <MoodIndicator />

        {/* Search Button */}
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 touch-target nav-item-active"
          onClick={() => {
            haptic.trigger('light');
            const event = new KeyboardEvent('keydown', {
              key: 'k',
              metaKey: true,
              bubbles: true,
            });
            document.dispatchEvent(event);
          }}
        >
          <Search size={20} />
        </Button>
        
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-10 w-10 touch-target nav-item-active"
            onClick={() => haptic.trigger('light')}
          >
            <Menu size={22} />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-80 p-0 border-l border-border mobile-menu-enter">
          <div className="flex flex-col h-full">
            <div className="p-5 border-b border-border bg-gradient-to-r from-primary/5 to-accent/5">
              <h2 className="text-xl font-bold gradient-text">Menu</h2>
            </div>
            
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-hide">
              {navItems.map((item, index) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onMouseEnter={() => preloadRoute(item.path)}
                    onFocus={() => preloadRoute(item.path)}
                    onTouchStart={() => preloadRoute(item.path)}
                    onClick={() => handleNavPress(item.path)}
                    className={cn(
                      "flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 nav-item-active menu-item-stagger",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                        : "hover:bg-muted text-muted-foreground active:bg-muted/80 active:scale-[0.98]"
                    )}
                    style={{ 
                      animationDelay: `${index * 30}ms`,
                    }}
                  >
                    <div className={cn(
                      "p-2 rounded-lg transition-all duration-200",
                      isActive ? "bg-white/20" : "bg-muted/50"
                    )}>
                      <Icon size={20} />
                    </div>
                    <span className="font-medium text-base flex-1">{item.label}</span>
                    <ChevronRight size={16} className={cn(
                      "text-muted-foreground/50 transition-transform duration-200",
                      isActive && "text-white/70"
                    )} />
                  </Link>
                );
              })}
            </nav>

            {/* User Profile in Mobile Menu */}
            {user && (
              <div className="p-4 border-t border-border mt-auto bg-gradient-to-r from-muted/50 to-muted/30">
                <Link
                  to="/profile"
                  onClick={() => handleNavPress('/profile')}
                  className={cn(
                    "flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 nav-item-active",
                    location.pathname === '/profile'
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : "hover:bg-muted active:bg-muted/80 active:scale-[0.98]"
                  )}
                >
                  <Avatar className="h-11 w-11 border-2 border-primary/20 ring-2 ring-primary/10 ring-offset-2 ring-offset-background">
                    <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary">
                      <User size={20} />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{user.email}</p>
                    <p className="text-xs text-muted-foreground">View Profile</p>
                  </div>
                  <ChevronRight size={16} className="text-muted-foreground/50" />
                </Link>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
      </div>
    </header>
  );

  // Mobile Bottom Navigation - Enhanced for better UX
  const MobileBottomNav = () => (
    <nav className={cn(
      "fixed bottom-0 left-0 right-0 z-50 glass-strong border-t border-border/50 md:hidden bottom-nav-safe transition-all duration-300 ease-out",
      isKeyboardVisible && "translate-y-full opacity-0"
    )}>
      <div className="flex items-stretch justify-around h-16 px-2">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          const isPressed = activeNavItem === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              onMouseEnter={() => preloadRoute(item.path)}
              onFocus={() => preloadRoute(item.path)}
              onTouchStart={() => preloadRoute(item.path)}
              onClick={() => handleNavPress(item.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-2 rounded-2xl mx-1 transition-all duration-200 touch-target nav-item-active",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground active:text-foreground",
                isPressed && "scale-90"
              )}
            >
              <div className={cn(
                "relative p-2 rounded-2xl transition-all duration-300 ease-out",
                isActive && "bg-primary/15 shadow-sm"
              )}>
                <Icon 
                  size={24} 
                  strokeWidth={isActive ? 2.5 : 1.8}
                  className={cn(
                    "transition-all duration-200",
                    isActive && "drop-shadow-sm"
                  )}
                />
                {/* Active indicator dot */}
                <span className={cn(
                  "absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary transition-all duration-300",
                  isActive ? "opacity-100 scale-100" : "opacity-0 scale-0"
                )} />
              </div>
              <span className={cn(
                "text-[11px] font-medium transition-all duration-200",
                isActive ? "text-primary font-semibold" : "text-muted-foreground"
              )}>{item.label}</span>
            </Link>
          );
        })}
        
        {/* More button */}
        <button
          onClick={() => {
            haptic.trigger('light');
            setMobileMenuOpen(true);
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-1 flex-1 py-2 rounded-2xl mx-1 text-muted-foreground transition-all duration-200 touch-target nav-item-active active:text-foreground",
            activeNavItem === 'more' && "scale-90"
          )}
        >
          <div className="p-2 rounded-2xl">
            <Grid3X3 size={24} strokeWidth={1.8} />
          </div>
          <span className="text-[11px] font-medium">More</span>
        </button>
      </div>
    </nav>
  );

  return (
    <div className={cn(
      "flex min-h-screen w-full bg-background",
      isNative && "native-app"
    )}>
      {/* Global Command Palette */}
      <CommandPalette />

      {/* Desktop Sidebar */}
      {DesktopSidebar()}

      {/* Mobile Header */}
      {MobileHeader()}

      {/* Main Content */}
      <main
        className={cn(
          "min-w-0 flex-1 transition-all duration-300 w-full",
          // Desktop margin for sidebar
          !isMobile && (sidebarOpen ? "md:ml-64" : "md:ml-16"),
          // Mobile padding for header and bottom nav
          "pt-14 pb-20 md:pt-0 md:pb-0"
        )}
      >
        {/* PWA Install Banner: in-flow so it never overlaps the header, sidebar or page titles */}
        <InstallBanner />
        <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      {MobileBottomNav()}
    </div>
  );
}
