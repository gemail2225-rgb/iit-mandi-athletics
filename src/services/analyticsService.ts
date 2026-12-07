import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AnalyticsClickCategory,
  AnalyticsClickRecord,
  AnalyticsDailyRecord,
  PageKey,
} from '../types/athletics';
import {
  getLocalIsoDate,
  isTrackablePublicPage,
  resolveVisitorIdentity,
  sanitizeAnalyticsTargetId,
} from '../utils/analyticsLogic';

export interface TrackClickInput {
  targetId: string;
  label: string;
  category: AnalyticsClickCategory;
  destination: string;
}

function getSafeStorage(kind: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Records a public site visit (and first-time unique visitor flag) atomically in Firestore.
 * Skips coordinator admin sessions and never throws into UI code.
 */
export async function recordSiteVisit(
  initialPage: PageKey,
  skipTracking = false
): Promise<void> {
  if (skipTracking || !isTrackablePublicPage(initialPage)) return;
  const { isNewSessionVisit, isNewUniqueVisitor } = resolveVisitorIdentity(
    getSafeStorage('local'),
    getSafeStorage('session')
  );
  if (!isNewSessionVisit) return;

  const dateKey = getLocalIsoDate();
  try {
    await setDoc(
      doc(db, 'analyticsDaily', dateKey),
      {
        date: dateKey,
        totalVisits: increment(1),
        uniqueVisitors: increment(isNewUniqueVisitor ? 1 : 0),
        totalClicks: increment(0),
        pageHome: increment(initialPage === 'home' ? 1 : 0),
        pageInterIit: increment(initialPage === 'inter-iit' ? 1 : 0),
        pageAchievements: increment(initialPage === 'achievements' ? 1 : 0),
        pageTeam: increment(initialPage === 'team' ? 1 : 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-blocking telemetry: ignore transient offline / network errors
  }
}

/**
 * Records a public page navigation view on the daily aggregate document.
 */
export async function recordPageView(
  page: PageKey,
  skipTracking = false
): Promise<void> {
  if (skipTracking || !isTrackablePublicPage(page)) return;
  const dateKey = getLocalIsoDate();
  try {
    await setDoc(
      doc(db, 'analyticsDaily', dateKey),
      {
        date: dateKey,
        totalVisits: increment(0),
        uniqueVisitors: increment(0),
        totalClicks: increment(0),
        pageHome: increment(page === 'home' ? 1 : 0),
        pageInterIit: increment(page === 'inter-iit' ? 1 : 0),
        pageAchievements: increment(page === 'achievements' ? 1 : 0),
        pageTeam: increment(page === 'team' ? 1 : 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-blocking
  }
}

/**
 * Records a button/link click on both the per-button counter and daily click total.
 */
export async function recordSiteClick(
  input: TrackClickInput,
  skipTracking = false
): Promise<void> {
  if (skipTracking) return;
  const safeId = sanitizeAnalyticsTargetId(input.targetId);
  const cleanLabel = input.label.trim().slice(0, 120) || safeId;
  const cleanDest = input.destination.trim().slice(0, 120) || 'site';
  const dateKey = getLocalIsoDate();

  try {
    await Promise.all([
      setDoc(
        doc(db, 'analyticsClicks', safeId),
        {
          targetId: safeId,
          label: cleanLabel.length >= 2 ? cleanLabel : 'Button Click',
          category: input.category,
          destination: cleanDest,
          clicks: increment(1),
          lastClickedDate: dateKey,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(db, 'analyticsDaily', dateKey),
        {
          date: dateKey,
          totalVisits: increment(0),
          uniqueVisitors: increment(0),
          totalClicks: increment(1),
          pageHome: increment(0),
          pageInterIit: increment(0),
          pageAchievements: increment(0),
          pageTeam: increment(0),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ]);
  } catch {
    // Non-blocking
  }
}

/**
 * Coordinator-only loader for daily visitor metrics and button/link click counts.
 */
export async function loadSiteAnalytics(): Promise<{
  daily: AnalyticsDailyRecord[];
  clicks: AnalyticsClickRecord[];
}> {
  if (!auth.currentUser?.uid) {
    throw new Error('Coordinator sign-in is required to view site analytics.');
  }
  try {
    const [dailySnap, clicksSnap] = await Promise.all([
      getDocs(query(collection(db, 'analyticsDaily'), limit(120))),
      getDocs(query(collection(db, 'analyticsClicks'), limit(120))),
    ]);

    const daily: AnalyticsDailyRecord[] = dailySnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        date: typeof data.date === 'string' ? data.date : d.id,
        totalVisits: Number(data.totalVisits) || 0,
        uniqueVisitors: Number(data.uniqueVisitors) || 0,
        totalClicks: Number(data.totalClicks) || 0,
        pageHome: Number(data.pageHome) || 0,
        pageInterIit: Number(data.pageInterIit) || 0,
        pageAchievements: Number(data.pageAchievements) || 0,
        pageTeam: Number(data.pageTeam) || 0,
      };
    });

    const clicks: AnalyticsClickRecord[] = clicksSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        targetId: typeof data.targetId === 'string' ? data.targetId : d.id,
        label: typeof data.label === 'string' ? data.label : d.id,
        category: (data.category as AnalyticsClickCategory) || 'Navigation',
        destination: typeof data.destination === 'string' ? data.destination : 'site',
        clicks: Number(data.clicks) || 0,
        lastClickedDate: typeof data.lastClickedDate === 'string' ? data.lastClickedDate : '',
      };
    });

    return { daily, clicks };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'analyticsDaily');
  }
}

/**
 * Coordinator-only reset of stored analytics counters (e.g. after testing before launch).
 */
export async function resetSiteAnalytics(): Promise<void> {
  if (!auth.currentUser?.uid) {
    throw new Error('Coordinator sign-in is required to reset analytics.');
  }
  try {
    const [dailySnap, clicksSnap] = await Promise.all([
      getDocs(query(collection(db, 'analyticsDaily'), limit(200))),
      getDocs(query(collection(db, 'analyticsClicks'), limit(200))),
    ]);
    const allRefs = [...dailySnap.docs.map((d) => d.ref), ...clicksSnap.docs.map((d) => d.ref)];
    for (let i = 0; i < allRefs.length; i += 400) {
      const batch = writeBatch(db);
      for (const ref of allRefs.slice(i, i + 400)) {
        batch.delete(ref);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'analyticsDaily');
  }
}
