import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PublicLayout } from './components/layout/PublicLayout';
import { NotFoundView } from './components/ui/FeedbackStates';
import { EventDetailPage } from './pages/EventDetailPage';
import { EventsExplorePage } from './pages/EventsExplorePage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MyTicketsPage } from './pages/MyTicketsPage';
import { OrganizerDashboardPage } from './pages/organizer/OrganizerDashboardPage';
import { OrganizerEventDetailPage } from './pages/organizer/OrganizerEventDetailPage';
import { OrganizerEventFormPage } from './pages/organizer/OrganizerEventFormPage';
import { OrganizerEventsPage } from './pages/organizer/OrganizerEventsPage';
import { RolePortalShellPage } from './pages/Phase2ShellPages';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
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
            <RolePortalShellPage
              sectionTitle="Pengajuan & Status Izin Event"
              sectionDescription="Riwayat pengajuan izin event, pelacakan status verifikasi, dan catatan penolakan."
              phaseTarget="Phase 4"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/penyelenggara/kerja-sama"
        element={
          <ProtectedRoute allowedRoles={['penyelenggara']}>
            <RolePortalShellPage
              sectionTitle="Kerja Sama Penjualan Tiket"
              sectionDescription="Pengajuan kuota platform penjualan tiket dan monitoring daftar pemesan tiket."
              phaseTarget="Phase 4"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/penyelenggara/pemesan"
        element={
          <ProtectedRoute allowedRoles={['penyelenggara']}>
            <RolePortalShellPage
              sectionTitle="Data Pemesan Tiket"
              sectionDescription="Pantau daftar pemesan tiket pada seluruh event milik Anda."
              phaseTarget="Phase 4"
            />
          </ProtectedRoute>
        }
      />

      {/* Portal Staf Dinas Pariwisata (Phase 5) */}
      <Route
        path="/staf"
        element={
          <ProtectedRoute allowedRoles={['staf']}>
            <RolePortalShellPage
              sectionTitle="Dashboard Staf Dinas Pariwisata"
              sectionDescription="Ringkasan antrean pengajuan izin, kerja sama tiket, dan event menunggu evaluasi dampak."
              phaseTarget="Phase 5"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staf/izin"
        element={
          <ProtectedRoute allowedRoles={['staf']}>
            <RolePortalShellPage
              sectionTitle="Verifikasi Pengajuan Izin Event"
              sectionDescription="Tinjau pengajuan izin event dari penyelenggara dan berikan keputusan persetujuan atau penolakan."
              phaseTarget="Phase 5"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staf/kerja-sama"
        element={
          <ProtectedRoute allowedRoles={['staf']}>
            <RolePortalShellPage
              sectionTitle="Verifikasi Kerja Sama Tiket"
              sectionDescription="Verifikasi pengajuan kuota kerja sama penjualan tiket platform."
              phaseTarget="Phase 5"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staf/events"
        element={
          <ProtectedRoute allowedRoles={['staf']}>
            <RolePortalShellPage
              sectionTitle="Monitoring Event Terdaftar"
              sectionDescription="Pantau daftar seluruh event, status perizinan, dan masa pelaksanaan."
              phaseTarget="Phase 5"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staf/dampak"
        element={
          <ProtectedRoute allowedRoles={['staf']}>
            <RolePortalShellPage
              sectionTitle="Pencatatan & Riwayat Data Dampak"
              sectionDescription="Input dan kelola data pengunjung, lama tinggal, pengeluaran wisatawan, dan persepsi masyarakat."
              phaseTarget="Phase 5"
            />
          </ProtectedRoute>
        }
      />

      {/* Portal Kepala Dinas Pariwisata (Phase 5) */}
      <Route
        path="/kepala-dinas"
        element={
          <ProtectedRoute allowedRoles={['kepala']}>
            <RolePortalShellPage
              sectionTitle="Dashboard Eksekutif Evaluasi Dampak"
              sectionDescription="Ringkasan KPI eksekutif, tren pengunjung, lama tinggal, pengeluaran, dan persepsi masyarakat."
              phaseTarget="Phase 5"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/kepala-dinas/rekap"
        element={
          <ProtectedRoute allowedRoles={['kepala']}>
            <RolePortalShellPage
              sectionTitle="Laporan & Rekapitulasi Dampak Pariwisata"
              sectionDescription="Perbandingan antar-event, peringkat penyelenggara, dan detail laporan evaluasi periode tertentu."
              phaseTarget="Phase 5"
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/kepala-dinas/perizinan"
        element={
          <ProtectedRoute allowedRoles={['kepala']}>
            <RolePortalShellPage
              sectionTitle="Pemantauan Status Perizinan & Kerja Sama"
              sectionDescription="Tampilan read-only untuk memantau seluruh status pengajuan izin dan kerja sama tiket."
              phaseTarget="Phase 5"
            />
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
