import { useMemo, useState } from 'react';
import {
  Map,
  CheckCircle2,
  Lock,
  ZoomIn,
  ArrowRight,
  Compass,
  Info,
  AlertTriangle,
  Sparkles,
  Server,
} from 'lucide-react';
import { useLabProgress } from '../../context/LabProgressContext';
import { useAuth } from '../../context/AuthContext';
import { COURSE_META, LEVEL0_STATIONS } from '../../data/curriculum';
import { PktDownloadCard } from '../common/PktDownloadCard';
import { LightboxModal } from '../common/LightboxModal';
import { ScreenshotDropPasteZone } from '../common/ScreenshotDropPasteZone';
import { ReadAloudButton } from '../common/ReadAloudButton';
import { MobileNetworkSimulator } from '../mobile/MobileNetworkSimulator';
import {
  compressImageFile,
  readRawImageDataUrl,
  uploadStudentScreenshot,
} from '../../services/storageService';
import { gradeStudentScreenshot } from '../../services/aiService';

export function TopologyBootCamp() {
  const { user } = useAuth();
  const { record, referenceScreens, deviceMode, setDeviceMode, completeLevel0Station, setActiveView } =
    useLabProgress();

  const stationStorageKey = user ? `bcc_cbis15_l0_station_${user.uid}` : null;

  const initialStation = useMemo(() => {
    if (!record) return 1;
    if (stationStorageKey) {
      const saved = Number(localStorage.getItem(stationStorageKey));
      if (saved >= 1 && saved <= 6) {
        const unlocked = saved === 1 || Boolean(record.level0.stations[saved - 1]?.completed);
        if (unlocked) return saved;
      }
    }
    const firstPending = LEVEL0_STATIONS.find((s) => !record.level0.stations[s.stationId]?.completed);
    return firstPending ? firstPending.stationId : 6;
  }, [record, stationStorageKey]);

  const [selectedStationId, setSelectedStationIdState] = useState<number>(initialStation);
  const setSelectedStationId = (stationId: number) => {
    setSelectedStationIdState(stationId);
    if (stationStorageKey) {
      try {
        localStorage.setItem(stationStorageKey, String(stationId));
      } catch {
        // ignore
      }
    }
  };
  const [uploading, setUploading] = useState(false);
  const [scanStatus, setScanStatus] = useState('Scanning screenshot...');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; title: string; caption?: string } | null>(
    null
  );

  if (!record || !user) return null;

  const screen0 = referenceScreens.find((s) => s.screenIndex === 0);
  const completedCount = LEVEL0_STATIONS.filter(
    (s) => record.level0.stations[s.stationId]?.completed
  ).length;

  const activeSpec = LEVEL0_STATIONS.find((s) => s.stationId === selectedStationId) || LEVEL0_STATIONS[0];
  const activeRefScreen = referenceScreens.find((s) => s.screenIndex === activeSpec.screenIndex);
  const activeProgress = record.level0.stations[activeSpec.stationId];

  const isStationUnlocked = (stationId: number) => {
    if (stationId === 1) return true;
    return Boolean(record.level0.stations[stationId - 1]?.completed);
  };

  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Please paste or upload a PNG or JPG screenshot captured from Cisco Packet Tracer.');
      return;
    }

    setUploadError(null);
    setUploading(true);
    setScanStatus('Preparing screenshot for Vision OCR scan...');
    try {
      // Collect perceptual hashes from all OTHER stations & levels to block duplicate reuse
      const existingFingerprints: Array<{ label: string; hash: string }> = [];
      for (let st = 1; st <= 6; st++) {
        if (st === activeSpec.stationId) continue;
        const fp = record.level0.stations[st]?.submission?.imageFingerprint;
        if (fp) existingFingerprints.push({ label: `Station 0.${st}`, hash: fp });
      }
      ([1, 2, 3, 4, 5] as const).forEach((lvl) => {
        const fp = record.levels[lvl]?.screenshotSubmission?.imageFingerprint;
        if (fp) existingFingerprints.push({ label: `Level ${lvl}`, hash: fp });
      });

      const [rawDataUrl, compressedDataUrl] = await Promise.all([
        readRawImageDataUrl(file),
        compressImageFile(file),
      ]);
      const grade = await gradeStudentScreenshot({
        mode: 'level0',
        stationId: activeSpec.stationId,
        imageDataUrl: rawDataUrl,
        fileName: file.name,
        existingFingerprints,
        onProgress: (msg) => setScanStatus(msg),
      });

      const uploaded = await uploadStudentScreenshot(
        user.uid,
        `level0-station-${activeSpec.stationId}`,
        compressedDataUrl,
        file
      );

      await completeLevel0Station(activeSpec.stationId, {
        imageDataUrl: uploaded.url,
        storagePath: uploaded.storagePath,
        fileName: file.name,
        uploadedAt: new Date().toISOString(),
        passed: grade.passed,
        score: grade.score,
        feedback: grade.feedback,
        detectedEvidence: grade.detectedEvidence,
        imageFingerprint: grade.passed ? grade.imageFingerprint : undefined,
        aiSource: grade.aiSource,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to verify screenshot.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header Banner */}
      <div className="noc-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2 lg:max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-sky-100 px-2.5 py-1 font-mono text-xs font-bold text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                  <Compass className="h-3.5 w-3.5" />
                  LEVEL 0 · MANDATORY ORIENTATION
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {completedCount} / 6 Stations Confirmed · {record.level0.score.toFixed(1)} / 10 pts
                </span>
              </div>
              <ReadAloudButton
                id="l0-header"
                label="Level 0 Topology Boot Camp overview"
                text={`Level 0 Mandatory Orientation: Topology Boot Camp, Know Your Healthy Baseline. ${completedCount} of 6 stations confirmed, ${record.level0.score.toFixed(1)} out of 10 points. Before answering your first Help Desk call, tour all 6 critical devices inside Barstow Community College's healthy branch network. Confirm each station to unlock Level 1: The Silent Workstation.`}
              />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Topology Boot Camp — Know Your Healthy Baseline
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Before answering your first Help Desk call, tour all 6 critical devices inside Barstow Community
              College&apos;s healthy branch network. Confirm each screen with Vision AI to unlock{' '}
              <strong>Level 1: The Silent Workstation</strong>.
            </p>
          </div>

          {/* Reference Topology Thumbnail (Screen 0) */}
          {screen0 && (
            <button
              type="button"
              onClick={() =>
                setLightbox({
                  url: screen0.imageUrl,
                  title: 'Screen 0 — BCC Branch Network Topology Overview',
                  caption: 'Reference map from Week 10 - Ch18_BASELINE.pkt',
                })
              }
              className="group relative w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-sky-400 lg:w-64 dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="relative h-32 w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                <img
                  src={screen0.imageUrl}
                  alt="BCC Branch Network Topology Overview"
                  className="h-full w-full object-contain p-1 transition duration-300 group-hover:scale-105"
                />
                <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-1 text-[11px] font-semibold text-white">
                  <ZoomIn className="h-3 w-3" />
                  Expand Map
                </span>
              </div>
              <div className="flex items-center gap-1.5 border-t border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:text-slate-200">
                <Map className="h-3.5 w-3.5 text-sky-500" />
                Screen 0: Network Topology Map
              </div>
            </button>
          )}
        </div>

        <div className="mt-5 space-y-3">
          {deviceMode === 'mobile' && (
            <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 text-xs text-emerald-950 sm:flex-row sm:items-center dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-200">
              <div>
                <p className="font-bold">Mobile Pocket Lab Active — No Desktop Packet Tracer Required!</p>
                <p className="mt-0.5 opacity-90">
                  Use the built-in Pocket Lab simulator below to inspect each device and submit verified screenshots on
                  your phone or tablet, or optionally download the Packet Tracer file below.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <ReadAloudButton
                  id="l0-mobile-banner"
                  compact
                  label="Mobile Pocket Lab mode notice"
                  text="Mobile Pocket Lab Active. No Desktop Packet Tracer Required. Use the built-in Pocket Lab simulator below to inspect each device and submit verified screenshots on your phone or tablet, or optionally download the Packet Tracer file below."
                />
                <button
                  type="button"
                  onClick={() => setDeviceMode('desktop')}
                  className="min-h-[36px] shrink-0 rounded-lg border border-emerald-400 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300"
                >
                  Switch to Desktop .pkt
                </button>
              </div>
            </div>
          )}

          <PktDownloadCard
            fileName={COURSE_META.baselinePkt.fileName}
            localPath={COURSE_META.baselinePkt.url}
            subtitle={
              deviceMode === 'mobile'
                ? 'Optional: Download if you want to open this baseline in Cisco Packet Tracer.'
                : 'Open this healthy baseline file in Cisco Packet Tracer to complete Stations 0.1–0.6.'
            }
          />
        </div>
      </div>

      {/* Boot Camp Completion Banner */}
      {record.level0.completed && (
        <div className="animate-fade-slide flex flex-col items-start justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 sm:flex-row sm:items-center dark:border-emerald-800/80 dark:bg-emerald-950/35">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                Topology Boot Camp Complete — 10 / 10 Points &amp; &ldquo;Topology Scout&rdquo; Badge Earned!
              </h2>
              <p className="mt-0.5 text-xs text-emerald-800/90 dark:text-emerald-300/80">
                You now know the healthy BCC Branch baseline. Your first live Help Desk incident ticket is waiting!
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ReadAloudButton
              id="l0-complete-banner"
              compact
              label="Topology Boot Camp completion notice"
              text="Topology Boot Camp Complete! You earned 10 out of 10 points and the Topology Scout badge. Your first live Help Desk incident ticket is waiting."
            />
            <button
              type="button"
              id="start-level-1-btn"
              onClick={() => setActiveView('level1')}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
            >
              Launch Level 1 Ticket
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Station Progress Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {LEVEL0_STATIONS.map((station) => {
          const done = Boolean(record.level0.stations[station.stationId]?.completed);
          const unlocked = isStationUnlocked(station.stationId);
          const active = selectedStationId === station.stationId;
          return (
            <button
              key={station.stationId}
              type="button"
              disabled={!unlocked}
              onClick={() => {
                setSelectedStationId(station.stationId);
                setUploadError(null);
              }}
              className={`flex min-h-[70px] flex-col items-start rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-sky-500 bg-sky-50/90 ring-2 ring-sky-500/20 dark:border-sky-400 dark:bg-sky-950/40'
                  : done
                    ? 'border-emerald-200 bg-white hover:border-emerald-400 dark:border-emerald-900/60 dark:bg-[#121a24] dark:hover:border-emerald-700'
                    : unlocked
                      ? 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#121a24] dark:hover:border-slate-700'
                      : 'cursor-not-allowed border-slate-200/70 bg-slate-100/60 opacity-60 dark:border-slate-800/60 dark:bg-slate-900/40'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
                  Station {station.code}
                </span>
                {done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : !unlocked ? (
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                )}
              </div>
              <p className="mt-1.5 line-clamp-1 text-xs font-semibold text-slate-900 dark:text-white">
                {station.deviceName}
              </p>
              <p className="line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                {station.deviceModel}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Station Detail Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Briefing + Exact Click Path */}
        <div className="space-y-5 lg:col-span-7">
          <div className="noc-panel rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-400">
                  <Server className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-xs font-bold text-sky-600 uppercase dark:text-sky-400">
                    Exploration Station {activeSpec.code} · {activeSpec.deviceModel}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {activeSpec.title}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {activeProgress?.completed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirmed
                  </span>
                )}
                <ReadAloudButton
                  id={`l0-briefing-${activeSpec.stationId}`}
                  label={`Station ${activeSpec.code} Device Briefing`}
                  text={`Exploration Station ${activeSpec.code}: ${activeSpec.title}. Device: ${activeSpec.deviceName}, ${activeSpec.deviceRole}. ${activeSpec.plainEnglishBriefing} Why this matters in Chapter 18: ${activeSpec.whyItMatters}`}
                />
              </div>
            </div>

            {/* Plain-English Device Briefing */}
            <div className="mt-4 space-y-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  <Info className="h-3.5 w-3.5 text-sky-500" />
                  Plain-English Device Briefing — {activeSpec.deviceRole}
                </h3>
                <p
                  className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
                  dangerouslySetInnerHTML={{
                    __html: activeSpec.plainEnglishBriefing
                      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900 dark:text-white">$1</strong>')
                      .replace(
                        /`(.+?)`/g,
                        '<code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-sky-800 dark:bg-slate-800 dark:text-sky-300">$1</code>'
                      ),
                  }}
                />
              </div>

              <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
                <strong className="font-semibold">Why this matters in Chapter 18: </strong>
                {activeSpec.whyItMatters}
              </div>
            </div>

            {/* Exact Packet Tracer Click-Path Instructions */}
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Exact Packet Tracer Click-Path Instructions
                </h3>
                <ReadAloudButton
                  id={`l0-steps-${activeSpec.stationId}`}
                  compact
                  label={`Station ${activeSpec.code} step-by-step instructions`}
                  text={`Step-by-step instructions for Station ${activeSpec.code}. ${
                    activeSpec.stationId === 1
                      ? 'Important C L I tip: press Enter first after opening the C L I tab so the Switch prompt wakes up. '
                      : ''
                  }${activeSpec.clickPath.map((s, idx) => `Step ${idx + 1}: ${s}`).join(' ')}`}
                />
              </div>

              {activeSpec.stationId === 1 && (
                <div className="mt-2.5 rounded-lg border border-sky-300/80 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-950 dark:border-sky-800/80 dark:bg-sky-950/35 dark:text-sky-200">
                  <strong className="font-bold">CLI Tip — Press Enter First!</strong> When you open the{' '}
                  <strong className="font-semibold">CLI</strong> tab on Switch0, click inside the console window and
                  press{' '}
                  <kbd className="rounded border border-sky-400/70 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-900 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-200">
                    Enter
                  </kbd>{' '}
                  before typing <code className="font-mono font-semibold">show vlan brief</code> so the{' '}
                  <code className="font-mono font-semibold">Switch&gt;</code> prompt wakes up.
                </div>
              )}

              <ol className="mt-3 space-y-2.5">
                {activeSpec.clickPath.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 font-mono text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span
                      dangerouslySetInnerHTML={{
                        __html: step
                          .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900 dark:text-white">$1</strong>')
                          .replace(
                            /`(.+?)`/g,
                            '<code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-sky-800 dark:bg-slate-800 dark:text-sky-300">$1</code>'
                          ),
                      }}
                    />
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Mobile Built-In Packet Tracer Pocket Lab */}
          {deviceMode === 'mobile' && (
            <MobileNetworkSimulator
              context={{ kind: 'level0', stationId: activeSpec.stationId }}
              busy={uploading}
              busyLabel={scanStatus}
              onCaptureScreenshot={handleImageFile}
            />
          )}
        </div>

        {/* Right: Target Visual + Student Confirmation Upload */}
        <div className="space-y-5 lg:col-span-5">
          {/* Instructor Reference Target Visual */}
          <div className="noc-panel rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Target Visual
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  What Your Screen Should Look Like
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <ReadAloudButton
                  id={`l0-target-${activeSpec.stationId}`}
                  compact
                  label={`Station ${activeSpec.code} target visual description`}
                  text={`Target Visual for Station ${activeSpec.code}, ${activeSpec.deviceName}. Check for: ${activeSpec.expectedObservation}`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      url: activeRefScreen?.imageUrl || activeSpec.defaultImageUrl,
                      title: `Station ${activeSpec.code} Target Visual — ${activeSpec.deviceName}`,
                      caption: activeSpec.expectedObservation,
                    })
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  Enlarge
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setLightbox({
                  url: activeRefScreen?.imageUrl || activeSpec.defaultImageUrl,
                  title: `Station ${activeSpec.code} Target Visual — ${activeSpec.deviceName}`,
                  caption: activeSpec.expectedObservation,
                })
              }
              className="group relative mt-3 block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-700"
            >
              <img
                src={activeRefScreen?.imageUrl || activeSpec.defaultImageUrl}
                alt={`Target reference screenshot for Station ${activeSpec.code}`}
                className="max-h-56 w-full object-contain transition duration-300 group-hover:scale-[1.02]"
              />
            </button>
            <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
              <strong className="text-slate-800 dark:text-slate-200">Check for: </strong>
              {activeSpec.expectedObservation}
            </p>
          </div>

          {/* Student Confirmation Upload */}
          <div className="noc-panel rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-sky-500" />
                Student Confirmation Screenshot
              </h3>
              <ReadAloudButton
                id={`l0-confirm-${activeSpec.stationId}`}
                compact
                label={`Station ${activeSpec.code} confirmation instructions and result`}
                text={`Student Confirmation Screenshot for Station ${activeSpec.code}. ${
                  deviceMode === 'mobile'
                    ? 'In Mobile Pocket Lab mode, tap Capture and Verify This Simulator Screen inside the Pocket Lab, or paste or upload a screenshot here.'
                    : 'Paste using Control V or Command V, or upload your Packet Tracer screenshot here.'
                } ${activeProgress?.submission ? `Latest Vision result: ${activeProgress.submission.passed ? 'Passed.' : 'Needs another capture.'} ${activeProgress.submission.feedback}` : ''}`}
              />
            </div>

            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {deviceMode === 'mobile'
                ? `Use the Mobile Pocket Lab simulator to capture Station ${activeSpec.code}, or paste/upload a screenshot below.`
                : `Paste or upload your Packet Tracer screenshot for Station ${activeSpec.code}. Vision AI scans the text and screen evidence to verify you navigated to the right device.`}
            </p>

            <div className="mt-3.5">
              <ScreenshotDropPasteZone
                inputId={`station-upload-${activeSpec.stationId}`}
                busy={uploading}
                busyLabel={scanStatus}
                defaultFilePrefix={`station-0-${activeSpec.stationId}-pasted`}
                onImageFile={handleImageFile}
                onError={(msg) => setUploadError(msg)}
              />
            </div>

            {uploadError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {activeProgress?.submission && (
              <div
                className={`mt-4 rounded-xl border p-3.5 text-xs ${
                  activeProgress.submission.passed
                    ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-200'
                    : 'border-amber-300 bg-amber-50/80 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">
                    {activeProgress.submission.passed ? 'Vision Check Passed!' : 'Needs Another Capture'}
                  </span>
                  <span className="font-mono text-[10px] opacity-75">
                    {activeProgress.submission.fileName}
                  </span>
                </div>
                <p className="mt-1 leading-relaxed">{activeProgress.submission.feedback}</p>

                {activeProgress.submission.passed && activeSpec.stationId < 6 && (
                  <button
                    type="button"
                    onClick={() => setSelectedStationId(activeSpec.stationId + 1)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Continue to Station 0.{activeSpec.stationId + 1}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {activeProgress.submission.passed && activeSpec.stationId === 6 && record.level0.completed && (
                  <button
                    type="button"
                    onClick={() => setActiveView('level1')}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
                  >
                    Enter Level 1: The Silent Workstation
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <LightboxModal
        imageUrl={lightbox?.url || null}
        title={lightbox?.title}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
