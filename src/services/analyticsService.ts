import type { StudentLabRecord } from '../types';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    __CBIS15_GA_DEBUG__?: boolean;
  }
}

export const ANALYTICS_COURSE_NAME = 'CBIS 15';
export const ANALYTICS_LAB_NAME = 'Ch18 Help Desk Troubleshooting';

export type AnalyticsLabMode = 'desktop' | 'mobile';
export type AnalyticsLevelLabel =
  | 'Not Started'
  | 'Level 0'
  | 'Level 1'
  | 'Level 2'
  | 'Level 3'
  | 'Level 4'
  | 'Level 5';

const PROGRESS_GUARD_PREFIX = 'bcc_cbis15_ga_progress_v1_';
const COMPLETE_GUARD_PREFIX = 'bcc_cbis15_ga_complete_v1_';
const CERT_DOWNLOADED_PREFIX = 'bcc_cbis15_ga_cert_dl_v1_';

function isAnalyticsEnabledHost(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.__CBIS15_GA_DEBUG__) return true;
  const { protocol, hostname } = window.location;
  return protocol !== 'file:' && hostname !== 'localhost' && hostname !== '127.0.0.1';
}

function sendGaEvent(eventName: string, params: Record<string, string | number>): void {
  if (!isAnalyticsEnabledHost()) return;
  if (typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', eventName, params);
  } catch {
    // Analytics must never interrupt lab workflow
  }
}

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string): void {
  try {
    localStorage.setItem(key, '1');
  } catch {
    // ignore storage errors
  }
}

export function hasDownloadedCertificate(userId: string): boolean {
  return readFlag(`${CERT_DOWNLOADED_PREFIX}${userId}`);
}

export function getHighestCompletedLevel(record: StudentLabRecord): AnalyticsLevelLabel {
  for (const lvl of [5, 4, 3, 2, 1] as const) {
    if (record.levels[lvl]?.completed) return `Level ${lvl}`;
  }
  if (record.level0?.completed) return 'Level 0';
  return 'Not Started';
}

/**
 * Fires `lab_progress` once per newly completed level/milestone.
 * Sends ONLY the 5 standardized Custom Dimensions (no numeric score/time metrics)
 * so Option A completion averages are never double-counted.
 * Never sends PII (student name, email, or student ID).
 */
export function trackLabProgress(params: {
  userId: string;
  levelLabel: Exclude<AnalyticsLevelLabel, 'Not Started'>;
  labMode: AnalyticsLabMode;
}): void {
  const guardKey = `${PROGRESS_GUARD_PREFIX}${params.userId}_${params.levelLabel.replace(/\s+/g, '_')}`;
  if (readFlag(guardKey)) return;
  writeFlag(guardKey);

  sendGaEvent('lab_progress', {
    course_name: ANALYTICS_COURSE_NAME,
    lab_name: ANALYTICS_LAB_NAME,
    lab_highest_level: params.levelLabel,
    lab_mode: params.labMode,
    lab_certificate_downloaded: hasDownloadedCertificate(params.userId) ? 'yes' : 'no',
  });
}

/**
 * Option A (Completion Only): Fires `lab_complete` strictly ONCE per student completion.
 * Sends all 5 standardized Custom Dimensions PLUS numeric `lab_score` (0-100 percentage)
 * and `time_spent` (integer total active seconds).
 * Never sends PII (student name, email, or student ID).
 */
export function trackLabComplete(params: {
  userId: string;
  scorePercent: number;
  totalElapsedSeconds: number;
  labMode: AnalyticsLabMode;
}): void {
  const guardKey = `${COMPLETE_GUARD_PREFIX}${params.userId}`;
  if (readFlag(guardKey)) return;
  writeFlag(guardKey);

  const normalizedScore = Math.max(0, Math.min(100, Math.round(params.scorePercent * 10) / 10));
  const elapsedSeconds = Math.max(0, Math.round(params.totalElapsedSeconds));

  sendGaEvent('lab_complete', {
    course_name: ANALYTICS_COURSE_NAME,
    lab_name: ANALYTICS_LAB_NAME,
    lab_highest_level: 'Level 5',
    lab_mode: params.labMode,
    lab_certificate_downloaded: hasDownloadedCertificate(params.userId) ? 'yes' : 'no',
    lab_score: normalizedScore,
    time_spent: elapsedSeconds,
  });
}

/**
 * Fires `certificate_download` when a student exports their completion certificate PNG.
 * Sends ONLY the 5 standardized Custom Dimensions (`lab_certificate_downloaded: "yes"`)
 * without `lab_score` or `time_spent` so repeat downloads never skew averages.
 * Never sends PII (student name, email, or student ID).
 */
export function trackCertificateDownload(params: {
  userId: string;
  labMode: AnalyticsLabMode;
}): void {
  writeFlag(`${CERT_DOWNLOADED_PREFIX}${params.userId}`);

  sendGaEvent('certificate_download', {
    course_name: ANALYTICS_COURSE_NAME,
    lab_name: ANALYTICS_LAB_NAME,
    lab_highest_level: 'Level 5',
    lab_mode: params.labMode,
    lab_certificate_downloaded: 'yes',
  });
}
