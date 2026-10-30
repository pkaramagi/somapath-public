import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Check the native packages required by Modal's Debian and Docker's Alpine images.
// npm can silently omit other platforms when a lockfile is updated on Windows.
const lockPath = process.argv[2] ?? new URL('../package-lock.json', import.meta.url);
const { packages } = JSON.parse(readFileSync(lockPath, 'utf8'));
assert(packages && typeof packages === 'object', 'The npm lockfile must contain package entries.');
for (const name of ['rolldown', '@tailwindcss/oxide', 'lightningcss', 'sharp']) {
  assert(packages[`node_modules/${name}`], `Missing native-package owner: ${name}`);
}
const linuxBinding = /^(?:@rolldown\/binding-linux-x64-(?:gnu|musl)|@tailwindcss\/oxide-linux-x64-(?:gnu|musl)|lightningcss-linux-x64-(?:gnu|musl)|@img\/sharp(?:-libvips)?-linux(?:musl)?-x64)$/;

function resolveEntry(owner, name) {
  let parent = owner;
  while (true) {
    const entry = packages[parent ? `${parent}/node_modules/${name}` : `node_modules/${name}`];
    if (entry) return entry;
    if (!parent) return undefined;
    const boundary = parent.lastIndexOf('node_modules/');
    parent = boundary <= 0 ? '' : parent.slice(0, boundary - 1);
  }
}

const failures = [];
let checked = 0;
for (const [owner, entry] of Object.entries(packages)) {
  for (const [name, version] of Object.entries(entry.optionalDependencies ?? {})) {
    if (!linuxBinding.test(name)) continue;
    checked++;
    const binary = resolveEntry(owner, name);
    if (!binary || binary.version !== version || !binary.integrity) failures.push(`${owner}: missing or mismatched ${name}@${version}`);
  }
}
assert(checked > 0, 'No Linux native dependencies were checked.');
if (failures.length) {
  console.error(`Linux dependency lock check failed:\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Linux dependency lock check passed (${checked} package references).`);
}
