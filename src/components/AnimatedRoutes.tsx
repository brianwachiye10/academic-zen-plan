import React, { Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation, useOutlet } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { Layout } from "./Layout";
import { PageTransition } from "./PageTransition";
import { pageLoaders, preloadAllWhenIdle } from "@/lib/routePreload";
import type { ReactNode } from "react";

// Each lazy page calls through `pageLoaders`, so the same download is shared with the preloader.
const Dashboard = React.lazy(() => pageLoaders.Dashboard());
const CalendarPage = React.lazy(() => pageLoaders.CalendarPage());
const Courses = React.lazy(() => pageLoaders.Courses());
const Assignments = React.lazy(() => pageLoaders.Assignments());
const StudyTimer = React.lazy(() => pageLoaders.StudyTimer());
const Budget = React.lazy(() => pageLoaders.Budget());
const StudyPlanner = React.lazy(() => pageLoaders.StudyPlanner());
const Locations = React.lazy(() => pageLoaders.Locations());
const Inspiration = React.lazy(() => pageLoaders.Inspiration());
const Settings = React.lazy(() => pageLoaders.Settings());
const Auth = React.lazy(() => pageLoaders.Auth());
const AuthVerify = React.lazy(() => pageLoaders.AuthVerify());
const Profile = React.lazy(() => pageLoaders.Profile());
const Install = React.lazy(() => pageLoaders.Install());
const NotFound = React.lazy(() => pageLoaders.NotFound());
const Timetable = React.lazy(() => pageLoaders.Timetable());

const PageLoader = () => (
  <div className="flex h-48 w-full items-center justify-center">
    <div
      role="status"
      aria-label="Loading page"
      className="h-8 w-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
    />
  </div>
);

/** Public pages (no app shell). */
const AnimatedPage = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={<PageLoader />}>
    <PageTransition>{children}</PageTransition>
  </Suspense>
);

/**
 * Keeps the old page on screen while the next one's code loads (navigation runs in a React
 * transition), so a route change never shows an empty frame or a spinner flash.
 * The Suspense boundary is persistent; only the page inside it is keyed by path.
 */
const PageOutlet = () => {
  const location = useLocation();
  const outlet = useOutlet();
  return (
    <Suspense fallback={<PageLoader />}>
      <PageTransition key={location.pathname}>{outlet}</PageTransition>
    </Suspense>
  );
};

/**
 * Authentication check + app shell, mounted ONCE for all signed-in pages. Because it is a layout
 * route, the sidebar and headers stay mounted while only the page content changes.
 */
const ProtectedShell = () => {
  useEffect(() => preloadAllWhenIdle(), []);
  return (
    <ProtectedRoute>
      <Layout>
        <PageOutlet />
      </Layout>
    </ProtectedRoute>
  );
};

/** Redirect that keeps the query string, e.g. /study-timer?course=1 -> /study?course=1 */
const RedirectKeepSearch = ({ to }: { to: string }) => {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
};

export const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <Routes location={location}>
      {/* Public routes - no layout */}
      <Route path="/auth" element={<AnimatedPage><Auth /></AnimatedPage>} />
      <Route path="/auth/verify" element={<AnimatedPage><AuthVerify /></AnimatedPage>} />
      <Route path="/install" element={<AnimatedPage><Install /></AnimatedPage>} />

      {/* Aliases */}
      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      <Route path="/study-timer" element={<RedirectKeepSearch to="/study" />} />

      {/* Signed-in pages share one persistent shell */}
      <Route element={<ProtectedShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/timetable" element={<Timetable />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/assignments" element={<Assignments />} />
          <Route path="/study" element={<StudyTimer />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/study-planner" element={<StudyPlanner />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="/inspiration" element={<Inspiration />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/profile" element={<Profile />} />
      </Route>

      {/* 404 page */}
      <Route path="*" element={<AnimatedPage><NotFound /></AnimatedPage>} />
    </Routes>
  );
};
