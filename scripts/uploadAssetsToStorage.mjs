/**
 * One-command Firebase Storage seeding script.
 * Uploads all 6 Cisco Packet Tracer .pkt lab files AND all 7 Level 0 reference
 * screenshots from public/assets/ to your Firebase Storage bucket, and writes
 * the initial courseConfig/referenceScreens document into Cloud Firestore.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json \
 *   FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app \
 *   npm run seed:storage
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const PKT_FILES = [
  'Week 10 - Ch18_BASELINE.pkt',
  'Week 10 - Ch18_Lab_Fault01.pkt',
  'Week 10 - Ch18_Lab_Fault02.pkt',
  'Week 10 - Ch18_Lab_Fault03.pkt',
  'Week 10 - Ch18_Lab_Fault04_v4.pkt',
  'Week 10 - Ch18_Lab_Fault05_v2.pkt',
];

const REFERENCE_SCREENS = [
  { index: 0, file: 'screen-0-topology.jpeg', label: 'Screen 0 — Network Topology Overview' },
  { index: 1, file: 'screen-1-switch0-vlan.jpeg', label: 'Screen 1 — Switch0 show vlan brief' },
  { index: 2, file: 'screen-2-branch-router.jpeg', label: 'Screen 2 — Branch Router show ip interface brief' },
  { index: 3, file: 'screen-3-radius-dhcp.jpeg', label: 'Screen 3 — RADIUS Server DHCP Pools' },
  { index: 4, file: 'screen-4-lap-power.jpeg', label: 'Screen 4 — LAP-PT Physical Power Adapter' },
  { index: 5, file: 'screen-5-wlc-wlans.jpeg', label: 'Screen 5 — WLC-2504 WLAN Dashboard' },
  { index: 6, file: 'screen-6-admin-pc.jpeg', label: 'Screen 6 — Admin PC Healthy Baseline' },
];

async function main() {
  const bucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET;
  if (!bucketName) {
    console.error('Missing FIREBASE_STORAGE_BUCKET env var.');
    console.error('Example: FIREBASE_STORAGE_BUCKET=my-bcc-app.firebasestorage.app npm run seed:storage');
    process.exit(1);
  }

  let admin;
  try {
    admin = await import('firebase-admin');
  } catch {
    console.error('firebase-admin is required for seeding. Install it via: npm --prefix functions install');
    process.exit(1);
  }

  if (!admin.apps.length) {
    admin.initializeApp({ storageBucket: bucketName });
  }

  const bucket = admin.storage().bucket();
  const db = admin.firestore();

  console.log(`Uploading 6 Packet Tracer .pkt files to gs://${bucketName}/pkt-files/ ...`);
  const pktUrls = {};
  for (const fileName of PKT_FILES) {
    const localPath = path.join(rootDir, 'public/assets/pkt', fileName);
    if (!fs.existsSync(localPath)) {
      console.warn(`  [SKIP] Missing ${localPath}`);
      continue;
    }
    const destination = `pkt-files/${fileName}`;
    await bucket.upload(localPath, {
      destination,
      metadata: { contentType: 'application/octet-stream' },
    });
    const file = bucket.file(destination);
    const [signedUrl] = await file.getSignedUrl({
      action: 'read',
      expires: '2035-01-01',
    });
    pktUrls[fileName] = signedUrl;
    console.log(`  [OK] ${destination}`);
  }

  console.log(`Uploading 7 reference screenshots to gs://${bucketName}/reference-screens/ ...`);
  const screensDoc = {};
  for (const screen of REFERENCE_SCREENS) {
    const localPath = path.join(rootDir, 'public/assets/reference', screen.file);
    if (!fs.existsSync(localPath)) {
      console.warn(`  [SKIP] Missing ${localPath}`);
      continue;
    }
    const destination = `reference-screens/${screen.file}`;
    await bucket.upload(localPath, {
      destination,
      metadata: { contentType: 'image/jpeg' },
    });
    const file = bucket.file(destination);
    const [signedUrl] = await file.getSignedUrl({
      action: 'read',
      expires: '2035-01-01',
    });
    screensDoc[String(screen.index)] = {
      screenIndex: screen.index,
      label: screen.label,
      storagePath: destination,
      imageUrl: signedUrl,
      verified: true,
      confirmationMessage:
        screen.index === 0
          ? 'Confirmed! Saved as the Network Topology Overview (Screen 0).'
          : `Confirmed! Saved as the student target image for Station 0.${screen.index}.`,
      updatedAt: new Date().toISOString(),
      source: 'Chapter 18 Archive Seed',
    };
    console.log(`  [OK] ${destination}`);
  }

  await db.collection('courseConfig').doc('assets').set(
    {
      pktUrls,
      referenceScreens: screensDoc,
      seededAt: new Date().toISOString(),
    },
    { merge: true }
  );

  console.log('Done! Firebase Storage & Firestore courseConfig/assets updated.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
