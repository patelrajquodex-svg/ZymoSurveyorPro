import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { PortalLayout } from './components/PortalLayout';
import { LoginPage } from './pages/LoginPage';
import { SuperAdminLoginPage } from './pages/SuperAdminLoginPage';
import { ValidationDeskDashboard } from './pages/ValidationDeskDashboard';
import { MyAssignedBatches } from './pages/MyAssignedBatches';
import { BatchDetailsSurveyReview } from './pages/BatchDetailsSurveyReview';
import { RedeemPointsPage, RewardHistoryPage } from './pages/RewardsPages';
import { SupportTicketsPage } from './pages/SupportTicketsPage';
import { MyProfilePage } from './pages/MyProfilePage';
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard';
import {
  PeopleListPage,
  PersonDetailsPage,
  RolePermissionsPage,
} from './pages/superadmin/SuperAdminPeople';
import {
  BatchesControlRoomPage,
  ReEvaluationPage,
  ReportCenterPage,
  SurveysPage,
} from './pages/superadmin/SuperAdminOperations';
import {
  AppHomeBannerPage,
  FaqPage,
  MediaLibraryPage,
  StoriesPage,
  SuperAdminNotificationsPage,
} from './pages/superadmin/SuperAdminEngagement';
import { RedeemRequestsPage, RewardSettingsPage } from './pages/superadmin/SuperAdminFinance';
import {
  AdvancedFilterCenterPage,
  AuditLogsPage,
  HealthStatusPage,
  LoginHistoryPage,
  MaintenanceModePage,
  RegionsPage,
  RestrictedAccessPage,
  WorkTypesPage,
} from './pages/superadmin/SuperAdminSystem';

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { role } = useApp();
  if (!role) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { role } = useApp();
  if (!role) return <Navigate to="/login" replace />;
  if (role === 'super_admin') return <Navigate to="/super-admin/dashboard" replace />;
  return <Navigate to={role === 'admin' ? '/admin/batches' : '/batches'} replace />;
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />

          <Route
            element={
              <RequireAuth>
                <PortalLayout />
              </RequireAuth>
            }
          >
            {/* Validator & Admin Routes */}
            <Route path="/dashboard" element={<ValidationDeskDashboard />} />
            <Route path="/batches" element={<MyAssignedBatches />} />
            <Route path="/batches/:batchId" element={<BatchDetailsSurveyReview />} />
            <Route path="/admin/batches" element={<MyAssignedBatches adminMode />} />
            <Route path="/admin/final-review" element={<BatchDetailsSurveyReview finalReview />} />
            <Route path="/rewards/redeem" element={<RedeemPointsPage />} />
            <Route path="/rewards/history" element={<RewardHistoryPage />} />
            <Route path="/support" element={<SupportTicketsPage />} />
            <Route path="/support/new" element={<SupportTicketsPage defaultRaiseOpen />} />
            <Route path="/profile" element={<MyProfilePage />} />

            {/* Super Admin Routes */}
            <Route path="/super-admin/dashboard" element={<SuperAdminDashboard />} />
            <Route path="/super-admin/admins" element={<PeopleListPage roleType="Admin" />} />
            <Route path="/super-admin/validators" element={<PeopleListPage roleType="Validator" />} />
            <Route path="/super-admin/surveyors" element={<PeopleListPage roleType="Surveyor" />} />
            <Route path="/super-admin/person/:personId" element={<PersonDetailsPage />} />
            <Route path="/super-admin/permissions" element={<RolePermissionsPage />} />
            <Route path="/super-admin/surveys" element={<SurveysPage defaultView="list" />} />
            <Route path="/super-admin/surveys-map" element={<SurveysPage defaultView="map" />} />
            <Route path="/super-admin/batches" element={<BatchesControlRoomPage />} />
            <Route path="/super-admin/re-evaluation" element={<ReEvaluationPage />} />
            <Route path="/super-admin/reports" element={<ReportCenterPage />} />
            <Route path="/super-admin/banners" element={<AppHomeBannerPage />} />
            <Route path="/super-admin/stories" element={<StoriesPage />} />
            <Route path="/super-admin/notifications" element={<SuperAdminNotificationsPage />} />
            <Route path="/super-admin/faq" element={<FaqPage />} />
            <Route path="/super-admin/media" element={<MediaLibraryPage />} />
            <Route path="/super-admin/support" element={<SupportTicketsPage />} />
            <Route path="/super-admin/redeem" element={<RedeemRequestsPage />} />
            <Route path="/super-admin/reward-settings" element={<RewardSettingsPage />} />
            <Route path="/super-admin/health" element={<HealthStatusPage />} />
            <Route path="/super-admin/work-types" element={<WorkTypesPage />} />
            <Route path="/super-admin/regions" element={<RegionsPage />} />
            <Route path="/super-admin/filters" element={<AdvancedFilterCenterPage />} />
            <Route path="/super-admin/audit-logs" element={<AuditLogsPage />} />
            <Route path="/super-admin/login-history" element={<LoginHistoryPage />} />
            <Route path="/super-admin/maintenance" element={<MaintenanceModePage />} />
            <Route path="/super-admin/restricted" element={<RestrictedAccessPage />} />
            <Route path="/super-admin/profile" element={<MyProfilePage />} />
          </Route>

          <Route path="/" element={<RootRedirect />} />
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
