import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CloudUpload, Download, Loader2, LogIn, LogOut, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useAthleticsData } from '../context/AthleticsDataContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, FIRESTORE_QUOTA_UPGRADE_URL } from '../firebase';
import {
  migrateAllEmbeddedImagesToCloudinary,
  type MigrationProgress,
} from '../services/cloudinaryService';
import {
  countEmbeddedFirestoreImages,
  getCloudinaryMigrationUiState,
} from '../utils/cloudinaryLogic';
import type { AdminUser, PageKey } from '../types/athletics';
import {
  addAuthorizedAdmin,
  listAuthorizedAdmins,
  removeAuthorizedAdmin,
} from '../services/athleticsService';
import { AdminEventsManager } from '../components/admin/AdminEventsManager';
import { AdminInterIitManager } from '../components/admin/AdminInterIitManager';
import {
  AdminGalleryManager,
  AdminTeamManager,
} from '../components/admin/AdminRecordsTeamGallery';
import { AdminBrandingManager } from '../components/admin/AdminBrandingManager';
import { AdminLandingManager } from '../components/admin/AdminLandingManager';
import { AdminSiteContentManager } from '../components/admin/AdminSiteContentManager';
import { AdminAnalyticsPanel } from '../components/admin/AdminAnalyticsPanel';

interface AdminPageProps {
  onNavigate: (page: PageKey) => void;
}

type AdminTab =
  | 'analytics'
  | 'landing'
  | 'site-content'
  | 'events'
  | 'inter-iit'
  | 'team'
  | 'gallery'
  | 'branding'
  | 'coordinators';

