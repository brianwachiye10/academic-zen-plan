import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "./ProtectedRoute";
import { Layout } from "./Layout";
import { PageTransition } from "./PageTransition";
import Dashboard from "@/pages/Dashboard";
import CalendarPage from "@/pages/CalendarPage";
import Courses from "@/pages/Courses";
import Assignments from "@/pages/Assignments";
import StudyTimer from "@/pages/StudyTimer";
import Budget from "@/pages/Budget";
import StudyPlanner from "@/pages/StudyPlanner";
import Locations from "@/pages/Locations";
import Inspiration from "@/pages/Inspiration";
import Settings from "@/pages/Settings";
import Auth from "@/pages/Auth";
import AuthVerify from "@/pages/AuthVerify";
import Profile from "@/pages/Profile";
import Install from "@/pages/Install";
import NotFound from "@/pages/NotFound";
import Timetable from "@/pages/Timetable";

export const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public routes - no layout */}
        <Route
          path="/auth"
          element={
            <PageTransition>
              <Auth />
            </PageTransition>
          }
        />
        <Route
          path="/auth/verify"
          element={
            <PageTransition>
              <AuthVerify />
            </PageTransition>
          }
        />
        <Route
          path="/install"
          element={
            <PageTransition>
              <Install />
            </PageTransition>
          }
        />

        {/* Protected routes - with layout */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Dashboard />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/timetable"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Timetable />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <CalendarPage />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/courses"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Courses />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/assignments"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Assignments />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/study"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <StudyTimer />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/budget"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Budget />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/study-planner"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <StudyPlanner />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/locations"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Locations />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inspiration"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Inspiration />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Settings />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Layout>
                <PageTransition>
                  <Profile />
                </PageTransition>
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* 404 page */}
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
};
