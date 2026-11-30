import React, { useState } from 'react';
import {
  CheckCircle2,
  Upload,
  Loader2,
  Sparkles,
  RotateCcw,
  ZoomIn,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  FileArchive,
} from 'lucide-react';
import { useLabProgress } from '../../context/LabProgressContext';
import { compressImageFile } from '../../services/storageService';
import { verifyReferenceScreenshot } from '../../services/aiService';
import { LightboxModal } from '../common/LightboxModal';
import { COURSE_META, TICKET_LEVELS } from '../../data/curriculum';

const WIZARD_INSTRUCTIONS: Record<number, { prompt: string; checklist: string }> = {
  0: {
    prompt:
      'Upload Screen 0: Network Topology Overview from Week 10 - Ch18_BASELINE.pkt showing Switch0, Branch Router, RADIUS Server, WLC-2504, LAP-PT, Admin PC, Staff Laptop, and Guest Phone.',
    checklist: 'All wired link triangles green + wireless waves connecting Guest Phone & Staff Laptop to LAP-PT.',
  },
  1: {
    prompt:
      'Upload Screen 1 (Switch0): CLI output of `show vlan brief` confirming VLAN 1 (default), VLAN 10 (Staff), and VLAN 20 (Guest).',
    checklist: 'Switch0 CLI window showing active VLANs 1, 10, and 20 with port assignments.',
  },
  2: {
    prompt:
      'Upload Screen 2 (Branch Router): CLI output of `show ip interface brief` showing Gi0/0.1, Gi0/0.10, and Gi0/0.20 all up/up.',
    checklist: 'BranchRTR CLI showing 192.168.1.1, 192.168.10.1, and 192.168.20.1 in up/up state.',
  },
  3: {
    prompt:
      'Upload Screen 3 (RADIUS Server): Services -> DHCP screen showing guestPool, staffPool, and serverPool with WLC Address 192.168.1.11.',
    checklist: 'DHCP Service On + all three pools visible in the table.',
  },
  4: {
    prompt:
      'Upload Screen 4 (Light Weight Access Point0 / LAP-PT): Physical tab showing the AC power adapter seated in the power port.',
    checklist: 'LAP-PT Physical Device View showing ACCESS_POINT_POWER_ADAPTER plugged in.',
  },
  5: {
    prompt:
      'Upload Screen 5 (Wireless LAN Controller0 / WLC-2504): Admin PC Web Browser at https://192.168.1.11 showing WLANs (BCC-Staff and BCC-Guest enabled).',
    checklist: 'Cisco WLC WLANs dashboard listing BCC-Staff (802.1X) and BCC-Guest (PSK) Enabled.',
  },
  6: {
    prompt:
      'Upload Screen 6 (Admin PC): Command Prompt showing `ipconfig` (192.168.1.10) and successful `ping intranet.bcc.local` (192.168.1.2).',
    checklist: 'Both ipconfig output and 4/4 ping replies from 192.168.1.2 (0% loss) visible.',
  },
};

