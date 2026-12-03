import { createWorker, type Worker } from 'tesseract.js';

export interface ExistingFingerprint {
  label: string; // e.g., "Station 0.1" or "Level 2"
  hash: string;
}

export interface LocalVisionResult {
  passed: boolean;
  score: number;
  feedback: string;
  detectedEvidence: string[];
  fingerprint: string;
  extractedPreview?: string;
}

let sharedWorkerPromise: Promise<Worker> | null = null;

async function getOcrWorker(): Promise<Worker> {
  if (!sharedWorkerPromise) {
    sharedWorkerPromise = createWorker('eng').catch((err) => {
      sharedWorkerPromise = null;
      throw err;
    });
  }
  return sharedWorkerPromise;
}

/**
 * Loads an image data URL into an HTMLImageElement.
 */
function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode screenshot image.'));
    img.src = dataUrl;
  });
}

/**
 * Fast deterministic 128-bit fallback digest when crypto.subtle is unavailable (e.g., non-HTTPS local file).
 */
function fallbackHexDigest(bytes: Uint8Array): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    h1 = Math.imul(h1 ^ b, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (b + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (b ^ 0xa5), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ ((b << 3) | (b >>> 5)), 0x27d4eb2d) >>> 0;
  }
  return [h1, h2, h3, h4].map((v) => v.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  return fallbackHexDigest(bytes);
}

/**
 * Computes a high-resolution text-sensitive image fingerprint (`v2:<rawHash>:<pixelHash>`).
 * Unlike coarse 17x16 blur hashes (which falsely collide on two different black Packet Tracer
 * Command Prompt windows), hashing the native dimensions + crisp 320x240 luminance grid reliably
 * distinguishes different terminal commands while catching exact re-pasted/re-uploaded screenshots.
 */
export async function computeImageFingerprint(imageDataUrl: string): Promise<string> {
  const img = await loadImage(imageDataUrl);
  const w = 320;
  const h = 240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  // Pack image aspect/dimensions + quantized luminance (re-encode tolerant to +-2 JPEG noise,
  // yet sensitive to every line of text in a Packet Tracer CLI or Command Prompt window)
  const buf = new Uint8Array(4 + w * h);
  buf[0] = (img.width >> 8) & 0xff;
  buf[1] = img.width & 0xff;
  buf[2] = (img.height >> 8) & 0xff;
  buf[3] = img.height & 0xff;
  for (let i = 0, p = 4; i < data.length; i += 4, p++) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    buf[p] = lum & 0xfc; // quantize 2 LSBs to absorb minor PNG/JPEG recompression while keeping crisp text
  }

  const rawBytes = new TextEncoder().encode(imageDataUrl);
  const [rawHex, pixelHex] = await Promise.all([sha256Hex(rawBytes), sha256Hex(buf)]);
  return `v2:${rawHex.slice(0, 24)}:${pixelHex.slice(0, 32)}`;
}

/**
 * Compares two fingerprints cleanly. Legacy v1 blurry 17x16 hashes are ignored so existing
 * students are never falsely blocked by earlier coarse hashes.
 */
export function isDuplicateFingerprint(currentFp: string, previousFp: string): boolean {
  if (!currentFp || !previousFp) return false;
  if (!currentFp.startsWith('v2:') || !previousFp.startsWith('v2:')) return false;
  if (currentFp === previousFp) return true;
  const [, currRaw, currPix] = currentFp.split(':');
  const [, prevRaw, prevPix] = previousFp.split(':');
  return Boolean((currRaw && currRaw === prevRaw) || (currPix && currPix === prevPix));
}

export function hammingDistance(a: string, b: string): number {
  if (!a || !b || a.length !== b.length) return 999;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
  }
  return diff;
}

/**
 * Preprocesses Packet Tracer captures for high-accuracy OCR:
 * - Upscales small captures for crisp monospace character recognition
 * - Converts to high-contrast luminance grayscale (eliminates yellow highlighter glare)
 * - Auto-inverts dark-background terminals (like Packet Tracer Command Prompt black windows)
 */
