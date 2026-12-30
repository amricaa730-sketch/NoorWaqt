import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppSettingsProvider } from './hooks/useAppSettings';
import './i18n';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AssistantPage } from './pages/AssistantPage';
import { CalendarPage } from './pages/CalendarPage';
import { DuasPage } from './pages/DuasPage';
import { HadithSearchPage } from './pages/HadithSearchPage';
import { HajjUmrahPage } from './pages/HajjUmrahPage';
import { HomePage } from './pages/HomePage';
import { InheritancePage } from './pages/InheritancePage';
import { KidsPage } from './pages/KidsPage';
import { MasailPage } from './pages/MasailPage';
import { MosquesPage } from './pages/MosquesPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrayerTimesPage } from './pages/PrayerTimesPage';
import { QiblaPage } from './pages/QiblaPage';
import { QuranIndexPage } from './pages/QuranIndexPage';
import { RamadanPage } from './pages/RamadanPage';
import { SurahReaderPage } from './pages/SurahReaderPage';
import { TrackerPage } from './pages/TrackerPage';
import { ZakatPage } from './pages/ZakatPage';

export default function App() {
  return (
    <AppSettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/prayer-times" element={<PrayerTimesPage />} />
          <Route path="/ramadan" element={<RamadanPage />} />
          <Route path="/qibla" element={<QiblaPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/quran" element={<QuranIndexPage />} />
          <Route path="/quran/:surah" element={<SurahReaderPage />} />
          <Route path="/hadith" element={<HadithSearchPage />} />
          <Route path="/duas" element={<DuasPage />} />
          <Route path="/masail" element={<MasailPage />} />
          <Route path="/zakat" element={<ZakatPage />} />
          <Route path="/inheritance" element={<InheritancePage />} />
          <Route path="/hajj-umrah" element={<HajjUmrahPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/tracker" element={<TrackerPage />} />
          <Route path="/mosques" element={<MosquesPage />} />
          <Route path="/kids" element={<KidsPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/content" element={<AdminContentPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AppSettingsProvider>
  );
}
