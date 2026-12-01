import type { ChangelogEntry, ResolveChangelogOptions, ResolvedChangelogItem } from './types.js';
/**
 * Resolve changelog entries for a given audience mode, feature scope, and watermark.
 * Returns items sorted newest-first.
 */
export declare function resolveChangelog(entries: readonly ChangelogEntry[], options: ResolveChangelogOptions): ResolvedChangelogItem[];
/**
 * Compute the effective "since" watermark for a specific feature.
 *
 * Uses the feature's own `lastSeenAt` or `lastUsedAt` if the user has interacted
 * with it before, otherwise falls back to `firstVisitedAt` (so brand-new users
 * aren't spammed with ancient history, while returning users still see NEW badges
 * for features they haven't opened yet even after visiting the global changelog).
 */
export declare function getFeatureWatermark(featureState: {
    lastSeenAt: string | null;
    lastUsedAt: string | null;
} | undefined, firstVisitedAt: string | null): string | null;
//# sourceMappingURL=resolve.d.ts.map