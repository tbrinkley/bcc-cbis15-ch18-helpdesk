import { useState } from 'react';
import { X, Download, FileCode2, FolderArchive, CheckCircle2 } from 'lucide-react';
import { COURSE_META, TICKET_LEVELS } from '../../data/curriculum';
import { resolvePktDownloadUrl } from '../../services/storageService';
import { ReadAloudButton } from './ReadAloudButton';

interface PktDownloadsModalProps {
  open: boolean;
  onClose: () => void;
}

interface PktItem {
  id: string;
  badge: string;
  title: string;
  fileName: string;
  localPath: string;
  sizeLabel: string;
}

export function PktDownloadsModal({ open, onClose }: PktDownloadsModalProps) {
  const [downloadedMap, setDownloadedMap] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!open) return null;

  const pktItems: PktItem[] = [
    {
      id: 'level0',
      badge: 'Level 0',
      title: 'Topology Boot Camp — Healthy Baseline',
      fileName: COURSE_META.baselinePkt.fileName,
      localPath: COURSE_META.baselinePkt.url,
      sizeLabel: COURSE_META.baselinePkt.sizeLabel,
    },
    ...TICKET_LEVELS.map((t) => ({
      id: `level${t.levelId}`,
      badge: `Level ${t.levelId}`,
      title: `${t.title} (${t.lammleStepsLabel})`,
      fileName: t.pktFileName,
      localPath: t.pktPath,
      sizeLabel: '72 KB',
    })),
  ];

  const triggerDownload = async (id: string, fileName: string, localPath: string, isZip = false) => {
    setBusyId(id);
    try {
      const url = isZip ? localPath : await resolvePktDownloadUrl(fileName, localPath);
      const safeHref = /^https?:\/\//i.test(url) ? url : encodeURI(url);
      const a = document.createElement('a');
      a.href = safeHref;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloadedMap((prev) => ({ ...prev, [id]: true }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Download Cisco Packet Tracer Lab Files"
    >
      <div
        className="noc-panel max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-sky-400">
              Optional Cisco Packet Tracer Downloads
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
              Chapter 18 Packet Tracer Lab Files (.pkt)
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Download all 6 lab files in one ZIP bundle or grab individual files to open in Cisco Packet Tracer
              on desktop or laptop. (Not required if you use the built-in Mobile Pocket Lab.)
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ReadAloudButton
              id="pkt-downloads-modal"
              compact
              label="Optional Packet Tracer Downloads instructions"
              text="Optional Cisco Packet Tracer Downloads. Download all 6 Chapter 18 Packet Tracer lab files in one zip bundle, or download individual files for Level 0 Baseline and Levels 1 through 5 Faults. Not required if you are using the built-in Mobile Pocket Lab."
            />
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close Packet Tracer downloads"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Download All 6 (.zip) Bundle */}
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-sky-300/80 bg-sky-50/80 p-4 sm:flex-row sm:items-center dark:border-sky-800/70 dark:bg-sky-950/35">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
              <FolderArchive className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                All 6 Chapter 18 Lab Files (.zip)
              </p>
              <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                {COURSE_META.allPktZip.fileName} · {COURSE_META.allPktZip.sizeLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            id="download-all-pkt-zip-btn"
            disabled={busyId === 'all-zip'}
            onClick={() =>
              triggerDownload(
                'all-zip',
                COURSE_META.allPktZip.fileName,
                COURSE_META.allPktZip.url,
                true
              )
            }
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
          >
            {downloadedMap['all-zip'] ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloadedMap['all-zip'] ? 'ZIP Saved' : 'Download All 6 (.zip)'}
          </button>
        </div>

        {/* Individual .pkt Files */}
        <div className="mt-4 space-y-2">
          {pktItems.map((item) => {
            const saved = Boolean(downloadedMap[item.id]);
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-sky-700 dark:bg-slate-800 dark:text-sky-400">
                    <FileCode2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                        {item.badge}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {item.fileName} · {item.sizeLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => triggerDownload(item.id, item.fileName, item.localPath)}
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-950 dark:text-sky-300 dark:hover:bg-sky-950/60"
                >
                  {saved ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Download className="h-3.5 w-3.5" />}
                  {isBusy ? 'Loading...' : saved ? 'Saved' : 'Download .pkt'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
