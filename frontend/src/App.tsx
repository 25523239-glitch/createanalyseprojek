import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PublicLayout } from './components/layout/PublicLayout';
import { NotFoundView, PageLoader } from './components/ui/FeedbackStates';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// Route-based code splitting untuk halaman sekunder & portal peran (memisahkan bundle Recharts dari beranda publik)
const EventsExplorePage = lazy(() =>
  import('./pages/EventsExplorePage').then((m) => ({ default: m.EventsExplorePage })),
);
const EventDetailPage = lazy(() =>
  import('./pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage })),
);
const MyTicketsPage = lazy(() =>
  import('./pages/MyTicketsPage').then((m) => ({ default: m.MyTicketsPage })),
);
const TicketDetailPage = lazy(() =>
  import('./pages/TicketDetailPage').then((m) => ({ default: m.TicketDetailPage })),
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);

const OrganizerDashboardPage = lazy(() =>
  import('./pages/organizer/OrganizerDashboardPage').then((m) => ({ default: m.OrganizerDashboardPage })),
);
const OrganizerEventsPage = lazy(() =>
  import('./pages/organizer/OrganizerEventsPage').then((m) => ({ default: m.OrganizerEventsPage })),
);
const OrganizerEventFormPage = lazy(() =>
  import('./pages/organizer/OrganizerEventFormPage').then((m) => ({ default: m.OrganizerEventFormPage })),
);
const OrganizerEventDetailPage = lazy(() =>
  import('./pages/organizer/OrganizerEventDetailPage').then((m) => ({ default: m.OrganizerEventDetailPage })),
);
const OrganizerPermitsPage = lazy(() =>
  import('./pages/organizer/OrganizerPermitsPage').then((m) => ({ default: m.OrganizerPermitsPage })),
);
const OrganizerCooperationsPage = lazy(() =>
  import('./pages/organizer/OrganizerCooperationsPage').then((m) => ({ default: m.OrganizerCooperationsPage })),
);
const OrganizerOrdersPage = lazy(() =>
  import('./pages/organizer/OrganizerOrdersPage').then((m) => ({ default: m.OrganizerOrdersPage })),
);

const StaffDashboardPage = lazy(() =>
  import('./pages/staff/StaffDashboardPage').then((m) => ({ default: m.StaffDashboardPage })),
);
const StaffPermitsPage = lazy(() =>
  import('./pages/staff/StaffPermitsPage').then((m) => ({ default: m.StaffPermitsPage })),
);
const StaffCooperationsPage = lazy(() =>
  import('./pages/staff/StaffCooperationsPage').then((m) => ({ default: m.StaffCooperationsPage })),
);
const StaffEventMonitoringPage = lazy(() =>
  import('./pages/staff/StaffEventMonitoringPage').then((m) => ({ default: m.StaffEventMonitoringPage })),
);
const StaffImpactPage = lazy(() =>
  import('./pages/staff/StaffImpactPage').then((m) => ({ default: m.StaffImpactPage })),
);
const StaffUnevaluatedEventsPage = lazy(() =>
  import('./pages/staff/StaffUnevaluatedEventsPage').then((m) => ({ default: m.StaffUnevaluatedEventsPage })),
);

const ExecutiveDashboardPage = lazy(() =>
  import('./pages/executive/ExecutiveDashboardPage').then((m) => ({ default: m.ExecutiveDashboardPage })),
);
const ExecutiveAnalyticsPage = lazy(() =>
  import('./pages/executive/ExecutiveAnalyticsPage').then((m) => ({ default: m.ExecutiveAnalyticsPage })),
);
const ExecutiveRankingPage = lazy(() =>
  import('./pages/executive/ExecutiveRankingPage').then((m) => ({ default: m.ExecutiveRankingPage })),
);
const TourismReportPage = lazy(() =>
  import('./pages/shared/TourismReportPage').then((m) => ({ default: m.TourismReportPage })),
);

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<EventsExplorePage />} />
        <Route path="/events/:id" element={<EventDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/tiket-saya"
          element={
            <ProtectedRoute allowedRoles={['wisatawan', 'penyelenggara', 'staf', 'kepala']}>
              <MyTicketsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tiket-saya/:id"
          element={
            <ProtectedRoute allowedRoles={['wisatawan', 'penyelenggara', 'staf', 'kepala']}>
              <TicketDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profil"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Portal Penyelenggara Event (Phase 4) */}
        <Route
          path="/penyelenggara"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/penyelenggara/event"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerEventsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/penyelenggara/event/baru"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerEventFormPage mode="create" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/penyelenggara/event/:id"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerEventDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/penyelenggara/event/:id/edit"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerEventFormPage mode="edit" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/penyelenggara/izin"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerPermitsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/penyelenggara/kerja-sama"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerCooperationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/penyelenggara/pemesan"
          element={
            <ProtectedRoute allowedRoles={['penyelenggara']}>
              <OrganizerOrdersPage />
            </ProtectedRoute>
          }
        />

        {/* Portal Staf Dinas Pariwisata (Phase 5) */}
        <Route
          path="/staf"
          element={
            <ProtectedRoute allowedRoles={['staf']}>
              <StaffDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staf/izin"
          element={
            <ProtectedRoute allowedRoles={['staf']}>
              <StaffPermitsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staf/kerja-sama"
          element={
            <ProtectedRoute allowedRoles={['staf']}>
              <StaffCooperationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staf/events"
          element={
            <ProtectedRoute allowedRoles={['staf']}>
              <StaffEventMonitoringPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staf/dampak"
          element={
            <ProtectedRoute allowedRoles={['staf']}>
              <StaffImpactPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staf/belum-dievaluasi"
          element={
            <ProtectedRoute allowedRoles={['staf']}>
              <StaffUnevaluatedEventsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staf/laporan"
          element={
            <ProtectedRoute allowedRoles={['staf']}>
              <TourismReportPage />
            </ProtectedRoute>
          }
        />

        {/* Portal Kepala Dinas Pariwisata (Phase 5 — Read-Only) */}
        <Route
          path="/kepala-dinas"
          element={
            <ProtectedRoute allowedRoles={['kepala']}>
              <ExecutiveDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kepala-dinas/event"
          element={
            <ProtectedRoute allowedRoles={['kepala']}>
              <StaffEventMonitoringPage readOnly />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kepala-dinas/perizinan"
          element={
            <ProtectedRoute allowedRoles={['kepala']}>
              <StaffPermitsPage readOnly />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kepala-dinas/kerja-sama"
          element={
            <ProtectedRoute allowedRoles={['kepala']}>
              <StaffCooperationsPage readOnly />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kepala-dinas/dampak"
          element={
            <ProtectedRoute allowedRoles={['kepala']}>
              <ExecutiveAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kepala-dinas/peringkat"
          element={
            <ProtectedRoute allowedRoles={['kepala']}>
              <ExecutiveRankingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kepala-dinas/rekap"
          element={
            <ProtectedRoute allowedRoles={['kepala']}>
              <TourismReportPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <PublicLayout>
              <NotFoundView />
            </PublicLayout>
          }
        />
      </Routes>
    </Suspense>
  );
}
