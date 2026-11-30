import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface SpeechContextValue {
  supported: boolean;
  activeId: string | null;
  rate: number;
  setRate: (rate: number) => void;
  largeText: boolean;
  toggleLargeText: () => void;
  speak: (id: string, rawText: string) => void;
  stop: () => void;
}

const SpeechContext = createContext<SpeechContextValue | null>(null);
const RATE_KEY = 'bcc_cbis15_speech_rate_v1';
const LARGE_TEXT_KEY = 'bcc_cbis15_large_text_v1';

/**
 * Cleans markdown, CLI tokens, and technical shorthand so screen-reader / TTS
 * output sounds clear and natural for low-vision students.
 */
export function normalizeTextForSpeech(raw: string): string {
  return raw
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\bFa0\/(\d+)\b/gi, 'Fast Ethernet 0 slash $1')
    .replace(/\bGi0\/0\.(\d+)\b/gi, 'Gigabit Ethernet 0 slash 0 dot $1')
    .replace(/\bGi0\/(\d+)\b/gi, 'Gigabit Ethernet 0 slash $1')
    .replace(/\bWLC-2504\b/gi, 'W L C 2504')
    .replace(/\bLAP-PT\b/gi, 'Lightweight Access Point')
    .replace(/\bDHCP\b/g, 'D H C P')
    .replace(/\bDNS\b/g, 'D N S')
    .replace(/\bVLAN\b/gi, 'V LAN')
    .replace(/\bCLI\b/g, 'C L I')
    .replace(/\bCBIS 15\b/gi, 'C B I S 15')
    .replace(/\bBCC\b/g, 'Barstow Community College')
    .replace(/\bCtrl\+V\s*\/\s*⌘V\b/gi, 'Control V or Command V')
    .replace(/→|->/g, ' to ')
    .replace(/·/g, ', ')
    .replace(/—/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function SpeechProvider({ children }: { children: React.ReactNode }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rate, setRateState] = useState<number>(() => {
    const saved = Number(localStorage.getItem(RATE_KEY));
    return saved >= 0.7 && saved <= 1.5 ? saved : 1.0;
  });
  const [largeText, setLargeText] = useState<boolean>(() => {
    return localStorage.getItem(LARGE_TEXT_KEY) === 'true';
  });

  const preferredVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  // Pick a crisp English voice once browser voices load
  useEffect(() => {
    if (!supported) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      preferredVoiceRef.current =
        voices.find((v) => /en[-_]US/i.test(v.lang) && /(google|samantha|aria|natural|zira|alex)/i.test(v.name)) ||
        voices.find((v) => /en[-_]US/i.test(v.lang)) ||
        voices.find((v) => /^en/i.test(v.lang)) ||
        voices[0];
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  // Apply root font-size scaling when low-vision Large Text mode is enabled
  useEffect(() => {
    const html = document.documentElement;
    if (largeText) {
      html.classList.add('a11y-large-text');
    } else {
      html.classList.remove('a11y-large-text');
    }
    localStorage.setItem(LARGE_TEXT_KEY, String(largeText));
  }, [largeText]);

  const setRate = useCallback((nextRate: number) => {
    setRateState(nextRate);
    localStorage.setItem(RATE_KEY, String(nextRate));
  }, []);

  const toggleLargeText = useCallback(() => {
    setLargeText((v) => !v);
  }, []);

  const stop = useCallback(() => {
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setActiveId(null);
  }, [supported]);

  const speak = useCallback(
    (id: string, rawText: string) => {
      if (!supported) return;

      // Clicking the active speaker stops playback cleanly
      if (activeId === id) {
        window.speechSynthesis.cancel();
        setActiveId(null);
        return;
      }

      window.speechSynthesis.cancel();
      const cleaned = normalizeTextForSpeech(rawText);
      if (!cleaned) {
        setActiveId(null);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';
      if (preferredVoiceRef.current) {
        utterance.voice = preferredVoiceRef.current;
      }

      utterance.onend = () => {
        setActiveId((curr) => (curr === id ? null : curr));
      };
      utterance.onerror = () => {
        setActiveId((curr) => (curr === id ? null : curr));
      };

      setActiveId(id);
      window.speechSynthesis.speak(utterance);
    },
    [activeId, rate, supported]
  );

  return (
    <SpeechContext.Provider
      value={{
        supported,
        activeId,
        rate,
        setRate,
        largeText,
        toggleLargeText,
        speak,
        stop,
      }}
    >
      {children}
    </SpeechContext.Provider>
  );
}

export function useSpeech() {
  const ctx = useContext(SpeechContext);
  if (!ctx) throw new Error('useSpeech must be used inside SpeechProvider');
  return ctx;
}
