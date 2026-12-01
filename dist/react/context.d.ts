import React from 'react';
import type { ChangelogLocalState, ChangelogManifest, ChangelogMode, ResolvedChangelogItem } from '../types.js';
export interface ChangelogContextValue {
    manifest: ChangelogManifest;
    state: ChangelogLocalState;
    hydrated: boolean;
    mode: ChangelogMode;
    devMode: boolean;
    setDevMode: (enabled: boolean) => void;
    globalUnread: ResolvedChangelogItem[];
    globalUnreadCount: number;
    allItems: ResolvedChangelogItem[];
    devUnverifiedCount: number;
    markSiteSeen: () => void;
    markFeatureSeen: (featureId: string) => void;
    markFeatureUsed: (featureId: string) => void;
    markDevVerified: () => void;
    toggleTestStep: (entryId: string, stepIndex: number) => void;
    isTestStepChecked: (entryId: string, stepIndex: number) => boolean;
    resetLocalState: () => void;
}
export interface ChangelogProviderProps {
    manifest: ChangelogManifest;
    storageKey?: string;
    /** Number of days before a first-time visitor's first load to treat as "new" (default: 0). */
    initialLookbackDays?: number;
    defaultDevMode?: boolean;
    children: React.ReactNode;
}
export declare function ChangelogProvider({ manifest, storageKey, initialLookbackDays, defaultDevMode, children, }: ChangelogProviderProps): React.JSX.Element;
export declare function useChangelog(): ChangelogContextValue;
export declare function useOptionalChangelog(): ChangelogContextValue | null;
export interface UseFeatureChangelogResult {
    unread: ResolvedChangelogItem[];
    all: ResolvedChangelogItem[];
    hasUnread: boolean;
    unreadCount: number;
    markSeen: () => void;
    markUsed: () => void;
}
export declare function useFeatureChangelog(featureId: string): UseFeatureChangelogResult;
//# sourceMappingURL=context.d.ts.map