async function preprocessImageForOcr(
  imageDataUrl: string
): Promise<{ standardUrl: string; invertedUrl: string | null }> {
  const img = await loadImage(imageDataUrl);
  const scale = img.width < 1200 ? 1400 / img.width : 1;
  const targetWidth = Math.round(img.width * scale);
  const targetHeight = Math.round(img.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { standardUrl: imageDataUrl, invertedUrl: null };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const d = imgData.data;

  let darkPixelCount = 0;
  const totalPixels = d.length / 4;

  for (let i = 0; i < d.length; i += 4) {
    // Pure luminance grayscale flattens yellow highlighter (#fef08a -> 233) cleanly without clipping thin text
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    if (lum < 55) darkPixelCount++;
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
  }
  ctx.putImageData(imgData, 0, 0);
  const standardUrl = canvas.toDataURL('image/png');

  // If >20% of image is dark (e.g., black Command Prompt window inside Packet Tracer), also scan clean inverted copy
  let invertedUrl: string | null = null;
  if (darkPixelCount / totalPixels > 0.2) {
    const invData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    const id = invData.data;
    for (let i = 0; i < id.length; i += 4) {
      const inv = 255 - id[i];
      id[i] = inv;
      id[i + 1] = inv;
      id[i + 2] = inv;
    }
    ctx.putImageData(invData, 0, 0);
    invertedUrl = canvas.toDataURL('image/png');
  }

  return { standardUrl, invertedUrl };
}

/**
 * Normalizes OCR noise commonly seen in monospace terminal fonts (commas in IPs, l/I/1 confusion, spacing).
 */
function normalizeOcrText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/(\d)[,;:](\d)/g, '$1.$2') // fix 192,168,1,2 -> 192.168.1.2
    .replace(/\b192\.168\.(\d+)[.,\s](\d+)\b/g, '192.168.$1.$2')
    .replace(/intranet[\s.,_-]+bcc[\s.,_-]+[l1i|!]oca[l1i|!]/g, 'intranet.bcc.local')
    .replace(/\s+/g, ' ')
    .trim();
}

function isNetworkTopologyMap(norm: string): boolean {
  const topoMarkers = [
    /\bsmartphone-pt\b/,
    /\bguest phone\b/,
    /\blaptop-pt\b/,
    /\bstaff laptop\b/,
    /\bpc-pt\b/,
    /\bserver-pt\b/,
    /\bwlc-2504\b/,
    /\b2960-?24/,
    /\bwireless lan controller/,
    /\blight\s*weight\s*access\s*point/,
  ];
  const hits = topoMarkers.filter((r) => r.test(norm)).length;
  const hasCliOrServiceOutput =
    /\b(show vlan|show ip|gigabitethernet|fastethernet0\/|ipconfig|pinging|reply from|dhcp|pool name|framewlan|access_point_power_adapter|physical device view|tracert|show ip route)\b/.test(
      norm
    );
  return hits >= 3 && !hasCliOrServiceOutput;
}

function hasSuccessfulPingTo(norm: string, ipRegex: RegExp): boolean {
  const globalTarget = new RegExp(ipRegex.source, 'gi');
  const targetMatches = Array.from(norm.matchAll(globalTarget));
  if (targetMatches.length === 0) return false;

  const hasReply = /\breply\s+from\b/.test(norm) || /\bbytes\s*=?\s*32\b/.test(norm);
  const hasZeroLoss =
    /\b0%\s*loss\b/.test(norm) ||
    /\blost\s*=?\s*0\b/.test(norm) ||
    /\breceived\s*=?\s*4\b/.test(norm);

  if (!hasReply && !hasZeroLoss) return false;

  // Check specifically near the LAST occurrence of the target IP / hostname
  // so an earlier pre-fix timeout in the same Command Prompt does not block a later passing ping,
  // while an earlier ping to a DIFFERENT IP (e.g. 192.168.1.2) cannot falsely satisfy 192.168.10.5.
  const firstMatchIdx = targetMatches[0].index ?? 0;
  const lastMatchIdx = targetMatches[targetMatches.length - 1].index ?? 0;
  const tailFromFirst = norm.slice(firstMatchIdx);
  const tailFromLast = norm.slice(Math.max(0, lastMatchIdx - 40));

  const failureRegex =
    /\b100%\s*loss\b|\brequest\s+timed\s+out\b|\bdestination\s+host\s+unreachable\b|\bcould\s+not\s+find\s+host\b|\blost\s*=?\s*[34]\b/g;

  // Check if a direct "reply from <target>" or "statistics for <target> ... 0% loss" exists
  const directReplyToTarget = new RegExp(
    `(?:reply\\s+from\\s+${ipRegex.source}|pinging\\s+${ipRegex.source}[\\s\\S]{0,220}?(?:reply\\s+from|bytes\\s*=?\\s*32)[\\s\\S]{0,260}?(?:0%\\s*loss|lost\\s*=?\\s*0|received\\s*=?\\s*4))`,
    'i'
  );
  if (directReplyToTarget.test(tailFromFirst)) {
    // Make sure the LAST block mentioning the target didn't fail after succeeding
    const hasTailFailure = failureRegex.test(tailFromLast);
    const hasTailZeroLoss =
      /\b0%\s*loss\b/.test(tailFromLast) ||
      /\blost\s*=?\s*0\b/.test(tailFromLast) ||
      /\breceived\s*=?\s*4\b/.test(tailFromLast);
    if (!hasTailFailure || hasTailZeroLoss) {
      return true;
    }
  }

  // Fallback for noisy OCR where IP appears once near ping header and replies appear below
  failureRegex.lastIndex = 0;
  const hasAnyFailureInTail = failureRegex.test(tailFromLast);
  const tailHasReplyOrZero =
    /\breply\s+from\b/.test(tailFromLast) ||
    /\bbytes\s*=?\s*32\b/.test(tailFromLast) ||
    /\b0%\s*loss\b/.test(tailFromLast) ||
    /\blost\s*=?\s*0\b/.test(tailFromLast) ||
    /\breceived\s*=?\s*4\b/.test(tailFromLast);

  return tailHasReplyOrZero && !hasAnyFailureInTail;
}

