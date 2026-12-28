import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PublicLayout } from './components/layout/PublicLayout';
import { NotFoundView } from './components/ui/FeedbackStates';
import { EventDetailPage } from './pages/EventDetailPage';
import { EventsExplorePage } from './pages/EventsExplorePage';
import { ExecutiveAnalyticsPage } from './pages/executive/ExecutiveAnalyticsPage';
import { ExecutiveDashboardPage } from './pages/executive/ExecutiveDashboardPage';
import { ExecutiveRankingPage } from './pages/executive/ExecutiveRankingPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MyTicketsPage } from './pages/MyTicketsPage';
import { OrganizerCooperationsPage } from './pages/organizer/OrganizerCooperationsPage';
import { OrganizerDashboardPage } from './pages/organizer/OrganizerDashboardPage';
import { OrganizerEventDetailPage } from './pages/organizer/OrganizerEventDetailPage';
import { OrganizerEventFormPage } from './pages/organizer/OrganizerEventFormPage';
import { OrganizerEventsPage } from './pages/organizer/OrganizerEventsPage';
import { OrganizerOrdersPage } from './pages/organizer/OrganizerOrdersPage';
import { OrganizerPermitsPage } from './pages/organizer/OrganizerPermitsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { TourismReportPage } from './pages/shared/TourismReportPage';
import { StaffCooperationsPage } from './pages/staff/StaffCooperationsPage';
import { StaffDashboardPage } from './pages/staff/StaffDashboardPage';
import { StaffEventMonitoringPage } from './pages/staff/StaffEventMonitoringPage';
import { StaffImpactPage } from './pages/staff/StaffImpactPage';
import { StaffPermitsPage } from './pages/staff/StaffPermitsPage';
import { StaffUnevaluatedEventsPage } from './pages/staff/StaffUnevaluatedEventsPage';
import { TicketDetailPage } from './pages/TicketDetailPage';

export default function App() {
  return (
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
  );
}
