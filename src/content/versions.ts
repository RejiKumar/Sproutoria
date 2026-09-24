export type ContentVersionParts = [number, number, number];

export function parseContentVersion(version: string): [number, number, number] {
  const parts = String(version).split('.').slice(0, 3);
  const major = parseInt(parts[0], 10) || 0;
  const minor = parseInt(parts[1], 10) || 0;
  const patch = parseInt(parts[2], 10) || 0;
  return [major, minor, patch];
}

export function compareContentVersions(a: string, b: string): -1 | 0 | 1 {
  const [amaj, amin, apatch] = parseContentVersion(a);
  const [bmaj, bmin, bpatch] = parseContentVersion(b);
  if (amaj !== bmaj) {
    return amaj > bmaj ? 1 : -1;
  }
  if (amin !== bmin) {
    return amin > bmin ? 1 : -1;
  }
  if (apatch !== bpatch) {
    return apatch > bpatch ? 1 : -1;
  }
  return 0;
}

export type VersionBump = 'patch' | 'minor' | 'major';

export function bumpContentVersion(version: string, bump: VersionBump): string {
  const [major, minor, patch] = parseContentVersion(version);
  if (bump === 'major') {
    return `${major + 1}.0.0`;
  }
  if (bump === 'minor') {
    return `${major}.${minor + 1}.0`;
  }
  return `${major}.${minor}.${patch + 1}`;
}