export function AdminPage({ onNavigate }: AdminPageProps) {
  const {
    events,
    interIitEditions,
    teamMembers,
    galleryPhotos,
    branding,
    landingConfig,
    siteContent,
    customSections,
    sources,
    quotaExceeded,
    user,
    authReady,
    isAdmin,
    authError,
    signInWithGoogle,
    signOutCoordinator,
    refreshData,
    refreshSections,
    exportBackupSnapshotJson,
  } = useAthleticsData();

  const [activeTab, setActiveTab] = useState<AdminTab>('landing');
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [adminErr, setAdminErr] = useState<string | null>(null);
  const [migrating, setMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState<MigrationProgress | null>(null);
  const [migrationMsg, setMigrationMsg] = useState<string | null>(null);
  const [migrationErr, setMigrationErr] = useState<string | null>(null);

  const embeddedImageCount = useMemo(
    () =>
      countEmbeddedFirestoreImages({
        branding,
        landingConfig,
        events,
        interIitEditions,
        teamMembers,
        galleryPhotos,
        customSections,
      }),
    [branding, landingConfig, events, interIitEditions, teamMembers, galleryPhotos, customSections]
  );

  const cloudUi = useMemo(
    () =>
      getCloudinaryMigrationUiState({
        quotaExceeded,
        embeddedImageCount,
        migrating,
        completed: migrationProgress?.completed,
        total: migrationProgress?.total,
        migrationMsg,
      }),
    [quotaExceeded, embeddedImageCount, migrating, migrationProgress, migrationMsg]
  );

  const handleMigrateToCloudinary = async () => {
    if (migrating || embeddedImageCount === 0) return;
    setMigrating(true);
    setMigrationErr(null);
    setMigrationMsg(null);
    setMigrationProgress({ completed: 0, total: embeddedImageCount, currentLabel: 'Starting…' });
    try {
      const result = await migrateAllEmbeddedImagesToCloudinary(
        {
          branding,
          landingConfig,
          events,
          interIitEditions,
          teamMembers,
          galleryPhotos,
          customSections,
        },
        embeddedImageCount,
        setMigrationProgress
      );
      await refreshData(true, true);
      setMigrationMsg(
        `Moved ${result.migratedImages} photo${result.migratedImages === 1 ? '' : 's'} across ${result.updatedDocs} record${result.updatedDocs === 1 ? '' : 's'} to Cloudinary CDN. Your site now uses ~95% fewer Firestore read units.`
      );
    } catch (err) {
      setMigrationErr(
        err instanceof Error ? err.message : 'Unable to finish Cloudinary photo migration.'
      );
    } finally {
      setMigrating(false);
      setMigrationProgress(null);
    }
  };

  useEffect(() => {
    if (!isAdmin || activeTab !== 'coordinators') return;
    let active = true;
    listAuthorizedAdmins()
      .then((list) => {
        if (active) setAdmins(list);
      })
      .catch(() => {
        // Handled silently if none exist yet
      });
    return () => {
      active = false;
    };
  }, [isAdmin, activeTab]);

  const handleAddCoordinator = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminErr(null);
    setAdminMsg(null);
    if (!newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) {
      setAdminErr('Please provide UID, verified email, and coordinator name.');
      return;
    }
    try {
      await addAuthorizedAdmin({
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim(),
        displayName: newAdminName.trim(),
        role: 'coordinator',
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      const updated = await listAuthorizedAdmins();
      setAdmins(updated);
      setAdminMsg('Authorized coordinator added.');
    } catch (err) {
      setAdminErr(err instanceof Error ? err.message : 'Unable to add coordinator.');
    }
  };

  if (!authReady) {
    return (
      <div className="bg-[#0A0A0B] text-[#F8F7F4] min-h-[75vh] flex items-center justify-center px-6">
        <p className="text-sm font-mono text-[#A1A1AA]">Verifying coordinator session…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-[#0A0A0B] text-[#F8F7F4] min-h-[82vh] py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-lg w-full border border-[#26262A] bg-[#141416] p-8 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-mono tracking-[0.18em] uppercase text-[#F59E0B] mb-2">
              Restricted Access · Coordinators Only
            </p>
            <h1 className="font-athletic text-4xl font-bold uppercase tracking-tight">
              Coordinator Admin Portal
            </h1>
            <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed">
              Sign in with an authorized IIT Mandi Athletics coordinator Google account to manage
              landing page images and sections, publish inter-college and intra-college
              achievements, Inter IIT tallies, team profiles, gallery photos, and site branding.
            </p>
          </div>

          <div className="border-t border-b border-[#26262A] py-4 text-xs text-[#A1A1AA] space-y-1.5">
            <p>Public visitors do not need an account to browse the website.</p>
            <p>Self-registration and athlete logins are disabled by design.</p>
          </div>

          {authError && (
            <div role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              {authError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#26262A] hover:border-[#F59E0B] text-[#D4D4D8] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="bg-[#0A0A0B] text-[#F8F7F4] min-h-[82vh] py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-lg w-full border border-[#26262A] bg-[#141416] p-8 space-y-5">
          <p className="text-xs font-mono tracking-[0.18em] uppercase text-[#F59E0B]">
            Access Restricted
          </p>
          <h1 className="font-athletic text-4xl font-bold uppercase tracking-tight">
            Not an Authorized Coordinator
          </h1>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Your signed-in account (<strong className="text-[#F8F7F4]">{user.email}</strong>) is
            not currently listed as an authorized IIT Mandi Athletics administrator. All public
            modifications are blocked by Firestore security rules.
          </p>
          <div className="border border-[#26262A] bg-[#0A0A0B] p-4 text-xs font-mono text-[#A1A1AA] space-y-1">
            <p>Share this UID with the Head Coordinator to request access:</p>
            <p className="text-[#F59E0B] break-all select-all">{user.uid}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void signOutCoordinator()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#26262A] hover:bg-[#3F3F46] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#26262A] hover:border-[#F59E0B] text-[#D4D4D8] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const visibleEventCount = events.filter((e) => e.type !== 'upcoming').length;

  const tabs: { key: AdminTab; label: string; count?: number; hint: string }[] = [
    {
      key: 'analytics',
      label: 'Analytics',
      hint: 'Track unique visitors, total site visits, page views, and which buttons or links visitors clicked most.',
    },
    {
      key: 'landing',
      label: 'Landing & Sections',
      count: customSections.length > 0 ? 4 + customSections.length : undefined,
      hint: 'Edit or remove landing background & banner images, hide built-in blocks, or add new custom sections.',
    },
    {
      key: 'site-content',
      label: 'Site Text & Socials',
      count: siteContent.socialLinks.length,
      hint: 'Edit footer words, contact email, social handles (Instagram, YouTube, etc.), and headings across every page.',
    },
    {
      key: 'events',
      label: 'Inter & Intra Achievements',
      count: visibleEventCount,
      hint: 'Add sports fests, paste medal lists, and drop event photos.',
    },
    {
      key: 'inter-iit',
      label: 'Inter IIT',
      count: interIitEditions.length,
      hint: 'Update year-wise Inter IIT tallies, winners, and contingent photos.',
    },
    {
      key: 'team',
      label: 'Team',
      count: teamMembers.length,
      hint: 'Edit the Our Team page heading, intro paragraph & banner, upload athlete portraits, and rearrange display order.',
    },
    {
      key: 'gallery',
      label: 'Gallery',
      count: galleryPhotos.length,
      hint: 'Add or completely remove photography shown in the homepage and team visual archive.',
    },
    {
      key: 'branding',
      label: 'Logo & Branding',
      hint: 'Upload or change the official team logo shown in the website header and footer.',
    },
    {
      key: 'coordinators',
      label: 'Coordinators',
      hint: 'Authorize new captains/coordinators and review hosting notes.',
    },
  ];

  const activeTabInfo = tabs.find((t) => t.key === activeTab);

  const handleRefreshLanding = () => refreshSections(['landingConfig', 'customSections'], true);
  const handleRefreshSiteContent = () => refreshSections(['siteContent'], true);
  const handleRefreshEvents = () => refreshSections(['events'], true);
  const handleRefreshInterIit = () => refreshSections(['interIitEditions', 'landingConfig'], true);
  const handleRefreshTeam = () =>
    refreshSections(['teamMembers', 'siteContent', 'landingConfig'], true);
  const handleRefreshGallery = () => refreshSections(['galleryPhotos', 'landingConfig'], true);
  const handleRefreshBranding = () => refreshSections(['branding'], true);

  return (
    <div className="bg-[#0A0A0B] text-[#F8F7F4] min-h-screen py-10 md:py-12">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <header className="pb-5 border-b border-[#26262A] flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] uppercase text-[#F59E0B] mb-1.5">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Coordinator Session · {user.email}</span>
            </p>
            <h1 className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
              Athletics Admin Panel
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!cloudUi.canTrigger}
              title={cloudUi.tooltip}
              onClick={() => void handleMigrateToCloudinary()}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                cloudUi.canTrigger
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                  : 'border border-[#26262A] text-[#D4D4D8] opacity-55 cursor-not-allowed'
              }`}
            >
              {migrating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5" />
              )}
              <span>{cloudUi.buttonLabel}</span>
            </button>
            <button
              type="button"
              disabled={quotaExceeded && !exportBackupSnapshotJson()}
              title={
                quotaExceeded && !exportBackupSnapshotJson()
                  ? 'Available automatically once Firestore daily quota resets and live data loads'
                  : 'Download backup-snapshot.json (place inside public/ before deploying so visitors always see real backed-up data even if Firestore hits its daily limit)'
              }
              onClick={() => {
                const json = exportBackupSnapshotJson();
                if (!json) return;
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'backup-snapshot.json';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#26262A] hover:border-emerald-500 disabled:opacity-45 disabled:hover:border-[#26262A] disabled:cursor-not-allowed text-xs font-semibold uppercase tracking-wider text-[#D4D4D8] hover:text-emerald-300 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Backup</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2 border border-[#26262A] hover:border-[#F59E0B] text-xs font-semibold uppercase tracking-wider text-[#D4D4D8] cursor-pointer"
            >
              View Public Site
            </button>
            <button
              type="button"
              onClick={() => void signOutCoordinator()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#26262A] hover:bg-[#3F3F46] text-xs font-semibold uppercase tracking-wider text-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {quotaExceeded && (
          <div
            role="alert"
            className="border border-[#F59E0B]/50 bg-[#F59E0B]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#FDE68A]"
          >
            <p className="leading-relaxed">
              Your Firestore free-tier daily read quota has been reached for today. Quotas reset
              automatically at midnight Pacific time (1:30 PM IST).
            </p>
            <a
              href={FIRESTORE_QUOTA_UPGRADE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 px-3 py-1.5 bg-[#D97706] hover:bg-[#F59E0B] text-[#0A0A0B] font-bold uppercase tracking-wider text-[11px]"
            >
              View / Upgrade Quota
            </a>
          </div>
        )}

        <div
          className={`border p-4 space-y-2.5 text-xs ${
            cloudUi.bannerTone === 'ready'
              ? 'border-emerald-500/40 bg-emerald-950/20'
              : cloudUi.bannerTone === 'quota'
                ? 'border-[#26262A] bg-[#141416]'
                : 'border-emerald-500/25 bg-[#141416]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-mono uppercase tracking-wider text-[11px] text-emerald-400">
                Cloudinary CDN Photo Optimizer
              </p>
              <p className="text-[#D4D4D8] leading-relaxed">{cloudUi.bannerMessage}</p>
            </div>
            <button
              type="button"
              disabled={!cloudUi.canTrigger}
              title={cloudUi.tooltip}
              onClick={() => void handleMigrateToCloudinary()}
              className={`inline-flex items-center justify-center gap-2 shrink-0 px-4 py-2 text-xs font-semibold uppercase tracking-wider ${
                cloudUi.canTrigger
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                  : 'border border-[#26262A] text-[#A1A1AA] opacity-60 cursor-not-allowed'
              }`}
            >
              {migrating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5" />
              )}
              <span>{cloudUi.buttonLabel}</span>
            </button>
          </div>
          {migrating && migrationProgress && (
            <p className="text-[11px] font-mono text-emerald-300">
              Uploading: {migrationProgress.currentLabel}
            </p>
          )}
          {migrationErr && (
            <p role="alert" className="text-xs text-red-300 border border-red-500/40 bg-red-950/30 p-2.5">
              {migrationErr}
            </p>
          )}
        </div>

        <div className="space-y-3 border-b border-[#26262A] pb-4">
          <div
            role="tablist"
            aria-label="Admin content sections"
            className="flex flex-wrap items-center gap-2"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#D97706] border-[#D97706] text-white'
                      : 'bg-[#141416] border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F8F7F4]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-mono ${
                        active ? 'bg-black/25 text-white' : 'bg-[#0A0A0B] text-[#71717A]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {activeTabInfo && (
            <p className="text-xs text-[#A1A1AA]">{activeTabInfo.hint}</p>
          )}
        </div>

        <div>
          {activeTab === 'analytics' && <AdminAnalyticsPanel />}
          {activeTab === 'landing' && (
            <AdminLandingManager
              landingConfig={landingConfig}
              customSections={customSections}
              onChanged={handleRefreshLanding}
            />
          )}
          {activeTab === 'site-content' && (
            <AdminSiteContentManager
              siteContent={siteContent}
              onChanged={handleRefreshSiteContent}
            />
          )}
          {activeTab === 'events' && (
            <AdminEventsManager
              events={events}
              isTemplateMode={sources.events === 'template'}
              onChanged={handleRefreshEvents}
            />
          )}
          {activeTab === 'inter-iit' && (
            <AdminInterIitManager
              editions={interIitEditions}
              isTemplateMode={sources.interIitEditions === 'template'}
              landingConfig={landingConfig}
              onChanged={handleRefreshInterIit}
            />
          )}
          {activeTab === 'team' && (
            <AdminTeamManager
              members={teamMembers}
              isTemplateMode={sources.teamMembers === 'template'}
              siteContent={siteContent}
              landingConfig={landingConfig}
              onChanged={handleRefreshTeam}
            />
          )}
          {activeTab === 'gallery' && (
            <AdminGalleryManager
              photos={galleryPhotos}
              isTemplateMode={sources.galleryPhotos === 'template'}
              landingConfig={landingConfig}
              onChanged={handleRefreshGallery}
            />
          )}
          {activeTab === 'branding' && (
            <AdminBrandingManager branding={branding} onChanged={handleRefreshBranding} />
          )}
          {activeTab === 'coordinators' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-5">
                <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4] pb-3 border-b border-[#26262A]">
                  Authorized Coordinators
                </h2>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  Primary bootstrapped head coordinator:{' '}
                  <span className="font-mono text-[#F59E0B]">{BOOTSTRAPPED_ADMIN_EMAIL}</span>. Add
                  additional verified coordinators by their Firebase Auth UID below so future
                  captains and media coordinators can publish achievements and photos securely.
                </p>

                {adminErr && (
                  <p role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                    {adminErr}
                  </p>
                )}
                {adminMsg && (
                  <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
                    {adminMsg}
                  </p>
                )}

                <form onSubmit={handleAddCoordinator} className="space-y-3">
                  <div>
                    <label htmlFor="coord-uid" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                      Coordinator Firebase UID *
                    </label>
                    <input
                      id="coord-uid"
                      type="text"
                      required
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs font-mono text-[#F8F7F4]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="coord-email" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                        Google Email *
                      </label>
                      <input
                        id="coord-email"
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
                      />
                    </div>
                    <div>
                      <label htmlFor="coord-name" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                        Display Name *
                      </label>
                      <input
                        id="coord-name"
                        type="text"
                        required
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Authorize Coordinator</span>
                  </button>
                </form>

                <div className="divide-y divide-[#26262A] pt-2">
                  {admins.length === 0 ? (
                    <p className="text-xs text-[#71717A] py-3">
                      No additional coordinators added yet.
                    </p>
                  ) : (
                    admins.map((a) => (
                      <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#F8F7F4]">{a.displayName}</p>
                          <p className="text-xs font-mono text-[#A1A1AA]">
                            {a.email} · {a.uid}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeAuthorizedAdmin(a.uid);
                            setAdmins(await listAuthorizedAdmins());
                          }}
                          aria-label={`Revoke access for ${a.displayName}`}
                          className="p-2 border border-[#26262A] hover:border-red-500 text-[#A1A1AA] hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-5 text-sm text-[#D4D4D8]">
                <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4] pb-3 border-b border-[#26262A]">
                  Hosting, Costs & Content Guide
                </h2>
                <div className="space-y-3 leading-relaxed text-xs sm:text-sm text-[#A1A1AA]">
                  <p>
                    <strong className="text-[#F8F7F4]">Zero-Cost Static + Free Tier Design:</strong>{' '}
                    The frontend builds into static assets deployable free on Firebase Hosting,
                    Netlify, Vercel, or GitHub Pages.
                  </p>
                  <p>
                    <strong className="text-[#F8F7F4]">Firebase Free Tier Limits:</strong> Firebase
                    Authentication (Google Sign-In) is free. Cloud Firestore’s free tier easily
                    covers typical university athletics traffic at ₹0/month unless you voluntarily
                    upgrade to a paid Blaze plan and exceed free quotas.
                  </p>
                  <p>
                    <strong className="text-[#F8F7F4]">Adding Competition Photos:</strong> Paste any
                    publicly hosted image URL (Google Drive/Photos direct link, Cloudinary, Imgur,
                    or commit JPEGs into <code className="text-[#F59E0B]">/src/assets/images/</code>
                    ) inside the Inter & Intra Achievements or Gallery tab with live previews.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
