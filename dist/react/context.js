'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getFeatureWatermark, resolveChangelog } from '../resolve.js';
import { createEmptyState, DEFAULT_STORAGE_KEY, loadLocalState, markDevVerifiedState, markFeatureSeenState, markFeatureUsedState, markSiteChangelogSeen, recordSiteVisit, saveLocalState, toggleTestStepState, } from '../storage.js';
const ChangelogContext = createContext(null);
export function ChangelogProvider({ manifest, storageKey, initialLookbackDays = 0, defaultDevMode = false, children, }) {
    const key = storageKey ?? `${DEFAULT_STORAGE_KEY}:${manifest.app}`;
    const [state, setState] = useState(() => ({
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
            }
            else if (devParam === '0' || devParam === 'false') {
                loaded = { ...loaded, devMode: false };
            }
        }
        saveLocalState(loaded, key);
        setState(loaded);
        setHydrated(true);
    }, [key, initialLookbackDays]);
    const updateState = useCallback((updater) => {
        setState((prev) => {
            const next = updater(prev);
            saveLocalState(next, key);
            return next;
        });
    }, [key]);
    const setDevMode = useCallback((enabled) => {
        updateState((prev) => ({ ...prev, devMode: enabled }));
    }, [updateState]);
    const markSiteSeen = useCallback(() => {
        updateState((prev) => markSiteChangelogSeen(prev));
    }, [updateState]);
    const markFeatureSeen = useCallback((featureId) => {
        updateState((prev) => markFeatureSeenState(prev, featureId));
    }, [updateState]);
    const markFeatureUsed = useCallback((featureId) => {
        updateState((prev) => markFeatureUsedState(prev, featureId));
    }, [updateState]);
    const markDevVerified = useCallback(() => {
        updateState((prev) => markDevVerifiedState(prev));
    }, [updateState]);
    const toggleTestStep = useCallback((entryId, stepIndex) => {
        updateState((prev) => toggleTestStepState(prev, entryId, stepIndex));
    }, [updateState]);
    const isTestStepChecked = useCallback((entryId, stepIndex) => Boolean(state.checkedTestSteps[`${entryId}:${stepIndex}`]), [state.checkedTestSteps]);
    const resetLocalState = useCallback(() => {
        const fresh = recordSiteVisit(createEmptyState(), new Date().toISOString(), initialLookbackDays);
        saveLocalState(fresh, key);
        setState(fresh);
    }, [key, initialLookbackDays]);
    const mode = state.devMode ? 'dev' : 'user';
    const effectiveSince = state.devMode
        ? (state.devLastVerifiedAt ?? state.siteLastSeenAt)
        : state.siteLastSeenAt;
    const globalUnread = useMemo(() => hydrated
        ? resolveChangelog(manifest.entries, {
            mode,
            since: effectiveSince,
            onlyNew: true,
            collapseTopics: true,
        })
        : [], [hydrated, manifest.entries, mode, effectiveSince]);
    const allItems = useMemo(() => resolveChangelog(manifest.entries, {
        mode,
        since: hydrated ? effectiveSince : null,
        onlyNew: false,
        collapseTopics: true,
    }), [hydrated, manifest.entries, mode, effectiveSince]);
    const devUnverifiedCount = useMemo(() => hydrated
        ? resolveChangelog(manifest.entries, {
            mode: 'dev',
            since: state.devLastVerifiedAt ?? state.siteLastSeenAt,
            onlyNew: true,
            collapseTopics: true,
        }).length
        : 0, [hydrated, manifest.entries, state.devLastVerifiedAt, state.siteLastSeenAt]);
    const value = useMemo(() => ({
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
    }), [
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
    ]);
    return _jsx(ChangelogContext.Provider, { value: value, children: children });
}
export function useChangelog() {
    const ctx = useContext(ChangelogContext);
    if (!ctx) {
        throw new Error('useChangelog must be used within a <ChangelogProvider>');
    }
    return ctx;
}
export function useOptionalChangelog() {
    return useContext(ChangelogContext);
}
export function useFeatureChangelog(featureId) {
    const { manifest, state, hydrated, mode, markFeatureSeen, markFeatureUsed } = useChangelog();
    const watermark = useMemo(() => getFeatureWatermark(state.features[featureId], state.firstVisitedAt), [state.features, featureId, state.firstVisitedAt]);
    const unread = useMemo(() => hydrated
        ? resolveChangelog(manifest.entries, {
            mode,
            feature: featureId,
            since: watermark,
            onlyNew: true,
            collapseTopics: true,
        })
        : [], [hydrated, manifest.entries, mode, featureId, watermark]);
    const all = useMemo(() => resolveChangelog(manifest.entries, {
        mode,
        feature: featureId,
        since: hydrated ? watermark : null,
        onlyNew: false,
        collapseTopics: true,
    }), [hydrated, manifest.entries, mode, featureId, watermark]);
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
//# sourceMappingURL=context.js.map