import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  checkIsAuthorizedAdmin,
  DEFAULT_SITE_BRANDING,
  loadAllAthleticsData,
  loadAthleticsSections,
  type AthleticsDataSection,
} from '../services/athleticsService';
import {
  recordPageView,
  recordSiteClick,
  type TrackClickInput,
} from '../services/analyticsService';
import type {
  AthleticsEvent,
  AthleticsRecord,
  CustomLandingSection,
  GalleryPhoto,
  InterIitEdition,
  PageKey,
  SiteBranding,
  SiteContentConfig,
  SiteLandingConfig,
  TeamMember,
} from '../types/athletics';
import { DEFAULT_LANDING_CONFIG } from '../utils/landingSections';
import { DEFAULT_SITE_CONTENT } from '../utils/siteContent';
import {
  fetchStaticBackupSnapshot,
  isCacheEntryFresh,
  isFirestoreQuotaError,
  readCachedAthleticsDataset,
  serializeBackupSnapshot,
  writeCachedAthleticsDataset,
  type CachedAthleticsDataset,
} from '../utils/athleticsCache';
import { INITIAL_EVENTS } from '../data/events';
import { INITIAL_INTER_IIT_EDITIONS } from '../data/interIit';
import { INITIAL_RECORDS } from '../data/records';
import { INITIAL_TEAM_MEMBERS } from '../data/team';
import { INITIAL_GALLERY_PHOTOS } from '../data/gallery';

interface CollectionSources {
  events: 'firestore' | 'template';
  interIitEditions: 'firestore' | 'template';
  records: 'firestore' | 'template';
  teamMembers: 'firestore' | 'template';
  galleryPhotos: 'firestore' | 'template';
}

interface AthleticsContextValue {
  events: AthleticsEvent[];
  interIitEditions: InterIitEdition[];
  records: AthleticsRecord[];
  teamMembers: TeamMember[];
  galleryPhotos: GalleryPhoto[];
  branding: SiteBranding;
  landingConfig: SiteLandingConfig;
  siteContent: SiteContentConfig;
  customSections: CustomLandingSection[];
  liveCounts: {
    events: number;
    interIitEditions: number;
    records: number;
    teamMembers: number;
    galleryPhotos: number;
  };
  sources: CollectionSources;
  initialLoaded: boolean;
  loadingData: boolean;
  dataError: string | null;
  quotaExceeded: boolean;
  serviceUnavailable: boolean;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutCoordinator: () => Promise<void>;
  refreshData: (includeDrafts?: boolean, forceNetwork?: boolean) => Promise<void>;
  refreshSections: (sections: AthleticsDataSection[], includeDrafts?: boolean) => Promise<void>;
  exportBackupSnapshotJson: () => string | null;
  trackClick: (input: TrackClickInput) => void;
  trackPageView: (page: PageKey) => void;
}

const AthleticsDataContext = createContext<AthleticsContextValue | null>(null);

