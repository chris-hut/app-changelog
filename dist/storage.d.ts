import type { ChangelogLocalState } from './types.js';
export declare const DEFAULT_STORAGE_KEY = "app-changelog:state:v1";
export declare function createEmptyState(): ChangelogLocalState;
export declare function loadLocalState(storageKey?: string): ChangelogLocalState;
export declare function saveLocalState(state: ChangelogLocalState, storageKey?: string): void;
/**
 * Initialize a visit. For first-time visitors, seeds `firstVisitedAt` and
 * `siteLastSeenAt` to `now - initialLookbackDays` so they aren't spammed with
 * months of old badges on their first load.
 */
export declare function recordSiteVisit(state: ChangelogLocalState, nowIso?: string, initialLookbackDays?: number): ChangelogLocalState;
export declare function markSiteChangelogSeen(state: ChangelogLocalState, nowIso?: string): ChangelogLocalState;
export declare function markFeatureSeenState(state: ChangelogLocalState, featureId: string, nowIso?: string): ChangelogLocalState;
export declare function markFeatureUsedState(state: ChangelogLocalState, featureId: string, nowIso?: string): ChangelogLocalState;
export declare function markDevVerifiedState(state: ChangelogLocalState, nowIso?: string): ChangelogLocalState;
export declare function toggleTestStepState(state: ChangelogLocalState, entryId: string, stepIndex: number): ChangelogLocalState;
//# sourceMappingURL=storage.d.ts.map