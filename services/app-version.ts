import { z } from 'zod';

import { apiGet } from '@/services/api/client';

const appVersionSchema = z.object({
  latest_version: z.string().nullish(),
  download_url: z.string().nullish(),
});
export type AppVersion = z.infer<typeof appVersionSchema>;

/** The newest APK the team has shared. Needs no sign-in. */
export async function getLatestAppVersion(): Promise<AppVersion> {
  return appVersionSchema.parse(await apiGet('/app/version'));
}

/** Is `latest` newer than `current`? Both look like 1.10.0, so 1.10.0 is newer than 1.9.0. */
export function isNewerVersion(latest: string, current: string): boolean {
  const [a, b] = [latest, current].map(version => version.split('.').map(Number));
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}
