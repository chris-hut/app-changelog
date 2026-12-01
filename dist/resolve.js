function parseMs(iso) {
    if (!iso)
        return 0;
    const ms = Date.parse(iso);
    return Number.isFinite(ms) ? ms : 0;
}
function isVisibleInMode(entry, mode) {
    if (mode === 'user')
        return Boolean(entry.user);
    return Boolean(entry.dev || entry.user);
}
function toResolvedItem(entry, mode, isNew, supersededEntries = []) {
    const content = mode === 'dev' ? (entry.dev ?? entry.user) : entry.user;
    return {
        entry,
        mode,
        content,
        userContent: entry.user,
        devContent: entry.dev,
        isNew,
        supersededEntries,
    };
}
/**
 * Collapse overlapping entries that share the same `topic` within a single time window.
 *
 * Input entries must be sorted chronologically (oldest -> newest).
 * - Entries without a `topic` are never collapsed.
 * - If `mode === 'user'` and the earliest unseen entry on a topic is `added`
 *   while the latest is `removed`, the net diff for that user is a no-op and
 *   the topic is omitted completely.
 * - Otherwise, only the latest entry on the topic is kept, with earlier entries
 *   attached as `supersededEntries` (newest-first) for Dev Mode inspection.
 */
function collapseTopicWindow(chronologicalEntries, mode, isNew) {
    const topicBuckets = new Map();
    for (const entry of chronologicalEntries) {
        if (!entry.topic)
            continue;
        const list = topicBuckets.get(entry.topic);
        if (list)
            list.push(entry);
        else
            topicBuckets.set(entry.topic, [entry]);
    }
    const emittedTopics = new Set();
    const resolved = [];
    for (const entry of chronologicalEntries) {
        if (!entry.topic) {
            resolved.push(toResolvedItem(entry, mode, isNew));
            continue;
        }
        const bucket = topicBuckets.get(entry.topic);
        const latest = bucket[bucket.length - 1];
        if (entry !== latest || emittedTopics.has(entry.topic)) {
            continue;
        }
        emittedTopics.add(entry.topic);
        const earliest = bucket[0];
        if (mode === 'user' &&
            bucket.length >= 2 &&
            earliest.kind === 'added' &&
            latest.kind === 'removed') {
            // Added and removed before the user ever saw it -> net no-op in User Mode.
            continue;
        }
        const superseded = bucket.slice(0, -1).reverse();
        resolved.push(toResolvedItem(latest, mode, isNew, superseded));
    }
    return resolved;
}
/**
 * Resolve changelog entries for a given audience mode, feature scope, and watermark.
 * Returns items sorted newest-first.
 */
export function resolveChangelog(entries, options) {
    const { mode, since = null, feature, onlyNew = false, collapseTopics = true, } = options;
    const sinceMs = parseMs(since);
    // Filter by feature and audience visibility, then sort oldest -> newest.
    const eligible = entries
        .filter((entry) => {
        if (!isVisibleInMode(entry, mode))
            return false;
        if (feature && !entry.features.includes(feature))
            return false;
        return true;
    })
        .sort((a, b) => parseMs(a.releasedAt) - parseMs(b.releasedAt));
    const newEntries = [];
    const olderEntries = [];
    for (const entry of eligible) {
        if (parseMs(entry.releasedAt) > sinceMs) {
            newEntries.push(entry);
        }
        else if (!onlyNew) {
            olderEntries.push(entry);
        }
    }
    const resolvedNew = collapseTopics
        ? collapseTopicWindow(newEntries, mode, true)
        : newEntries.map((e) => toResolvedItem(e, mode, true));
    const resolvedOlder = onlyNew
        ? []
        : olderEntries.map((e) => toResolvedItem(e, mode, false));
    return [...resolvedOlder, ...resolvedNew].sort((a, b) => parseMs(b.entry.releasedAt) - parseMs(a.entry.releasedAt));
}
/**
 * Compute the effective "since" watermark for a specific feature.
 *
 * Uses the feature's own `lastSeenAt` or `lastUsedAt` if the user has interacted
 * with it before, otherwise falls back to `firstVisitedAt` (so brand-new users
 * aren't spammed with ancient history, while returning users still see NEW badges
 * for features they haven't opened yet even after visiting the global changelog).
 */
export function getFeatureWatermark(featureState, firstVisitedAt) {
    const seenMs = parseMs(featureState?.lastSeenAt);
    const usedMs = parseMs(featureState?.lastUsedAt);
    if (seenMs > 0 || usedMs > 0) {
        return seenMs >= usedMs
            ? (featureState?.lastSeenAt ?? null)
            : (featureState?.lastUsedAt ?? null);
    }
    return firstVisitedAt;
}
//# sourceMappingURL=resolve.js.map