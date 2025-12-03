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
  ChevronLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';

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

// Bottom nav items for mobile (most important)
const mobileNavItems = [
  { icon: LayoutDashboard, label: 'Home', path: '/' },
  { icon: Table, label: 'Timetable', path: '/timetable' },
  { icon: Calendar, label: 'Calendar', path: '/calendar' },
  { icon: Wallet, label: 'Budget', path: '/budget' },
];

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const isMobile = useIsMobile();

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
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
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

      <nav className="p-4 space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 180px)' }}>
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
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-card/95 backdrop-blur-md border-b border-border flex items-center justify-between px-4 md:hidden">
      <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
        AcademicHub
      </h1>
      
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="h-9 w-9">
            <Menu size={20} />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-72 p-0">
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-border">
              <h2 className="text-lg font-bold">Menu</h2>
            </div>
            
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted text-muted-foreground"
                    )}
                  >
                    <Icon size={20} />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* User Profile in Mobile Menu */}
            {user && (
              <div className="p-4 border-t border-border mt-auto">
                <Link
                  to="/profile"
                  className={cn(
                    "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                    location.pathname === '/profile'
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  )}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback>
                      <User size={18} />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{user.email}</p>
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

  // Mobile Bottom Navigation
  const MobileBottomNav = () => (
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-16 bg-card/95 backdrop-blur-md border-t border-border flex items-center justify-around md:hidden safe-area-bottom">
      {mobileNavItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;

        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-2 px-4 rounded-lg transition-colors min-w-[64px]",
              isActive
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <Icon size={20} className={cn(isActive && "text-primary")} />
            <span className={cn(
              "text-[10px] font-medium",
              isActive && "text-primary"
            )}>{item.label}</span>
          </Link>
        );
      })}
      <button
        onClick={() => setMobileMenuOpen(true)}
        className="flex flex-col items-center justify-center gap-1 py-2 px-4 rounded-lg text-muted-foreground min-w-[64px]"
      >
        <Menu size={20} />
        <span className="text-[10px] font-medium">More</span>
      </button>
    </nav>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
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
        <div className="p-4 md:p-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
