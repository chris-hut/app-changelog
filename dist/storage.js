export const DEFAULT_STORAGE_KEY = 'app-changelog:state:v1';
export function createEmptyState() {
    return {
        version: 1,
        firstVisitedAt: null,
        siteLastSeenAt: null,
        siteLastVisitedAt: null,
        features: {},
        devMode: false,
        devLastVerifiedAt: null,
        checkedTestSteps: {},
    };
}
export function loadLocalState(storageKey = DEFAULT_STORAGE_KEY) {
    if (typeof window === 'undefined' || !window.localStorage) {
        return createEmptyState();
    }
    try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw)
            return createEmptyState();
        const parsed = JSON.parse(raw);
        return {
            version: 1,
            firstVisitedAt: typeof parsed.firstVisitedAt === 'string' ? parsed.firstVisitedAt : null,
            siteLastSeenAt: typeof parsed.siteLastSeenAt === 'string' ? parsed.siteLastSeenAt : null,
            siteLastVisitedAt: typeof parsed.siteLastVisitedAt === 'string' ? parsed.siteLastVisitedAt : null,
            features: parsed.features && typeof parsed.features === 'object' ? parsed.features : {},
            devMode: Boolean(parsed.devMode),
            devLastVerifiedAt: typeof parsed.devLastVerifiedAt === 'string' ? parsed.devLastVerifiedAt : null,
            checkedTestSteps: parsed.checkedTestSteps && typeof parsed.checkedTestSteps === 'object'
                ? parsed.checkedTestSteps
                : {},
        };
    }
    catch {
        return createEmptyState();
    }
}
export function saveLocalState(state, storageKey = DEFAULT_STORAGE_KEY) {
    if (typeof window === 'undefined' || !window.localStorage)
        return;
    try {
        window.localStorage.setItem(storageKey, JSON.stringify(state));
    }
    catch {
        // Ignore quota / private mode errors.
    }
}
/**
 * Initialize a visit. For first-time visitors, seeds `firstVisitedAt` and
 * `siteLastSeenAt` to `now - initialLookbackDays` so they aren't spammed with
 * months of old badges on their first load.
 */
export function recordSiteVisit(state, nowIso = new Date().toISOString(), initialLookbackDays = 0) {
    if (state.firstVisitedAt) {
        return {
            ...state,
            siteLastVisitedAt: nowIso,
        };
    }
    const nowMs = Date.parse(nowIso);
    const seedMs = initialLookbackDays > 0
        ? nowMs - initialLookbackDays * 24 * 60 * 60 * 1000
        : nowMs;
    const seedIso = new Date(seedMs).toISOString();
    return {
        ...state,
        firstVisitedAt: seedIso,
        siteLastSeenAt: seedIso,
        siteLastVisitedAt: nowIso,
    };
}
export function markSiteChangelogSeen(state, nowIso = new Date().toISOString()) {
    return {
        ...state,
        firstVisitedAt: state.firstVisitedAt ?? nowIso,
        siteLastSeenAt: nowIso,
        siteLastVisitedAt: nowIso,
    };
}
export function markFeatureSeenState(state, featureId, nowIso = new Date().toISOString()) {
    const prev = state.features[featureId] ?? { lastSeenAt: null, lastUsedAt: null };
    return {
        ...state,
        features: {
            ...state.features,
            [featureId]: {
                ...prev,
                lastSeenAt: nowIso,
            },
        },
    };
}
export function markFeatureUsedState(state, featureId, nowIso = new Date().toISOString()) {
    const prev = state.features[featureId] ?? { lastSeenAt: null, lastUsedAt: null };
    return {
        ...state,
        features: {
            ...state.features,
            [featureId]: {
                ...prev,
                lastUsedAt: nowIso,
            },
        },
    };
}
export function markDevVerifiedState(state, nowIso = new Date().toISOString()) {
    return {
        ...state,
        devLastVerifiedAt: nowIso,
        checkedTestSteps: {},
    };
}
export function toggleTestStepState(state, entryId, stepIndex) {
    const key = `${entryId}:${stepIndex}`;
    return {
        ...state,
        checkedTestSteps: {
            ...state.checkedTestSteps,
            [key]: !state.checkedTestSteps[key],
        },
    };
}
//# sourceMappingURL=storage.js.map