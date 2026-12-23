/**
 * Page chunk loaders, shared by the router (React.lazy) and by the preloader.
 * Calling a loader early downloads the chunk, so navigating there later doesn't show a spinner.
 */
export const pageLoaders = {
  Dashboard: () => import('@/pages/Dashboard'),
  Timetable: () => import('@/pages/Timetable'),
  CalendarPage: () => import('@/pages/CalendarPage'),
  Courses: () => import('@/pages/Courses'),
  Assignments: () => import('@/pages/Assignments'),
  StudyTimer: () => import('@/pages/StudyTimer'),
  Budget: () => import('@/pages/Budget'),
  StudyPlanner: () => import('@/pages/StudyPlanner'),
  Locations: () => import('@/pages/Locations'),
  Inspiration: () => import('@/pages/Inspiration'),
  Settings: () => import('@/pages/Settings'),
  Profile: () => import('@/pages/Profile'),
  Auth: () => import('@/pages/Auth'),
  AuthVerify: () => import('@/pages/AuthVerify'),
  Install: () => import('@/pages/Install'),
  NotFound: () => import('@/pages/NotFound'),
} as const;

export type PageName = keyof typeof pageLoaders;

const ROUTE_TO_PAGE: Record<string, PageName> = {
  '/': 'Dashboard',
  '/timetable': 'Timetable',
  '/calendar': 'CalendarPage',
  '/courses': 'Courses',
  '/assignments': 'Assignments',
  '/study': 'StudyTimer',
  '/budget': 'Budget',
  '/study-planner': 'StudyPlanner',
  '/locations': 'Locations',
  '/inspiration': 'Inspiration',
  '/settings': 'Settings',
  '/profile': 'Profile',
};

const started = new Set<PageName>();

/** Starts downloading the page for a route (safe to call repeatedly, e.g. on hover or touch). */
export function preloadRoute(path: string): void {
  const page = ROUTE_TO_PAGE[path];
  if (!page || started.has(page)) return;
  started.add(page);
  pageLoaders[page]().catch(() => started.delete(page)); // allow a retry if the download failed
}

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

/**
 * Quietly downloads the remaining pages one at a time while the browser is idle.
 * Skipped on Data Saver and 2G connections. Returns a cancel function.
 */
export function preloadAllWhenIdle(): () => void {
  if (typeof window === 'undefined') return () => {};
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? '')) return () => {};

  const paths = Object.keys(ROUTE_TO_PAGE);
  let index = 0;
  let cancelled = false;
  let idleHandle: number | undefined;
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

  const schedule = (fn: () => void) => {
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(fn, { timeout: 4000 });
    } else {
      timeoutHandle = setTimeout(fn, 1500);
    }
  };

  const next = () => {
    if (cancelled || index >= paths.length) return;
    preloadRoute(paths[index++]);
    schedule(next);
  };
  schedule(next);

  return () => {
    cancelled = true;
    if (idleHandle !== undefined && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleHandle);
    if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
  };
}
