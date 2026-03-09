#!/usr/bin/env zx

import { Eta } from 'eta';

$.quiet = true;

const __dirname = import.meta.dirname;

// Parse arguments
const fingerprint = argv._[0];
const output = argv.o ?? path.join(__dirname, 'dist', 'paperkey-backup.html');

if (!fingerprint) {
  console.error('Usage: ./paperkey-html.mjs <FINGERPRINT> [-o output.html]');
  process.exit(1);
}

// Check dependencies
for (const cmd of ['gpg', 'paperkey', 'qrtool', 'base64']) {
  try {
    await which(cmd);
  } catch {
    console.error(`Error: ${cmd} is not installed`);
    process.exit(1);
  }
}

// Verify key exists
try {
  await $`gpg --list-secret-keys ${fingerprint} 2>/dev/null`;
} catch {
  console.error(`Error: secret key not found for ${fingerprint}`);
  process.exit(1);
}

// Extract key info
const keyInfo = (await $`gpg --list-secret-keys --with-colons ${fingerprint} 2>/dev/null`).stdout;
const keyUid = keyInfo.split('\n').find(l => l.startsWith('uid'))?.split(':')[9] ?? '';
const keyFpr = keyInfo.split('\n').find(l => l.startsWith('fpr'))?.split(':')[9] ?? '';

const d = new Date();
const pad = (n) => String(n).padStart(2, '0');
const timestamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

// Generate paperkey text
const paperkeyLines = (
  await $`gpg --export-secret-keys ${fingerprint}`
    .pipe($`paperkey`)
    .pipe($`grep -v '^#'`)
).stdout.trim().split('\n').map(l => l.trimStart()).filter(l => l);

// Generate QR code (raw binary → QR → PNG → base64)
let qrBase64 = '';
try {
  qrBase64 = (
    await $`gpg --export-secret-keys ${fingerprint}`
      .pipe($`paperkey --output-type raw`)
      .pipe($`qrtool encode -l h -t png`)
      .pipe($`base64`)
  ).stdout.replace(/[\r\n]/g, '');
} catch {
  // fall through
}

if (!qrBase64) {
  console.error('Warning: QR code generation failed. Data may be too large for a single QR code.');
  console.error('Generating HTML with text only.');
}

// Render template
const eta = new Eta();
const template = await fs.readFile(path.join(__dirname, 'template.html'), 'utf-8');
const html = eta.renderString(template, { keyUid, keyFpr, timestamp, paperkeyLines, qrBase64 });

await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, html);
console.log(`Generated: ${output}`);
console.log(`Open in browser and print, or: open ${output}`);
