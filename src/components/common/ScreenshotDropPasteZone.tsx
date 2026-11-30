import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardPaste, Upload, Loader2, Image as ImageIcon } from 'lucide-react';

interface ScreenshotDropPasteZoneProps {
  inputId: string;
  disabled?: boolean;
  busy?: boolean;
  busyLabel?: string;
  title?: string;
  subtitle?: string;
  defaultFilePrefix?: string;
  onImageFile: (file: File) => void | Promise<void>;
  onError?: (message: string) => void;
}

/**
 * Reusable upload zone supporting:
 * 1. Direct Ctrl+V / Cmd+V screenshot paste anywhere on the active lab screen (images only; never interferes with text paste)
 * 2. One-click "Paste from Clipboard" button via Async Clipboard API
 * 3. Drag-and-drop PNG/JPG files
 * 4. Standard file picker fallback
 */
export function ScreenshotDropPasteZone({
  inputId,
  disabled = false,
  busy = false,
  busyLabel = 'Gemini Vision inspecting Packet Tracer capture...',
  title = 'Paste (Ctrl+V / ⌘V), Drag & Drop, or Upload Screenshot',
  subtitle = 'Windows: Win+Shift+S · Mac: Cmd+Ctrl+Shift+4 · then press Ctrl+V / ⌘V right here',
  defaultFilePrefix = 'pasted-screenshot',
  onImageFile,
  onError,
}: ScreenshotDropPasteZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [readingClipboard, setReadingClipboard] = useState(false);

  const emitImageFile = useCallback(
    (rawFile: File) => {
      if (disabled || busy) return;
      if (!rawFile.type.startsWith('image/')) {
        onError?.('Please paste or upload a PNG or JPG screenshot captured from Cisco Packet Tracer.');
        return;
      }

      // Give clipboard-pasted unnamed blobs a descriptive timestamped filename
      const ext = rawFile.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
      const namedFile =
        rawFile.name && rawFile.name !== 'image.png' && rawFile.name !== 'blob'
          ? rawFile
          : new File([rawFile], `${defaultFilePrefix}-${Date.now()}.${ext}`, {
              type: rawFile.type,
            });

      void onImageFile(namedFile);
    },
    [busy, defaultFilePrefix, disabled, onError, onImageFile]
  );

  // Global window paste listener: ONLY intercepts when clipboard actually contains an image
  useEffect(() => {
    if (disabled || busy) return;

    const handleWindowPaste = (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imageItem = items.find((item) => item.type.startsWith('image/'));
      if (!imageItem) return; // Plain text paste — let inputs/textareas behave normally!

      const file = imageItem.getAsFile();
      if (!file) return;

      e.preventDefault();
      emitImageFile(file);
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [busy, disabled, emitImageFile]);

  const handleClipboardButtonClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || busy || readingClipboard) return;

    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      onError?.(
        'Your browser blocks button-triggered clipboard read. Just press Ctrl+V (Windows) or Cmd+V (Mac) anywhere on this page to paste your screenshot!'
      );
      return;
    }

    setReadingClipboard(true);
    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
          const file = new File([blob], `${defaultFilePrefix}-${Date.now()}.${ext}`, {
            type: imageType,
          });
          emitImageFile(file);
          return;
        }
      }
      onError?.(
        'No screenshot image found on your clipboard. Capture Packet Tracer first (Win+Shift+S or Cmd+Ctrl+Shift+4), then click Paste or press Ctrl+V / ⌘V.'
      );
    } catch {
      onError?.(
        'Clipboard permission was denied or unavailable. Press Ctrl+V (Windows) or Cmd+V (Mac) directly on this page to paste your screenshot!'
      );
    } finally {
      setReadingClipboard(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled || busy) return;
    const file = e.dataTransfer.files?.[0];
    if (file) emitImageFile(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) emitImageFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled && !busy) setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragging(false);
      }}
      onDrop={handleDrop}
      className={`rounded-xl border-2 border-dashed p-4 text-center transition ${
        busy
          ? 'border-sky-400 bg-sky-50/50 dark:bg-sky-950/20'
          : dragging
            ? 'border-sky-500 bg-sky-50/80 ring-2 ring-sky-500/20 dark:border-sky-400 dark:bg-sky-950/40'
            : 'border-slate-300 bg-slate-50/40 hover:border-sky-500 dark:border-slate-700 dark:bg-slate-900/30 dark:hover:border-sky-500'
      }`}
    >
      {busy ? (
        <div className="flex flex-col items-center py-3">
          <Loader2 className="h-6 w-6 animate-spin text-sky-600 dark:text-sky-400" />
          <p className="mt-2 text-xs font-semibold text-sky-700 dark:text-sky-300">{busyLabel}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
            <ImageIcon className="h-5 w-5" />
          </div>
          <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">{title}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              id={`${inputId}-paste-btn`}
              disabled={disabled || readingClipboard}
              onClick={handleClipboardButtonClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-50"
            >
              {readingClipboard ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ClipboardPaste className="h-3.5 w-3.5" />
              )}
              Paste from Clipboard
            </button>

            <label
              htmlFor={inputId}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
            >
              <Upload className="h-3.5 w-3.5" />
              Choose File
              <input
                id={inputId}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                disabled={disabled || busy}
                onChange={handleFileInputChange}
              />
            </label>
          </div>

          <p className="mt-2 font-mono text-[10px] text-slate-400 dark:text-slate-500">
            Tip: Just press Ctrl+V / ⌘V anywhere on this screen to submit immediately — no saving needed!
          </p>
        </div>
      )}
    </div>
  );
}
