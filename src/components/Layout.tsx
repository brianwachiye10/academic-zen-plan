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
  X,
  Wallet,
  Brain,
  MapPin,
  Sparkles,
  User,
  Table,
  ChevronLeft,
  MoreHorizontal
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { useNativeApp } from '@/hooks/useNativeApp';
import { InstallBanner } from '@/components/InstallBanner';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: Table, label: 'Timetable', path: '/timetable' },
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
const mobileNavItems = [
  { icon: LayoutDashboard, label: 'Home', path: '/' },
  { icon: Table, label: 'Schedule', path: '/timetable' },
  { icon: Wallet, label: 'Budget', path: '/budget' },
  { icon: ClipboardList, label: 'Tasks', path: '/assignments' },
];

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const { isNative, isKeyboardVisible } = useNativeApp();

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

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

      <nav className="p-4 space-y-1 overflow-y-auto scrollbar-hide" style={{ maxHeight: 'calc(100vh - 180px)' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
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
      
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="h-10 w-10 touch-target press-effect">
            <Menu size={22} />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-80 p-0 border-l border-border">
          <div className="flex flex-col h-full">
            <div className="p-5 border-b border-border bg-muted/30">
              <h2 className="text-xl font-bold gradient-text">Menu</h2>
            </div>
            
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-hide">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      "flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all press-effect",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-lg"
                        : "hover:bg-muted text-muted-foreground active:bg-muted/80"
                    )}
                  >
                    <Icon size={22} />
                    <span className="font-medium text-base">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* User Profile in Mobile Menu */}
            {user && (
              <div className="p-4 border-t border-border mt-auto bg-muted/30">
                <Link
                  to="/profile"
                  className={cn(
                    "flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all press-effect",
                    location.pathname === '/profile'
                      ? "bg-primary text-primary-foreground shadow-lg"
                      : "hover:bg-muted active:bg-muted/80"
                  )}
                >
                  <Avatar className="h-11 w-11 border-2 border-primary/20">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      <User size={20} />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{user.email}</p>
                    <p className="text-xs text-muted-foreground">View Profile</p>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );

  // Mobile Bottom Navigation - Enhanced for better UX
  const MobileBottomNav = () => (
    <nav className={cn(
      "fixed bottom-0 left-0 right-0 z-50 glass-strong border-t border-border/50 md:hidden bottom-nav-safe transition-transform duration-200",
      isKeyboardVisible && "translate-y-full"
    )}>
      <div className="flex items-stretch justify-around h-16 px-1">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 py-2 rounded-lg mx-0.5 transition-all duration-200 press-effect touch-target",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground active:text-foreground"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-xl transition-all duration-200",
                isActive && "bg-primary/10"
              )}>
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className={cn(
                "text-[10px] font-medium transition-all",
                isActive && "text-primary font-semibold"
              )}>{item.label}</span>
            </Link>
          );
        })}
        
        {/* More button */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 flex-1 py-2 rounded-lg mx-0.5 text-muted-foreground transition-all duration-200 press-effect touch-target active:text-foreground"
        >
          <div className="p-1.5 rounded-xl">
            <MoreHorizontal size={22} strokeWidth={2} />
          </div>
          <span className="text-[10px] font-medium">More</span>
        </button>
      </div>
    </nav>
  );

  return (
    <div className={cn(
      "flex min-h-screen w-full bg-background",
      isNative && "native-app"
    )}>
      {/* PWA Install Banner */}
      <InstallBanner />

      {/* Desktop Sidebar */}
      <DesktopSidebar />

      {/* Mobile Header */}
      <MobileHeader />

      {/* Main Content */}
      <main
        className={cn(
          "flex-1 transition-all duration-300 w-full",
          // Desktop margin for sidebar
          !isMobile && (sidebarOpen ? "md:ml-64" : "md:ml-16"),
          // Mobile padding for header and bottom nav
          "pt-14 pb-20 md:pt-0 md:pb-0"
        )}
      >
        <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