export function AthleticsDataProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<AthleticsEvent[]>([]);
  const [interIitEditions, setInterIitEditions] = useState<InterIitEdition[]>([]);
  const [records, setRecords] = useState<AthleticsRecord[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhoto[]>([]);
  const [branding, setBranding] = useState<SiteBranding>(DEFAULT_SITE_BRANDING);
  const [landingConfig, setLandingConfig] = useState<SiteLandingConfig>(DEFAULT_LANDING_CONFIG);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [customSections, setCustomSections] = useState<CustomLandingSection[]>([]);
  const [liveCounts, setLiveCounts] = useState({
    events: 0,
    interIitEditions: 0,
    records: 0,
    teamMembers: 0,
    galleryPhotos: 0,
  });
  const [sources, setSources] = useState<CollectionSources>({
    events: 'template',
    interIitEditions: 'template',
    records: 'template',
    teamMembers: 'template',
    galleryPhotos: 'template',
  });
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const latestDatasetRef = useRef<CachedAthleticsDataset | null>(null);

  const applyDataset = useCallback((remote: CachedAthleticsDataset) => {
    latestDatasetRef.current = remote;
    setLiveCounts({
      events: remote.events.length,
      interIitEditions: remote.interIitEditions.length,
      records: remote.records.length,
      teamMembers: remote.teamMembers.length,
      galleryPhotos: remote.galleryPhotos.length,
    });

    setEvents(remote.events.length > 0 ? remote.events : INITIAL_EVENTS);
    setInterIitEditions(
      remote.interIitEditions.length > 0 ? remote.interIitEditions : INITIAL_INTER_IIT_EDITIONS
    );
    setRecords(remote.records.length > 0 ? remote.records : INITIAL_RECORDS);
    setTeamMembers(remote.teamMembers.length > 0 ? remote.teamMembers : INITIAL_TEAM_MEMBERS);
    setGalleryPhotos(
      remote.galleryPhotos.length > 0
        ? remote.galleryPhotos
        : remote.landingConfig.useCustomGalleryOnly
          ? []
          : INITIAL_GALLERY_PHOTOS
    );
    setBranding(remote.branding);
    setLandingConfig(remote.landingConfig);
    setSiteContent(remote.siteContent);
    setCustomSections(remote.customSections);

    setSources({
      events: remote.events.length > 0 ? 'firestore' : 'template',
      interIitEditions: remote.interIitEditions.length > 0 ? 'firestore' : 'template',
      records: remote.records.length > 0 ? 'firestore' : 'template',
      teamMembers: remote.teamMembers.length > 0 ? 'firestore' : 'template',
      galleryPhotos:
        remote.galleryPhotos.length > 0 || remote.landingConfig.useCustomGalleryOnly
          ? 'firestore'
          : 'template',
    });
  }, []);

  const refreshData = useCallback(
    async (includeDrafts = false, forceNetwork = true) => {
      setLoadingData(true);
      setDataError(null);
      try {
        if (!forceNetwork) {
          const cached = await readCachedAthleticsDataset();
          if (cached?.data) {
            applyDataset(cached.data);
            setServiceUnavailable(false);
            setInitialLoaded(true);
            if (isCacheEntryFresh(cached, includeDrafts)) {
              setQuotaExceeded(false);
              setLoadingData(false);
              return;
            }
          }
        }

        const remote = await loadAllAthleticsData(includeDrafts);
        applyDataset(remote);
        setQuotaExceeded(false);
        setServiceUnavailable(false);
        void writeCachedAthleticsDataset(remote, includeDrafts);
      } catch (err) {
        const hitQuota = isFirestoreQuotaError(err);
        if (hitQuota) {
          setQuotaExceeded(true);
        }

        let hasRealData = Boolean(latestDatasetRef.current);
        if (!hasRealData) {
          const cached = await readCachedAthleticsDataset();
          if (cached?.data) {
            applyDataset(cached.data);
            hasRealData = true;
          }
        }
        if (!hasRealData) {
          const staticBackup = await fetchStaticBackupSnapshot();
          if (staticBackup) {
            applyDataset(staticBackup);
            hasRealData = true;
          }
        }

        if (hitQuota && !hasRealData) {
          // Never show mock/placeholder data when daily database quota is exceeded
          setServiceUnavailable(true);
        } else if (hasRealData) {
          setServiceUnavailable(false);
        } else {
          setEvents((prev) => (prev.length > 0 ? prev : INITIAL_EVENTS));
          setInterIitEditions((prev) =>
            prev.length > 0 ? prev : INITIAL_INTER_IIT_EDITIONS
          );
          setRecords((prev) => (prev.length > 0 ? prev : INITIAL_RECORDS));
          setTeamMembers((prev) => (prev.length > 0 ? prev : INITIAL_TEAM_MEMBERS));
          setGalleryPhotos((prev) => (prev.length > 0 ? prev : INITIAL_GALLERY_PHOTOS));
        }

        setDataError(
          hitQuota
            ? 'Daily Firestore free-tier read quota reached. Please try again later.'
            : 'Showing local data while live database sync is unavailable.'
        );
      } finally {
        setInitialLoaded(true);
        setLoadingData(false);
      }
    },
    [applyDataset]
  );

  const refreshSections = useCallback(
    async (sections: AthleticsDataSection[], includeDrafts = true) => {
      if (sections.length === 0) return;
      if (!latestDatasetRef.current) {
        await refreshData(includeDrafts, true);
        return;
      }

      setLoadingData(true);
      setDataError(null);
      try {
        const partial = await loadAthleticsSections(sections, includeDrafts);
        const merged: CachedAthleticsDataset = {
          ...latestDatasetRef.current,
          ...partial,
        };
        applyDataset(merged);
        setQuotaExceeded(false);
        void writeCachedAthleticsDataset(merged, includeDrafts);
      } catch (err) {
        if (isFirestoreQuotaError(err)) {
          setQuotaExceeded(true);
          setDataError(
            'Daily Firestore free-tier read quota reached. Showing cached content until quota resets at midnight Pacific.'
          );
        }
      } finally {
        setLoadingData(false);
      }
    },
    [applyDataset, refreshData]
  );

  // Hydrate instantly from local IndexedDB cache if available while auth resolves
  useEffect(() => {
    let active = true;
    void readCachedAthleticsDataset().then((cached) => {
      if (!active || !cached?.data) return;
      if (!latestDatasetRef.current) {
        applyDataset(cached.data);
        setInitialLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [applyDataset]);

  // Listen to Firebase Auth state (resolves in ~50-150ms)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        try {
          const authorized = await checkIsAuthorizedAdmin(
            nextUser.uid,
            nextUser.email,
            nextUser.emailVerified
          );
          setIsAdmin(authorized);
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Single-pass load after auth resolves (eliminates the public + admin double-fetch)
  useEffect(() => {
    if (!authReady) return;
    void refreshData(isAdmin, false);
  }, [authReady, isAdmin, refreshData]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      if (message.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completion.');
      } else {
        setAuthError(message);
      }
    }
  }, []);

  const signOutCoordinator = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setIsAdmin(false);
  }, []);

  const exportBackupSnapshotJson = useCallback((): string | null => {
    if (!latestDatasetRef.current) return null;
    // Only include published entries in the public fallback backup snapshot
    const current = latestDatasetRef.current;
    return serializeBackupSnapshot({
      ...current,
      events: current.events.filter((e) => e.published),
      interIitEditions: current.interIitEditions.filter((ed) => ed.published),
      records: current.records.filter((r) => r.published),
      teamMembers: current.teamMembers.filter((m) => m.published),
      galleryPhotos: current.galleryPhotos.filter((p) => p.published),
      customSections: current.customSections.filter((s) => s.published),
    });
  }, []);

  const trackClick = useCallback(
    (input: TrackClickInput) => {
      if (quotaExceeded) return;
      void recordSiteClick(input, isAdmin);
    },
    [isAdmin, quotaExceeded]
  );

  const trackPageView = useCallback(
    (page: PageKey) => {
      if (quotaExceeded) return;
      void recordPageView(page, isAdmin);
    },
    [isAdmin, quotaExceeded]
  );

  return (
    <AthleticsDataContext.Provider
      value={{
        events,
        interIitEditions,
        records,
        teamMembers,
        galleryPhotos,
        branding,
        landingConfig,
        siteContent,
        customSections,
        liveCounts,
        sources,
        initialLoaded,
        loadingData,
        dataError,
        quotaExceeded,
        serviceUnavailable,
        user,
        authReady,
        isAdmin,
        authError,
        signInWithGoogle,
        signOutCoordinator,
        refreshData,
        refreshSections,
        exportBackupSnapshotJson,
        trackClick,
        trackPageView,
      }}
    >
      {children}
    </AthleticsDataContext.Provider>
  );
}

export function useAthleticsData(): AthleticsContextValue {
  const ctx = useContext(AthleticsDataContext);
  if (!ctx) {
    throw new Error('useAthleticsData must be used inside AthleticsDataProvider');
  }
  return ctx;
}
