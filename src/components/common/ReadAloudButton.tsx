import { Volume2, Square } from 'lucide-react';
import { useSpeech } from '../../context/SpeechContext';

interface ReadAloudButtonProps {
  id: string;
  text: string;
  label?: string;
  compact?: boolean;
  tone?: 'default' | 'light-on-dark' | 'on-paper';
  className?: string;
}

/**
 * Accessible Speaker button placed on every content area/box so low-vision students
 * can have any section read aloud clearly with a single tap or keyboard press.
 */
export function ReadAloudButton({
  id,
  text,
  label = 'Read aloud',
  compact = false,
  tone = 'default',
  className = '',
}: ReadAloudButtonProps) {
  const { supported, activeId, speak } = useSpeech();

  if (!supported) return null;

  const isPlaying = activeId === id;

  const toneClasses =
    tone === 'light-on-dark'
      ? isPlaying
        ? 'border-amber-400 bg-amber-500 text-slate-950'
        : 'border-slate-600 bg-slate-800/90 text-slate-100 hover:border-sky-400 hover:bg-slate-700'
      : tone === 'on-paper'
        ? isPlaying
          ? 'border-amber-500 bg-amber-500 text-white'
          : 'border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:bg-sky-50 hover:text-sky-800'
        : isPlaying
          ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:bg-sky-950/60 dark:hover:text-sky-300';

  return (
    <button
      type="button"
      data-read-aloud={id}
      onClick={(e) => {
        e.stopPropagation();
        speak(id, text);
      }}
      aria-label={isPlaying ? `Stop reading: ${label}` : `Read aloud: ${label}`}
      aria-pressed={isPlaying}
      title={isPlaying ? `Stop reading (${label})` : `Listen: ${label}`}
      className={`no-print inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border font-semibold transition focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
        compact ? 'h-8 min-w-[32px] px-2 text-[11px]' : 'h-8 px-2.5 text-xs'
      } ${toneClasses} ${className}`}
    >
      {isPlaying ? (
        <>
          <Square className="h-3.5 w-3.5 fill-current" />
          {!compact && <span>Stop</span>}
        </>
      ) : (
        <>
          <Volume2 className="h-3.5 w-3.5" />
          {!compact && <span className="hidden sm:inline">Listen</span>}
        </>
      )}
    </button>
  );
}