export function SetupWizardTab() {
  const { referenceScreens, updateReferenceScreen, resetReferenceScreens } = useLabProgress();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const activeScreen =
    referenceScreens.find((s) => s.screenIndex === activeIndex) || referenceScreens[0];
  const guide = WIZARD_INSTRUCTIONS[activeIndex];

  const handleUploadReplacement = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.type.startsWith('image/')) {
      setVerifyError('Please upload a PNG or JPG Packet Tracer screenshot.');
      return;
    }

    setVerifyError(null);
    setVerifying(true);
    try {
      const dataUrl = await compressImageFile(file);
      const result = await verifyReferenceScreenshot(activeIndex, dataUrl, file.name);

      if (!result.verified) {
        setVerifyError(result.confirmationMessage);
        return;
      }

      await updateReferenceScreen({
        ...activeScreen,
        imageUrl: dataUrl,
        verified: true,
        confidence: result.confidence,
        confirmationMessage: result.confirmationMessage,
        observedDetails: result.observedDetails,
        updatedAt: new Date().toISOString(),
        source: 'instructor-upload',
      });
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Vision verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Status Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center dark:border-emerald-900/70 dark:bg-emerald-950/25">
        <div className="flex items-start gap-3">
          <FileArchive className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
              All 7 Reference Screenshots &amp; 6 .pkt Files Loaded from Chapter 18 Files.zip
            </h2>
            <p className="mt-0.5 text-xs text-emerald-800/90 dark:text-emerald-300/80">
              Screens 0–6 are pre-verified and live for students in Level 0 Boot Camp. Use this Gemini Vision Setup
              Wizard anytime you want to upload updated Packet Tracer captures and re-verify them one screen at a time.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => resetReferenceScreens()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Archive Defaults
        </button>
      </div>

      {/* Screen 0..6 Step Selector */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {referenceScreens.map((screen) => {
          const active = screen.screenIndex === activeIndex;
          return (
            <button
              key={screen.screenIndex}
              type="button"
              onClick={() => {
                setActiveIndex(screen.screenIndex);
                setVerifyError(null);
              }}
              className={`rounded-xl border p-2.5 text-left transition ${
                active
                  ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-500/20 dark:border-sky-400 dark:bg-sky-950/40'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#121a24] dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold text-sky-700 dark:text-sky-400">
                  Screen {screen.screenIndex}
                </span>
                {screen.verified && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              </div>
              <p className="mt-1 line-clamp-1 text-xs font-semibold text-slate-900 dark:text-white">
                {screen.deviceName}
              </p>
              <p className="text-[10px] text-slate-500">
                {screen.screenIndex === 0 ? 'Topology' : `Station 0.${screen.screenIndex}`}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Wizard Step Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="noc-panel space-y-4 rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                <Sparkles className="h-3 w-3" />
                AI Setup Prompt · Screen {activeIndex} of 6
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                {activeScreen.title}
              </h3>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {activeScreen.source === 'archive' ? 'Zip Archive Seed' : 'Custom Upload'}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{guide.prompt}</p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white">Gemini Vision Checklist: </strong>
            {guide.checklist}
          </div>

          {/* Upload / Replace Control */}
          <label
            htmlFor={`wizard-upload-${activeIndex}`}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-5 text-center transition hover:border-sky-500 hover:bg-sky-50/40 dark:border-slate-700 dark:hover:border-sky-500 dark:hover:bg-sky-950/20"
          >
            {verifying ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
                <p className="mt-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
                  Gemini Vision verifying Screen {activeIndex}...
                </p>
              </>
            ) : (
              <>
                <Upload className="h-6 w-6 text-slate-400" />
                <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Upload New Reference Screenshot for Screen {activeIndex}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Gemini Vision verifies match &amp; updates student target image immediately
                </p>
              </>
            )}
            <input
              id={`wizard-upload-${activeIndex}`}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              disabled={verifying}
              onChange={handleUploadReplacement}
            />
          </label>

          {verifyError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{verifyError}</span>
            </div>
          )}

          {activeScreen.verified && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-200">
              <p className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                {activeScreen.confirmationMessage}
              </p>
              {activeScreen.observedDetails && activeScreen.observedDetails.length > 0 && (
                <ul className="mt-2 space-y-1 text-[11px] opacity-90">
                  {activeScreen.observedDetails.map((d, idx) => (
                    <li key={idx}>• {d}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Stepper Nav */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Previous Screen
            </button>
            <button
              type="button"
              disabled={activeIndex === 6}
              onClick={() => setActiveIndex((i) => Math.min(6, i + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-40"
            >
              Next Screen
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Active Student Target Preview */}
        <div className="noc-panel flex flex-col justify-between rounded-2xl p-5 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Active Student Target Visual ({activeScreen.stationLabel})
              </h3>
              <button
                type="button"
                onClick={() => setLightboxUrl(activeScreen.imageUrl)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                Full Size
              </button>
            </div>
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800">
              <img
                src={activeScreen.imageUrl}
                alt={activeScreen.title}
                className="max-h-80 w-full object-contain"
              />
            </div>
          </div>

          {/* Hosted .pkt Files Verification Manifest */}
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h4 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Hosted Cisco Packet Tracer Lab Files (6 / 6 Ready)
            </h4>
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {[
                { name: COURSE_META.baselinePkt.fileName, url: COURSE_META.baselinePkt.url },
                ...TICKET_LEVELS.map((l) => ({ name: l.pktFileName, url: l.pktPath })),
              ].map((pkt) => (
                <a
                  key={pkt.name}
                  href={pkt.url}
                  download={pkt.name}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700 transition hover:border-sky-400 hover:text-sky-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:text-sky-300"
                >
                  <span className="truncate">{pkt.name}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <LightboxModal
        imageUrl={lightboxUrl}
        title={activeScreen.title}
        caption={activeScreen.confirmationMessage}
        onClose={() => setLightboxUrl(null)}
      />
    </div>
  );
}
