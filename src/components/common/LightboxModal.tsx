import { useEffect } from 'react';
import { X, ZoomIn, ExternalLink } from 'lucide-react';

interface LightboxModalProps {
  imageUrl: string | null;
  title?: string;
  caption?: string;
  onClose: () => void;
}

export function LightboxModal({ imageUrl, title, caption, onClose }: LightboxModalProps) {
  useEffect(() => {
    if (!imageUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Screenshot preview'}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ZoomIn className="h-4 w-4 shrink-0 text-sky-400" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-100">
                {title || 'Packet Tracer Reference Screenshot'}
              </h3>
              {caption && <p className="truncate text-xs text-slate-400">{caption}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Full
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              aria-label="Close lightbox"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-950 p-4">
          <img
            src={imageUrl}
            alt={title || 'Packet Tracer screen'}
            className="max-h-[78vh] w-auto rounded-md border border-slate-800 object-contain shadow-lg"
          />
        </div>
      </div>
    </div>
  );
}
