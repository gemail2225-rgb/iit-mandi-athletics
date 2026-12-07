import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AthleticsDataProvider, useAthleticsData } from './context/AthleticsDataContext';
import { recordSiteVisit } from './services/analyticsService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LightboxModal } from './components/LightboxModal';
import { HomePage } from './pages/HomePage';
import { InterIitPage } from './pages/InterIitPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { TeamPage } from './pages/TeamPage';
import { AdminPage } from './pages/AdminPage';
import type { AthleticsEvent, GalleryPhoto, PageKey } from './types/athletics';

const VALID_PAGES: PageKey[] = ['home', 'inter-iit', 'achievements', 'team', 'admin'];

function readPageFromHash(): PageKey {
  const hash = window.location.hash.replace(/^#\/?/, '').trim() as PageKey;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

function AthleticsShell() {
  const {
    initialLoaded,
    loadingData,
    serviceUnavailable,
    authReady,
    isAdmin,
    refreshData,
    trackPageView,
  } = useAthleticsData();
  const [activePage, setActivePage] = useState<PageKey>(() => readPageFromHash());
  const [selectedEvent, setSelectedEvent] = useState<AthleticsEvent | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    photos: GalleryPhoto[];
    index: number | null;
  }>({ photos: [], index: null });
  const initialVisitLoggedRef = useRef(false);

  useEffect(() => {
    if (!authReady || initialVisitLoggedRef.current) return;
    initialVisitLoggedRef.current = true;
    void recordSiteVisit(activePage, isAdmin);
  }, [authReady, isAdmin, activePage]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readPageFromHash();
      setActivePage(next);
      setSelectedEvent(null);
      trackPageView(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [trackPageView]);

  const navigateTo = useCallback(
    (page: PageKey) => {
      setActivePage((prev) => {
        if (prev !== page) {
          trackPageView(page);
        }
        return page;
      });
      setSelectedEvent(null);
      if (window.location.hash !== `#${page}`) {
        window.history.pushState(null, '', `#${page}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [trackPageView]
  );

  const handleOpenEvent = useCallback(
    (event: AthleticsEvent) => {
      setActivePage((prev) => {
        if (prev !== 'achievements') {
          trackPageView('achievements');
        }
        return 'achievements';
      });
      setSelectedEvent(event);
      window.history.pushState(null, '', '#achievements');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [trackPageView]
  );

  useEffect(() => {
    if (selectedEvent) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [selectedEvent]);

  const handleOpenLightbox = useCallback((photos: GalleryPhoto[], startIndex: number) => {
    setLightboxState({ photos, index: startIndex });
  }, []);

  if (!initialLoaded) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-[#0A0A0B] text-[#F8F7F4] flex flex-col items-center justify-center px-6"
      >
        <div className="w-10 h-0.5 bg-[#26262A] overflow-hidden mb-5">
          <div className="w-1/2 h-full bg-[#D97706] animate-pulse" />
        </div>
        <p className="font-athletic text-xl sm:text-2xl font-bold uppercase tracking-[0.18em] text-[#F8F7F4]">
          IIT Mandi Athletics
        </p>
      </div>
    );
  }

  if (serviceUnavailable && activePage !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-[#F8F7F4] flex flex-col justify-between px-6 py-12">
        <div className="max-w-xl w-full mx-auto my-auto border border-[#26262A] bg-[#141416] p-8 sm:p-12 space-y-6 text-center">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#F59E0B]">
            IIT Mandi Athletics · Temporary Outage
          </p>
          <h1 className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#F8F7F4] leading-none">
            Site Is Temporarily Down
          </h1>
          <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
            Our website has temporarily reached its daily visitor traffic limit and is currently
            unavailable. Please check back shortly — all team records and photos are safe.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={loadingData}
              onClick={() => void refreshData(isAdmin, true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#D97706] hover:bg-[#F59E0B] disabled:opacity-60 text-[#0A0A0B] text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>{loadingData ? 'Checking…' : 'Try Again'}</span>
            </button>
          </div>
        </div>

        <footer className="text-center pt-8">
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('admin');
            }}
            className="text-xs font-mono text-[#71717A] hover:text-[#F59E0B] transition-colors"
          >
            Coordinator Portal
          </a>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#D97706] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      <Navbar activePage={activePage} onNavigate={navigateTo} />

      <main id="main-content" className="flex-1">
        {activePage === 'home' && (
          <HomePage
            onNavigate={navigateTo}
            onOpenEvent={handleOpenEvent}
            onOpenLightbox={handleOpenLightbox}
          />
        )}
        {activePage === 'inter-iit' && (
          <InterIitPage onOpenLightbox={handleOpenLightbox} />
        )}
        {activePage === 'achievements' && (
          <AchievementsPage
            selectedEvent={selectedEvent}
            onSelectEvent={setSelectedEvent}
            onOpenLightbox={handleOpenLightbox}
          />
        )}
        {activePage === 'team' && <TeamPage onOpenLightbox={handleOpenLightbox} />}
        {activePage === 'admin' && <AdminPage onNavigate={navigateTo} />}
      </main>

      <Footer onNavigate={navigateTo} />

      <LightboxModal
        photos={lightboxState.photos}
        activeIndex={lightboxState.index}
        onClose={() => setLightboxState({ photos: [], index: null })}
        onSelectIndex={(index) => setLightboxState((prev) => ({ ...prev, index }))}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AthleticsDataProvider>
        <AthleticsShell />
      </AthleticsDataProvider>
    </ErrorBoundary>
  );
}
