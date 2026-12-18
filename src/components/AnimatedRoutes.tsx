import React, { Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "./ProtectedRoute";
import { Layout } from "./Layout";
import { PageTransition } from "./PageTransition";
import type { ReactNode } from "react";

const Dashboard = React.lazy(() => import("@/pages/Dashboard"));
const CalendarPage = React.lazy(() => import("@/pages/CalendarPage"));
const Courses = React.lazy(() => import("@/pages/Courses"));
const Assignments = React.lazy(() => import("@/pages/Assignments"));
const StudyTimer = React.lazy(() => import("@/pages/StudyTimer"));
const Budget = React.lazy(() => import("@/pages/Budget"));
const StudyPlanner = React.lazy(() => import("@/pages/StudyPlanner"));
const Locations = React.lazy(() => import("@/pages/Locations"));
const Inspiration = React.lazy(() => import("@/pages/Inspiration"));
const Settings = React.lazy(() => import("@/pages/Settings"));
const Auth = React.lazy(() => import("@/pages/Auth"));
const AuthVerify = React.lazy(() => import("@/pages/AuthVerify"));
const Profile = React.lazy(() => import("@/pages/Profile"));
const Install = React.lazy(() => import("@/pages/Install"));
const NotFound = React.lazy(() => import("@/pages/NotFound"));
const Timetable = React.lazy(() => import("@/pages/Timetable"));

const PageLoader = () => (
  <div className="flex h-48 w-full items-center justify-center">
    <div
      role="status"
      aria-label="Loading page"
      className="h-8 w-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
    />
  </div>
);

const AnimatedPage = ({ children }: { children: ReactNode }) => (
  <PageTransition>
    <Suspense fallback={<PageLoader />}>
      {children}
    </Suspense>
  </PageTransition>
);

export const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public routes - no layout */}
        <Route
          path="/auth"
          element={
            <AnimatedPage>
              <Auth />
            </AnimatedPage>
          }
        />
        <Route
          path="/auth/verify"
          element={
            <AnimatedPage>
              <AuthVerify />
            </AnimatedPage>
          }
        />
        <Route
          path="/install"
          element={
            <AnimatedPage>
              <Install />
            </AnimatedPage>
          }
        />

        {/* Protected routes - with layout */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Dashboard />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route
          path="/timetable"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Timetable />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <CalendarPage />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/courses"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Courses />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/assignments"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Assignments />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/study"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <StudyTimer />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/budget"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Budget />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/study-planner"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <StudyPlanner />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/locations"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Locations />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inspiration"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Inspiration />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Settings />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Layout>
                <AnimatedPage>
                  <Profile />
                </AnimatedPage>
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* 404 page */}
        <Route
          path="*"
          element={
            <AnimatedPage>
              <NotFound />
            </AnimatedPage>
          }
        />
      </Routes>
    </AnimatePresence>
  );
};
