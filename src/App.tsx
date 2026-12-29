import React, { lazy, Suspense } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';
import { HashRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { PortalLayout } from './components/PortalLayout';
import { PageLoading, RouteLoading } from './components/RouteLoading';
import { Toasts } from './components/Toasts';
import { Empty } from './components/ui';
import { findPerson } from './data/model';
import { BatchDetailsPage } from './pages/BatchDetailsPage';
import { BatchesPage } from './pages/BatchesPage';
import { LoginPage, SuperLoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { RedeemPointsPage, RewardHistoryPage } from './pages/RewardsPages';
import { StaffDashboard } from './pages/StaffDashboard';
import { SupportTicketsPage } from './pages/SupportTicketsPage';
import { SuperAdminDashboard } from './pages/superadmin/Dashboard';
import { BannerPage, BannersPage, FaqPage, MediaLibraryPage, NotificationsPage, StoriesPage } from './pages/superadmin/Engagement';
import { PaymentsPage, RewardSettingsPage } from './pages/superadmin/Finance';
import { RevaluationPage, SurveysPage } from './pages/superadmin/Operations';
import { PeoplePage, PermissionsPage, PersonPage, RestrictedAccessPage } from './pages/superadmin/People';
import { AdvancedFiltersPage, AuditLogsPage, HealthPage, LoginHistoryPage, MaintenancePage, RegionsPage, ReportsPage, SuggestionsPage, WorkTypesPage } from './pages/superadmin/System';
import { AppProvider, lastDoor, useApp } from './store/AppContext';
import type { UserRole } from './data/types';

const ShopListPage = lazy(() => import('./pages/ShopListPage'));

const Allow: React.FC<{ roles?: UserRole[]; children: React.ReactElement }> = ({ roles, children }) => {
  const { user } = useApp();
  if (!user) return <Navigate to={lastDoor()} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

/** Staff whose panel access is restricted can still open Support. */
const RestrictionGate: React.FC = () => {
  const { db, user } = useApp();
  const { pathname } = useLocation();
  const blocked = user && findPerson(db, user.id)?.restrictions.includes('Admin panel access');
  if (blocked && !pathname.startsWith('/support')) {
    return <div className="page"><Empty icon="lock" title="Your panel access is temporarily restricted" text="A Super Admin has to restore it. You can still contact Support." /><Link to="/support/tickets" className="btn btn-primary mt-4">Open Support</Link></div>;
  }
  return <Outlet />;
};

const SUPER_ROUTES: [string, React.ReactElement][] = [
  ['/users/admin', <PeoplePage key="Admin" role="Admin" />],
  ['/users/admin/:id', <PersonPage key="Admin" role="Admin" />],
  ['/users/validators', <PeoplePage key="Validator" role="Validator" />],
  ['/users/validators/:id', <PersonPage key="Validator" role="Validator" />],
  ['/users/surveyors', <PeoplePage key="Surveyor" role="Surveyor" />],
  ['/users/surveyors/:id', <PersonPage key="Surveyor" role="Surveyor" />],
  ['/users/restricted-access', <RestrictedAccessPage key="page" />],
  ['/control/permissions', <PermissionsPage key="page" />],
  ['/surveys', <SurveysPage key="page" />],
  ['/survey/revaluation', <RevaluationPage key="page" />],
  ['/announcement', <BannersPage key="page" />],
  ['/announcement/:id', <BannerPage key="page" />],
  ['/stories', <StoriesPage key="page" />],
  ['/notifications', <NotificationsPage key="page" />],
  ['/faqs', <FaqPage key="page" />],
  ['/media-library', <MediaLibraryPage key="page" />],
  ['/payment/request', <PaymentsPage key="page" />],
  ['/reward-settings', <RewardSettingsPage key="page" />],
  ['/control/maintenance', <MaintenancePage key="page" />],
  ['/control/health', <HealthPage key="page" />],
  ['/work/worktype', <WorkTypesPage key="page" />],
  ['/work/region', <RegionsPage key="page" />],
  ['/work/suggestions', <SuggestionsPage key="page" />],
  ['/control/advanced-filters', <AdvancedFiltersPage key="page" />],
  ['/control/audit-logs', <AuditLogsPage key="page" />],
  ['/control/reports', <ReportsPage key="page" />],
  ['/control/login-history', <LoginHistoryPage key="page" />],
];

const Dashboard: React.FC = () => (useApp().user?.role === 'super_admin' ? <SuperAdminDashboard /> : <StaffDashboard />);

export function App() {
  return (
    <LazyMotion strict features={() => import('./motionFeatures').then((f) => f.default)}><MotionConfig reducedMotion="user"><AppProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/slogin" element={<SuperLoginPage />} />
          <Route element={<Allow><PortalLayout /></Allow>}>
            <Route element={<RestrictionGate />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/batches" element={<BatchesPage />} />
              <Route path="/batches/:batchId" element={<BatchDetailsPage />} />
              <Route path="/shops" element={<Allow roles={['validator', 'super_admin']}><Suspense fallback={<PageLoading />}><ShopListPage /></Suspense></Allow>} />
              <Route path="/support/tickets" element={<SupportTicketsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/reward-history" element={<Allow roles={['validator', 'admin']}><RewardHistoryPage /></Allow>} />
              <Route path="/redeem-points" element={<Allow roles={['validator', 'admin']}><RedeemPointsPage /></Allow>} />
              {SUPER_ROUTES.map(([path, page]) => <Route key={path} path={path} element={<Allow roles={['super_admin']}>{page}</Allow>} />)}
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        <RouteLoading />
        <Toasts />
      </HashRouter>
    </AppProvider></MotionConfig></LazyMotion>
  );
}

export default App;