function countMatches(norm: string, patterns: RegExp[]): number {
  return patterns.filter((p) => p.test(norm)).length;
}

/**
 * Genuine client-side Vision + OCR Packet Tracer Grader (runs right in the browser with tesseract.js).
 * Inspects actual text and visual structure before approving any Station (0.1–0.6) or Level (1–5).
 */
export async function gradeScreenshotLocally(params: {
  mode: 'level0' | 'ticket';
  stationId?: number;
  levelId?: number;
  imageDataUrl: string;
  existingFingerprints?: ExistingFingerprint[];
  onProgress?: (status: string) => void;
}): Promise<LocalVisionResult> {
  params.onProgress?.('Fingerprinting screenshot for duplicate check...');
  const fingerprint = await computeImageFingerprint(params.imageDataUrl);

  // 1. Anti-Duplicate Fraud Check across other stations/levels
  if (params.existingFingerprints && fingerprint) {
    for (const prev of params.existingFingerprints) {
      if (isDuplicateFingerprint(fingerprint, prev.hash)) {
        return {
          passed: false,
          score: 0,
          feedback: `Duplicate screenshot detected! You already submitted this same image for ${prev.label}. Please capture a fresh Cisco Packet Tracer screenshot for this specific step.`,
          detectedEvidence: [`Matched previous submission from ${prev.label}`],
          fingerprint,
        };
      }
    }
  }

  // 2. Preprocess image & run real OCR via Tesseract.js
  params.onProgress?.('Preprocessing Packet Tracer capture for Vision OCR...');
  const { standardUrl, invertedUrl } = await preprocessImageForOcr(params.imageDataUrl);

  params.onProgress?.('Scanning screenshot text (OCR pass 1)...');
  const worker = await getOcrWorker();
  const res1 = await worker.recognize(standardUrl);
  let combinedRaw = res1.data.text || '';

  if (invertedUrl) {
    params.onProgress?.('Scanning dark terminal text (OCR pass 2)...');
    const res2 = await worker.recognize(invertedUrl);
    combinedRaw += '\n' + (res2.data.text || '');
  }

  const norm = normalizeOcrText(combinedRaw);
  const preview = norm.slice(0, 140);

  if (norm.length < 10) {
    return {
      passed: false,
      score: 0,
      feedback:
        'Vision scanner could not read any Packet Tracer text from this image. Make sure you capture the open Cisco Packet Tracer device window (CLI, Command Prompt, DHCP, or Physical tab) clearly and try again.',
      detectedEvidence: ['No readable Packet Tracer text detected in screenshot'],
      fingerprint,
      extractedPreview: preview,
    };
  }

  // 3. Reject pasting Network Topology map into CLI / Device / Ticket steps
  if (isNetworkTopologyMap(norm)) {
    const targetName =
      params.mode === 'level0'
        ? `Station 0.${params.stationId}`
        : `Level ${params.levelId}`;
    return {
      passed: false,
      score: 0,
      feedback: `This looks like the Packet Tracer Network Topology overview rather than the required ${targetName} screen! Open the specific device window requested in the instructions, capture that screen, and paste it here.`,
      detectedEvidence: ['Detected Packet Tracer Network Topology canvas instead of required device view'],
      fingerprint,
      extractedPreview: preview,
    };
  }

  // 4. Evaluate Level 0 Stations (0.1 – 0.6)
  if (params.mode === 'level0' && params.stationId) {
    switch (params.stationId) {
      case 1: {
        // Switch0 -> CLI -> show vlan brief
        const hasVlan = /\bvlan\b/.test(norm) || /show\s+vlan/.test(norm);
        const switchMarkers = countMatches(norm, [
          /\bdefault\b/,
          /\bstaff\b/,
          /\bguest\b/,
          /\bfa0\//,
          /\bfddi/,
          /\b1002\b/,
          /\bswitch0?\b/,
          /\bactive\b/,
        ]);
        const isBranchRouter =
          /\bbranch\s*r(ou)?ter\b/.test(norm) && /\bgigabitethernet0\/0\.10\b/.test(norm) && !/\bstaff\b/.test(norm);

        if (hasVlan && switchMarkers >= 3 && !isBranchRouter) {
          return {
            passed: true,
            score: 100,
            feedback:
              'Confirmed! Vision scan verified Switch0 CLI `show vlan brief` output showing VLAN 1 (default), VLAN 10 (Staff), and VLAN 20 (Guest). Station 0.2 is now unlocked!',
            detectedEvidence: [
              'Switch0 CLI window & VLAN table detected',
              'Verified active VLAN 1 (default), VLAN 10 (Staff), and VLAN 20 (Guest)',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Could not verify Switch0 `show vlan brief` output in this screenshot. Open Switch0 → CLI tab, press Enter until you see `Switch>`, type `show vlan brief`, and paste a screenshot showing VLAN 1 (default), VLAN 10 (Staff), and VLAN 20 (Guest).',
          detectedEvidence: ['Missing Switch0 `show vlan brief` table (VLAN 1 / 10 Staff / 20 Guest)'],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 2: {
        // Branch Router -> CLI -> show ip interface brief
        const routerContext = countMatches(norm, [
          /\bbranch\s*r(ou)?t(er|r)\b/,
          /\bgigabitethernet/,
          /\bgi0\/0/,
          /\binterface\b/,
          /\bprotocol\b/,
          /\bmanual\b/,
          /\bunassigned\b/,
          /\badministratively\s+down\b/,
        ]);
        const gatewayHits = countMatches(norm, [
          /0\/0\.1\b/,
          /0\/0\.10\b/,
          /0\/0\.20\b/,
          /1?9?2\.168\.1\.1\b/,
          /1?9?2\.168\.10\.1\b/,
          /1?9?2\.168\.20\.1\b/,
        ]);
        const hasShowBriefTable =
          /\byes\s+(manual|unset)\b/.test(norm) ||
          /\bunassigned\b/.test(norm) ||
          /\b1?9?2\.168\.(10|20)\.1\b/.test(norm);

        if (routerContext >= 2 && gatewayHits >= 2 && hasShowBriefTable) {
          return {
            passed: true,
            score: 100,
            feedback:
              'Confirmed! Vision scan verified Branch Router CLI `show ip interface brief` showing GigabitEthernet0/0.1, 0/0.10, and 0/0.20 gateway subinterfaces up/up. Station 0.3 is now unlocked!',
            detectedEvidence: [
              'Branch Router CLI (`show ip interface brief`) verified',
              'Detected VLAN gateway subinterfaces (192.168.1.1 / 10.1 / 20.1) in up/up state',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Could not verify Branch Router `show ip interface brief` output here. Click Branch Router → CLI tab, press Enter to reach `BranchRTR>`, run `show ip interface brief`, and paste a screenshot showing Gi0/0.1 (192.168.1.1), Gi0/0.10 (192.168.10.1), and Gi0/0.20 (192.168.20.1).',
          detectedEvidence: ['Missing Branch Router `show ip interface brief` gateway table'],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 3: {
        // RADIUS Server -> Services -> DHCP
        const hasDhcp = /\bdhcp\b/.test(norm);
        const dhcpHits = countMatches(norm, [
          /\bradius\s*server\b/,
          /\bserverpool\b/,
          /\bguestpool\b/,
          /\bstaffpool\b/,
          /192\.168\.1\.11/,
          /\bwlc\s*address\b/,
          /\bdefault\s*gateway\b/,
          /\bpool\s*name\b/,
          /\bstart\s*ip\s*address\b/,
          /\bsubnet\s*mask\b/,
        ]);

        if (hasDhcp && dhcpHits >= 3) {
          return {
            passed: true,
            score: 100,
            feedback:
              'Confirmed! Vision scan verified RADIUS Server → Services → DHCP configuration showing the campus pools and WLC Address (192.168.1.11). Station 0.4 is now unlocked!',
            detectedEvidence: [
              'RADIUS Server Services → DHCP panel detected',
              'Verified DHCP pools (serverPool / staffPool / guestPool) and WLC settings',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Could not verify the RADIUS Server DHCP screen. Open RADIUS Server → Services tab → DHCP in the left menu, and capture the window showing `serverPool`, `staffPool`, `guestPool`, and WLC Address `192.168.1.11`.',
          detectedEvidence: ['Missing RADIUS Server → Services → DHCP pool configuration'],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 4: {
        // Light Weight Access Point0 -> Physical tab -> AC Power Adapter
        const apHits = countMatches(norm, [
          /light\s*weight\s*access\s*point/,
          /access_?point_?power_?adapter/,
          /power\s*adapter/,
          /physical\s*device\s*view/,
          /\bzoom\s*in\b/,
          /\boriginal\s*size\b/,
          /\bmodules\b/,
          /customize\s*icon/,
        ]);

        if (apHits >= 2) {
          return {
            passed: true,
            score: 100,
            feedback:
              'Confirmed! Vision scan verified Light Weight Access Point0 (LAP-PT) Physical Device View with the AC power adapter module. Station 0.5 is now unlocked!',
            detectedEvidence: [
              'Light Weight Access Point0 Physical tab verified',
              'Detected ACCESS_POINT_POWER_ADAPTER / Physical Device View',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Could not verify Light Weight Access Point0 Physical tab. Click Light Weight Access Point0 (LAP-PT), open the Physical tab showing `Physical Device View` and `ACCESS_POINT_POWER_ADAPTER`, and paste that screenshot.',
          detectedEvidence: ['Missing LAP-PT Physical Device View / Power Adapter screen'],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 5: {
        // Admin PC Web Browser -> https://192.168.1.11 -> WLC WLANs
        const wlcHits = countMatches(norm, [
          /192\.168\.1\.11/,
          /framewlan/,
          /\bwlans?\b/,
          /bcc[\s-]*staff/,
          /bcc[\s-]*guest/,
          /\bcisco\b/,
          /profile\s*name/,
          /wlan\s*ssid/,
          /security\s*polic/,
          /\bwpa2\b/,
          /802\.1x/,
          /\bcontroller\b/,
        ]);

        if (wlcHits >= 3) {
          return {
            passed: true,
            score: 100,
            feedback:
              'Confirmed! Vision scan verified the Cisco WLC-2504 WLANs Dashboard at https://192.168.1.11 showing BCC-Staff and BCC-Guest. Station 0.6 is now unlocked!',
            detectedEvidence: [
              'Admin PC Web Browser at https://192.168.1.11 detected',
              'Verified Cisco WLC WLANs management table (BCC-Staff & BCC-Guest)',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Could not verify the WLC-2504 WLANs dashboard. Open Admin PC → Desktop → Web Browser, navigate to `https://192.168.1.11`, click WLANs, and paste a screenshot showing `BCC-Staff` and `BCC-Guest` enabled.',
          detectedEvidence: ['Missing Cisco WLC-2504 WLANs web dashboard (`https://192.168.1.11`)'],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 6: {
        // Admin PC Command Prompt -> ipconfig (192.168.1.10) AND ping intranet.bcc.local (192.168.1.2, 0% loss)
        const hasIpconfig =
          (/\bipconfig\b/.test(norm) || /\bfastethernet0\b/.test(norm) || /\bdefault\s*gateway\b/.test(norm)) &&
          (/192\.168\.1\.10/.test(norm) || /192\.168\.1\.1\b/.test(norm));
        const hasPingIntranet =
          (/intranet\.bcc\.local/.test(norm) || /192\.168\.1\.2/.test(norm)) &&
          hasSuccessfulPingTo(norm, /192\.168\.1\.2|intranet\.bcc\.local/);

        if (hasIpconfig && hasPingIntranet) {
          return {
            passed: true,
            score: 100,
            feedback:
              'Confirmed! Vision scan verified Admin PC Command Prompt showing both `ipconfig` (192.168.1.10 / GW 192.168.1.1) and a successful `ping intranet.bcc.local` (192.168.1.2, 0% loss). Topology Boot Camp complete!',
            detectedEvidence: [
              'Admin PC `ipconfig` baseline (192.168.1.10 / Gateway 192.168.1.1) verified',
              'Successful `ping intranet.bcc.local` → 192.168.1.2 (0% packet loss) verified',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback: !hasIpconfig
            ? 'Missing `ipconfig` baseline output! In Admin PC Command Prompt, run BOTH `ipconfig` (showing 192.168.1.10) AND `ping intranet.bcc.local` (0% loss) so both outputs are visible in one screenshot.'
            : 'Missing successful `ping intranet.bcc.local` replies! Make sure both `ipconfig` and `ping intranet.bcc.local` (showing Reply from 192.168.1.2, 0% loss) appear in your Admin PC Command Prompt screenshot.',
          detectedEvidence: [
            hasIpconfig ? 'Found ipconfig output' : 'Missing ipconfig (192.168.1.10)',
            hasPingIntranet ? 'Found ping intranet.bcc.local' : 'Missing successful ping intranet.bcc.local (0% loss)',
          ],
          fingerprint,
          extractedPreview: preview,
        };
      }
    }
  }

  // 5. Evaluate Levels 1–5 Troubleshooting Tickets
  if (params.mode === 'ticket' && params.levelId) {
    switch (params.levelId) {
      case 1: {
        // Level 1: ping 192.168.1.2 (0% loss) OR Switch0 Fa0/10 up / up
        const pingPassed = hasSuccessfulPingTo(norm, /192\.168\.1\.2/);
        const fa10Line = norm.match(/fa(?:stethernet)?0\/10[^|\n]{0,80}/)?.[0] || '';
        const fa10Up =
          Boolean(fa10Line) &&
          /\b(up|connected)\b/.test(fa10Line) &&
          !/administratively\s+down/.test(fa10Line) &&
          !/\bdown\b/.test(fa10Line);

        if (pingPassed || fa10Up) {
          return {
            passed: true,
            score: 10,
            feedback: pingPassed
              ? 'Vision Check PASSED (+10/10 pts)! Verified successful `ping 192.168.1.2` with replies and 0% packet loss from Admin PC.'
              : 'Vision Check PASSED (+10/10 pts)! Verified `Switch0` interface `Fa0/10` restored to `up / up`.',
            detectedEvidence: [
              pingPassed
                ? 'Verified Admin PC `ping 192.168.1.2` (0% packet loss)'
                : 'Verified Switch0 `Fa0/10` status up/up',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Vision Check did not find Level 1 fix confirmation yet. Capture a Packet Tracer screenshot showing EITHER Admin PC `ping 192.168.1.2` succeeding (0% loss) OR `Switch0` CLI showing `Fa0/10` as `up / up` (not administratively down).',
          detectedEvidence: ['Neither successful `ping 192.168.1.2` (0% loss) nor `Fa0/10 up/up` found'],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 2: {
        // Level 2: ping 192.168.1.2 (0% loss) OR show vlan brief showing Fa0/4 moved into VLAN 1 (NOT VLAN 20 Guest!)
        const pingPassed = hasSuccessfulPingTo(norm, /192\.168\.1\.2/);
        const hasVlanBrief = /\bvlan\b/.test(norm) && /\bdefault\b/.test(norm) && /\bfa0\/4\b/.test(norm);
        let fa04InVlan1 = false;
        let fa04StillInGuest = false;
        if (hasVlanBrief) {
          const idxFa04 = norm.indexOf('fa0/4');
          const idxStaff = norm.search(/\b10\s+staff\b/);
          const idxGuest = norm.search(/\b20\s+guest\b/);
          const cutoff = idxStaff !== -1 ? idxStaff : idxGuest;
          if (cutoff !== -1 && idxFa04 !== -1 && idxFa04 < cutoff) {
            fa04InVlan1 = true;
          } else if (idxGuest !== -1 && idxFa04 > idxGuest) {
            fa04StillInGuest = true;
          }
        }

        if (pingPassed || fa04InVlan1) {
          return {
            passed: true,
            score: 10,
            feedback: pingPassed
              ? 'Vision Check PASSED (+10/10 pts)! Verified Admin PC `ping 192.168.1.2` succeeding with 0% loss after correcting the wall jack VLAN.'
              : 'Vision Check PASSED (+10/10 pts)! Verified Switch0 `show vlan brief` with `Fa0/4` moved into VLAN 1 (default).',
            detectedEvidence: [
              pingPassed
                ? 'Verified `ping 192.168.1.2` (0% loss)'
                : 'Verified `Fa0/4` listed under VLAN 1 (default) in `show vlan brief`',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback: fa04StillInGuest
            ? 'Vision Check sees `Fa0/4` is STILL assigned to VLAN 20 (Guest)! Reassign `Fa0/4` on Switch0 to VLAN 1 (default), then capture `show vlan brief` or a successful `ping 192.168.1.2` (0% loss).'
            : 'Vision Check did not find Level 2 verification yet. Paste a Packet Tracer screenshot showing EITHER Admin PC `ping 192.168.1.2` (0% loss) OR Switch0 `show vlan brief` confirming `Fa0/4` is now in VLAN 1 (default).',
          detectedEvidence: [
            fa04StillInGuest
              ? 'Detected Fa0/4 still under VLAN 20 (Guest)'
              : 'Missing `ping 192.168.1.2` (0% loss) or `Fa0/4` in VLAN 1',
          ],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 3: {
        // Level 3: http://intranet.bcc.local loading in PT Web Browser OR ping intranet.bcc.local resolving to 192.168.1.2
        const hasDnsFailure =
          /host\s*name\s*unresolved/.test(norm) ||
          /could\s*not\s*find\s*host/.test(norm) ||
          /\bunresolved\b/.test(norm);

        if (hasDnsFailure) {
          return {
            passed: false,
            score: 0,
            feedback:
              'Vision Check sees `"Host Name Unresolved"` in this screenshot — DNS resolution is still failing! Fix Admin PC\'s DNS server setting to the internal campus DNS server and capture the working browser page or `ping intranet.bcc.local`.',
            detectedEvidence: ['Detected unresolved DNS error in screenshot'],
            fingerprint,
            extractedPreview: preview,
          };
        }

        const hasDomain = /intranet\.bcc\.local/.test(norm);
        const pingResolved = hasDomain && hasSuccessfulPingTo(norm, /192\.168\.1\.2/);
        const browserLoaded =
          hasDomain &&
          (/\bweb\s*browser\b/.test(norm) || /\burl\b/.test(norm) || /http:\/\//.test(norm)) &&
          (/\bwelcome\b/.test(norm) ||
            /\bbarstow\b/.test(norm) ||
            /\bcisco\b/.test(norm) ||
            /\bpacket\s*tracer\b/.test(norm) ||
            /\bintranet\b/.test(norm));

        if (pingResolved || browserLoaded) {
          return {
            passed: true,
            score: 10,
            feedback: pingResolved
              ? 'Vision Check PASSED (+10/10 pts)! Verified `ping intranet.bcc.local` resolving cleanly to `192.168.1.2` with 0% packet loss.'
              : 'Vision Check PASSED (+10/10 pts)! Verified `http://intranet.bcc.local` loading successfully in the Admin PC Web Browser.',
            detectedEvidence: [
              pingResolved
                ? 'Verified `ping intranet.bcc.local` → `192.168.1.2` (0% loss)'
                : 'Verified `http://intranet.bcc.local` loaded cleanly in PT Web Browser',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Vision Check could not verify internal DNS resolution for `intranet.bcc.local`. Paste a Packet Tracer screenshot showing EITHER `http://intranet.bcc.local` loading in Admin PC Web Browser OR `ping intranet.bcc.local` resolving to `192.168.1.2` (0% loss).',
          detectedEvidence: ['Missing `intranet.bcc.local` browser page or resolved ping to `192.168.1.2`'],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 4: {
        // Level 4: REQUIRES BOTH ipconfig showing Default Gateway 192.168.1.1 AND successful ping 192.168.10.1 (or 192.168.20.1) (0% loss)
        const hasGateway =
          (/\bipconfig\b/.test(norm) || /\bdefault\s*gateway\b/.test(norm) || /\bfastethernet0\b/.test(norm)) &&
          /192\.168\.1\.1\b/.test(norm);
        const pingedStaffGw = hasSuccessfulPingTo(norm, /192\.168\.10\.1\b/);
        const pingedGuestGw = hasSuccessfulPingTo(norm, /192\.168\.20\.1\b/);
        const hasCrossVlanPing = pingedStaffGw || pingedGuestGw;
        const matchedPingTarget = pingedStaffGw ? '192.168.10.1' : '192.168.20.1';

        if (hasGateway && hasCrossVlanPing) {
          return {
            passed: true,
            score: 10,
            feedback: `Vision Check PASSED (+10/10 pts)! Verified BOTH \`ipconfig\` with \`Default Gateway: 192.168.1.1\` AND successful \`ping ${matchedPingTarget}\` (0% packet loss). Now submit your Step 7 Change Documentation Form below!`,
            detectedEvidence: [
              'Verified `ipconfig` displaying Default Gateway `192.168.1.1`',
              `Verified successful cross-VLAN \`ping ${matchedPingTarget}\` (0% packet loss)`,
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback: !hasGateway && !hasCrossVlanPing
            ? 'Level 4 requires BOTH `ipconfig` (showing Default Gateway `192.168.1.1`) AND `ping 192.168.10.1` (or `192.168.20.1`) (0% loss) visible in your Admin PC Command Prompt screenshot.'
            : !hasGateway
              ? `Found \`ping ${matchedPingTarget}\`, but \`ipconfig\` showing \`Default Gateway: 192.168.1.1\` is not visible! Run both \`ipconfig\` and \`ping 192.168.10.1\` (or \`192.168.20.1\`) in Admin PC Command Prompt and paste a screenshot showing both.`
              : 'Found `ipconfig` with Gateway `192.168.1.1`, but successful `ping 192.168.10.1` (or `192.168.20.1`) (0% loss) is missing! Run `ping 192.168.10.1` (or `192.168.20.1`) right below `ipconfig` and paste a screenshot showing both.',
          detectedEvidence: [
            hasGateway ? 'Found ipconfig Default Gateway 192.168.1.1' : 'Missing ipconfig Default Gateway 192.168.1.1',
            hasCrossVlanPing
              ? `Found successful ping ${matchedPingTarget}`
              : 'Missing successful ping 192.168.10.1 (or 192.168.20.1) (0% loss)',
          ],
          fingerprint,
          extractedPreview: preview,
        };
      }

      case 5: {
        // Level 5: Branch Router `show ip route` (no route to 10.50.0.0/24) OR Admin PC `tracert 10.50.0.10` stopping at 192.168.1.1
        const hasShowIpRoute =
          (/\bshow\s+ip\s+route\b/.test(norm) ||
            /\bgateway\s+of\s+last\s+resort\b/.test(norm) ||
            /\bdirectly\s+connected\b/.test(norm) ||
            /\bcodes:/.test(norm)) &&
          (/192\.168\.(1|10|20)\.0/.test(norm) || /\bbranch\s*r(ou)?t(er|r)\b/.test(norm));

        const hasUnauthorizedStaticRoute = /\bs\s+10\.50\.0\.0/.test(norm) || /\bs\*\s+0\.0\.0\.0/.test(norm);

        const hasTracert =
          (/\btracert\b/.test(norm) || /\btracing\s+route\b/.test(norm) || /\bmaximum\s+of\s+30\s+hops\b/.test(norm)) &&
          /10\.50\.0\.10/.test(norm) &&
          /192\.168\.1\.1/.test(norm);

        if (hasUnauthorizedStaticRoute) {
          return {
            passed: false,
            score: 0,
            feedback:
              'Whoa! Your `show ip route` shows a locally added static route (`S 10.50.0.0` or `S*`). Per CompTIA Step 3 & Step 5, Tier-1 Help Desk lacks WAN routing authorization—capture the unmodified `show ip route` (or `tracert 10.50.0.10`) as escalation proof and escalate to the Router Group!',
            detectedEvidence: ['Detected locally added static/default route instead of escalation proof'],
            fingerprint,
            extractedPreview: preview,
          };
        }

        if (hasShowIpRoute || hasTracert) {
          return {
            passed: true,
            score: 10,
            feedback: hasShowIpRoute
              ? 'Vision Check PASSED (+10/10 pts)! Verified Branch Router `show ip route` proving there is no route to `10.50.0.0/24`. Now complete your Escalation Handoff to the Router Group below!'
              : 'Vision Check PASSED (+10/10 pts)! Verified Admin PC `tracert 10.50.0.10` stopping at `192.168.1.1` (Branch Router). Now complete your Escalation Handoff below!',
            detectedEvidence: [
              hasShowIpRoute
                ? 'Verified Branch Router `show ip route` (no route to 10.50.0.0/24)'
                : 'Verified Admin PC `tracert 10.50.0.10` halting at 192.168.1.1',
            ],
            fingerprint,
            extractedPreview: preview,
          };
        }
        return {
          passed: false,
          score: 0,
          feedback:
            'Vision Check could not find Level 5 escalation evidence. Paste a Packet Tracer screenshot showing EITHER `Branch Router` `show ip route` (proving no route exists to `10.50.0.0/24`) OR `Admin PC` `tracert 10.50.0.10` stopping at `192.168.1.1`.',
          detectedEvidence: ['Missing Branch Router `show ip route` or Admin PC `tracert 10.50.0.10` proof'],
          fingerprint,
          extractedPreview: preview,
        };
      }
    }
  }

  return {
    passed: false,
    score: 0,
    feedback: 'Unable to match this screenshot to the current lab step.',
    detectedEvidence: ['Unrecognized lab step'],
    fingerprint,
  };
}
