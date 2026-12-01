'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ChangelogLocalState,
  ChangelogManifest,
  ChangelogMode,
  ResolvedChangelogItem,
} from '../types.js';
import { getFeatureWatermark, resolveChangelog } from '../resolve.js';
import {
  createEmptyState,
  DEFAULT_STORAGE_KEY,
  loadLocalState,
  markDevVerifiedState,
  markFeatureSeenState,
  markFeatureUsedState,
  markSiteChangelogSeen,
  recordSiteVisit,
  saveLocalState,
  toggleTestStepState,
} from '../storage.js';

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

const ChangelogContext = createContext<ChangelogContextValue | null>(null);

export interface ChangelogProviderProps {
  manifest: ChangelogManifest;
  storageKey?: string;
  /** Number of days before a first-time visitor's first load to treat as "new" (default: 0). */
  initialLookbackDays?: number;
  defaultDevMode?: boolean;
  children: React.ReactNode;
}

export function ChangelogProvider({
  manifest,
  storageKey,
  initialLookbackDays = 0,
  defaultDevMode = false,
  children,
}: ChangelogProviderProps) {
  const key = storageKey ?? `${DEFAULT_STORAGE_KEY}:${manifest.app}`;
  const [state, setState] = useState<ChangelogLocalState>(() => ({
    ...createEmptyState(),
    devMode: defaultDevMode,
  }));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let loaded = loadLocalState(key);
    loaded = recordSiteVisit(loaded, new Date().toISOString(), initialLookbackDays);

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const devParam = params.get('dev');
      if (devParam === '1' || devParam === 'true') {
        loaded = { ...loaded, devMode: true };
      } else if (devParam === '0' || devParam === 'false') {
        loaded = { ...loaded, devMode: false };
      }
    }

    saveLocalState(loaded, key);
    setState(loaded);
    setHydrated(true);
  }, [key, initialLookbackDays]);

  const updateState = useCallback(
    (updater: (prev: ChangelogLocalState) => ChangelogLocalState) => {
      setState((prev) => {
        const next = updater(prev);
        saveLocalState(next, key);
        return next;
      });
    },
    [key],
  );

  const setDevMode = useCallback(
    (enabled: boolean) => {
      updateState((prev) => ({ ...prev, devMode: enabled }));
    },
    [updateState],
  );

  const markSiteSeen = useCallback(() => {
    updateState((prev) => markSiteChangelogSeen(prev));
  }, [updateState]);

  const markFeatureSeen = useCallback(
    (featureId: string) => {
      updateState((prev) => markFeatureSeenState(prev, featureId));
    },
    [updateState],
  );

  const markFeatureUsed = useCallback(
    (featureId: string) => {
      updateState((prev) => markFeatureUsedState(prev, featureId));
    },
    [updateState],
  );

  const markDevVerified = useCallback(() => {
    updateState((prev) => markDevVerifiedState(prev));
  }, [updateState]);

  const toggleTestStep = useCallback(
    (entryId: string, stepIndex: number) => {
      updateState((prev) => toggleTestStepState(prev, entryId, stepIndex));
    },
    [updateState],
  );

  const isTestStepChecked = useCallback(
    (entryId: string, stepIndex: number) => Boolean(state.checkedTestSteps[`${entryId}:${stepIndex}`]),
    [state.checkedTestSteps],
  );

  const resetLocalState = useCallback(() => {
    const fresh = recordSiteVisit(createEmptyState(), new Date().toISOString(), initialLookbackDays);
    saveLocalState(fresh, key);
    setState(fresh);
  }, [key, initialLookbackDays]);

  const mode: ChangelogMode = state.devMode ? 'dev' : 'user';
  const effectiveSince = state.devMode
    ? (state.devLastVerifiedAt ?? state.siteLastSeenAt)
    : state.siteLastSeenAt;

  const globalUnread = useMemo(
    () =>
      hydrated
        ? resolveChangelog(manifest.entries, {
            mode,
            since: effectiveSince,
            onlyNew: true,
            collapseTopics: true,
          })
        : [],
    [hydrated, manifest.entries, mode, effectiveSince],
  );

  const allItems = useMemo(
    () =>
      resolveChangelog(manifest.entries, {
        mode,
        since: hydrated ? effectiveSince : null,
        onlyNew: false,
        collapseTopics: true,
      }),
    [hydrated, manifest.entries, mode, effectiveSince],
  );

  const devUnverifiedCount = useMemo(
    () =>
      hydrated
        ? resolveChangelog(manifest.entries, {
            mode: 'dev',
            since: state.devLastVerifiedAt ?? state.siteLastSeenAt,
            onlyNew: true,
            collapseTopics: true,
          }).length
        : 0,
    [hydrated, manifest.entries, state.devLastVerifiedAt, state.siteLastSeenAt],
  );

  const value = useMemo<ChangelogContextValue>(
    () => ({
      manifest,
      state,
      hydrated,
      mode,
      devMode: state.devMode,
      setDevMode,
      globalUnread,
      globalUnreadCount: globalUnread.length,
      allItems,
      devUnverifiedCount,
      markSiteSeen,
      markFeatureSeen,
      markFeatureUsed,
      markDevVerified,
      toggleTestStep,
      isTestStepChecked,
      resetLocalState,
    }),
    [
      manifest,
      state,
      hydrated,
      mode,
      setDevMode,
      globalUnread,
      allItems,
      devUnverifiedCount,
      markSiteSeen,
      markFeatureSeen,
      markFeatureUsed,
      markDevVerified,
      toggleTestStep,
      isTestStepChecked,
      resetLocalState,
    ],
  );

  return <ChangelogContext.Provider value={value}>{children}</ChangelogContext.Provider>;
}

export function useChangelog(): ChangelogContextValue {
  const ctx = useContext(ChangelogContext);
  if (!ctx) {
    throw new Error('useChangelog must be used within a <ChangelogProvider>');
  }
  return ctx;
}

export function useOptionalChangelog(): ChangelogContextValue | null {
  return useContext(ChangelogContext);
}

export interface UseFeatureChangelogResult {
  unread: ResolvedChangelogItem[];
  all: ResolvedChangelogItem[];
  hasUnread: boolean;
  unreadCount: number;
  markSeen: () => void;
  markUsed: () => void;
}

export function useFeatureChangelog(featureId: string): UseFeatureChangelogResult {
  const { manifest, state, hydrated, mode, markFeatureSeen, markFeatureUsed } = useChangelog();

  const watermark = useMemo(
    () => getFeatureWatermark(state.features[featureId], state.firstVisitedAt),
    [state.features, featureId, state.firstVisitedAt],
  );

  const unread = useMemo(
    () =>
      hydrated
        ? resolveChangelog(manifest.entries, {
            mode,
            feature: featureId,
            since: watermark,
            onlyNew: true,
            collapseTopics: true,
          })
        : [],
    [hydrated, manifest.entries, mode, featureId, watermark],
  );

  const all = useMemo(
    () =>
      resolveChangelog(manifest.entries, {
        mode,
        feature: featureId,
        since: hydrated ? watermark : null,
        onlyNew: false,
        collapseTopics: true,
      }),
    [hydrated, manifest.entries, mode, featureId, watermark],
  );

  const markSeen = useCallback(() => markFeatureSeen(featureId), [markFeatureSeen, featureId]);
  const markUsed = useCallback(() => markFeatureUsed(featureId), [markFeatureUsed, featureId]);

  return {
    unread,
    all,
    hasUnread: unread.length > 0,
    unreadCount: unread.length,
    markSeen,
    markUsed,
  };
}
