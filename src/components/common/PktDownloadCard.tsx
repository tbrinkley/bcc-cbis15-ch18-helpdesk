import { useState } from 'react';
import { Download, FileCode2, CheckCircle2 } from 'lucide-react';
import { resolvePktDownloadUrl } from '../../services/storageService';

interface PktDownloadCardProps {
  fileName: string;
  localPath: string;
  subtitle?: string;
  compact?: boolean;
}

export function PktDownloadCard({ fileName, localPath, subtitle, compact }: PktDownloadCardProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const url = await resolvePktDownloadUrl(fileName, localPath);
      const safeHref = /^https?:\/\//i.test(url) ? url : encodeURI(url);
      const a = document.createElement('a');
      a.href = safeHref;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloaded(true);
    } finally {
      setDownloading(false);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="group flex w-full items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2.5 text-left transition hover:border-sky-400 hover:bg-sky-50 dark:border-sky-800/70 dark:bg-sky-950/30 dark:hover:border-sky-600 dark:hover:bg-sky-950/50"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sky-600 text-white">
            <FileCode2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
              {fileName}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400">
              {subtitle || 'Cisco Packet Tracer Lab File (.pkt)'}
            </div>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white transition group-hover:bg-sky-700">
          {downloaded ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {downloading ? 'Loading...' : downloaded ? 'Saved' : 'Download'}
        </span>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-sky-200/80 bg-sky-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-sky-900/60 dark:bg-sky-950/25">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white shadow-xs">
          <FileCode2 className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-sky-700 uppercase dark:text-sky-400">
            Cisco Packet Tracer Lab File
          </p>
          <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{fileName}</p>
          {subtitle && <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{subtitle}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
      >
        {downloaded ? <CheckCircle2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        {downloading ? 'Preparing .pkt...' : downloaded ? 'Download Again' : 'Download .pkt File'}
      </button>
    </div>
  );
}
