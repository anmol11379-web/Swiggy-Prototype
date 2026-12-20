import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LectureGapProvider, useLectureGap } from './store/LectureGapContext';
import { Layout } from './components/Layout';
import { StudentHome } from './pages/student/StudentHome';
import { TimetablePage } from './pages/student/TimetablePage';
import { RestaurantsPage } from './pages/student/RestaurantsPage';
import { RestaurantMenuPage } from './pages/student/RestaurantMenuPage';
import { CheckoutPage } from './pages/student/CheckoutPage';
import { GroupOrderPage } from './pages/student/GroupOrderPage';
import { OrdersPage } from './pages/student/OrdersPage';
import { RestaurantDashboard } from './pages/restaurant/RestaurantDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import type { UserRole } from './types';

const RoleGuard: React.FC<{ allow: UserRole; children: React.ReactNode }> = ({
  allow,
  children,
}) => {
  const { currentRole, switchRole } = useLectureGap();
  if (currentRole !== allow) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center border border-orange-100 shadow-xs space-y-4 my-12">
        <h2 className="font-display text-xl font-bold text-[#202124]">
          {allow.charAt(0).toUpperCase() + allow.slice(1)} Access Required
        </h2>
        <p className="text-sm text-[#777777]">
          You are currently viewing the <strong>{currentRole}</strong> interface. Switch to{' '}
          <strong>{allow}</strong> mode to access this dashboard.
        </p>
        <button
          type="button"
          onClick={() => switchRole(allow)}
          className="rounded-2xl bg-[#FC8019] px-6 py-3 text-sm font-bold text-white hover:bg-[#E36B09] cursor-pointer"
        >
          Switch to {allow.charAt(0).toUpperCase() + allow.slice(1)} Mode
        </button>
      </div>
    );
  }
  return <>{children}</>;
};

export function App() {
  return (
    <LectureGapProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/student" replace />} />
            <Route
              path="/student"
              element={
                <RoleGuard allow="student">
                  <StudentHome />
                </RoleGuard>
              }
            />
            <Route
              path="/student/timetable"
              element={
                <RoleGuard allow="student">
                  <TimetablePage />
                </RoleGuard>
              }
            />
            <Route
              path="/student/restaurants"
              element={
                <RoleGuard allow="student">
                  <RestaurantsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/student/restaurants/:id"
              element={
                <RoleGuard allow="student">
                  <RestaurantMenuPage />
                </RoleGuard>
              }
            />
            <Route
              path="/student/checkout"
              element={
                <RoleGuard allow="student">
                  <CheckoutPage />
                </RoleGuard>
              }
            />
            <Route
              path="/student/group"
              element={
                <RoleGuard allow="student">
                  <GroupOrderPage />
                </RoleGuard>
              }
            />
            <Route
              path="/student/orders"
              element={
                <RoleGuard allow="student">
                  <OrdersPage />
                </RoleGuard>
              }
            />
            <Route
              path="/student/orders/:orderId"
              element={
                <RoleGuard allow="student">
                  <OrdersPage />
                </RoleGuard>
              }
            />

            <Route
              path="/restaurant"
              element={
                <RoleGuard allow="restaurant">
                  <RestaurantDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="/admin"
              element={
                <RoleGuard allow="admin">
                  <AdminDashboard />
                </RoleGuard>
              }
            />
            <Route path="*" element={<Navigate to="/student" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </LectureGapProvider>
  );
}

export default App;
