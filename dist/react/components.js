'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useChangelog, useFeatureChangelog } from './context.js';
function formatDate(iso) {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms))
        return iso;
    return new Date(ms).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}
function isDevContent(content) {
    return 'testSteps' in content || 'files' in content;
}
export function ChangelogEntryCard({ item, compact = false }) {
    const { manifest, devMode, isTestStepChecked, toggleTestStep } = useChangelog();
    const [lightboxSrc, setLightboxSrc] = useState(null);
    const featureMap = useMemo(() => {
        const map = new Map();
        for (const f of manifest.features)
            map.set(f.id, f.label);
        return map;
    }, [manifest.features]);
    const { entry, content, isNew, supersededEntries } = item;
    const devContent = isDevContent(content) ? content : undefined;
    const isDevOnly = Boolean(entry.dev && !entry.user);
    return (_jsxs("article", { className: "acl-card", "data-new": isNew ? 'true' : 'false', children: [_jsxs("div", { className: "acl-card-meta", children: [isNew && _jsx("span", { className: "acl-badge acl-badge-new", children: "NEW" }), devMode && isDevOnly && _jsx("span", { className: "acl-badge acl-badge-dev", children: "DEV ONLY" }), _jsx("span", { className: "acl-badge acl-badge-kind", children: entry.kind }), entry.features.map((fid) => (_jsx("span", { className: "acl-badge acl-badge-feature", children: featureMap.get(fid) ?? fid }, fid))), _jsx("span", { children: formatDate(entry.releasedAt) }), devMode && entry.pr && manifest.repoUrl && (_jsxs("a", { href: `${manifest.repoUrl.replace(/\/$/, '')}/pull/${entry.pr}`, target: "_blank", rel: "noreferrer", style: { color: 'var(--acl-accent)' }, children: ["PR #", entry.pr] })), devMode && entry.issue && manifest.repoUrl && (_jsxs("a", { href: `${manifest.repoUrl.replace(/\/$/, '')}/issues/${entry.issue}`, target: "_blank", rel: "noreferrer", style: { color: 'var(--acl-accent)' }, children: ["Issue #", entry.issue] }))] }), _jsx("h3", { className: "acl-card-title", children: content.title }), _jsx("p", { className: "acl-card-summary", children: content.summary }), !compact && content.details && content.details.length > 0 && (_jsx("ul", { className: "acl-details", children: content.details.map((line, i) => (_jsx("li", { children: line }, i))) })), devMode && entry.user && entry.dev && !compact && (_jsxs("div", { className: "acl-user-preview", children: [_jsx("strong", { children: "User-facing copy:" }), " ", entry.user.title, " \u2014 ", entry.user.summary] })), devMode && devContent?.testSteps && devContent.testSteps.length > 0 && (_jsxs("div", { className: "acl-test-steps", children: [_jsx("p", { className: "acl-test-steps-title", children: "QA / Test Checklist" }), devContent.testSteps.map((step, idx) => {
                        const checked = isTestStepChecked(entry.id, idx);
                        return (_jsxs("label", { className: "acl-test-step", "data-checked": checked ? 'true' : 'false', children: [_jsx("input", { type: "checkbox", checked: checked, onChange: () => toggleTestStep(entry.id, idx) }), _jsx("span", { children: step })] }, idx));
                    })] })), content.screenshots && content.screenshots.length > 0 && (_jsx("div", { className: "acl-screenshots", children: content.screenshots.map((shot, idx) => (_jsxs("figure", { className: "acl-shot", children: [_jsx("img", { src: shot.src, alt: shot.caption, loading: "lazy", onClick: () => setLightboxSrc(shot.src) }), _jsx("figcaption", { children: shot.caption })] }, idx))) })), devMode && supersededEntries.length > 0 && (_jsxs("details", { className: "acl-superseded", children: [_jsxs("summary", { children: [supersededEntries.length, " earlier", ' ', supersededEntries.length === 1 ? 'change' : 'changes', " collapsed on topic", ' ', _jsx("code", { children: entry.topic })] }), _jsx("ul", { className: "acl-details", children: supersededEntries.map((prev) => (_jsxs("li", { children: ["[", formatDate(prev.releasedAt), "] (", prev.kind, ")", ' ', (prev.dev ?? prev.user)?.title] }, prev.id))) })] })), lightboxSrc && (_jsx("div", { className: "acl-modal-backdrop", role: "dialog", "aria-modal": "true", onClick: () => setLightboxSrc(null), children: _jsx("img", { src: lightboxSrc, alt: "Expanded screenshot", style: { maxWidth: '92vw', maxHeight: '90vh', borderRadius: 12 } }) }))] }));
}
export function WhatsNewLink({ href = '/changelog', label = "What's New", className = '', showWhenEmpty = true, }) {
    const { globalUnreadCount, hydrated } = useChangelog();
    const hasUnread = hydrated && globalUnreadCount > 0;
    if (!showWhenEmpty && !hasUnread)
        return null;
    return (_jsxs("a", { href: href, className: `acl-pill-btn ${className}`.trim(), "data-has-unread": hasUnread ? 'true' : 'false', children: [_jsx("span", { children: label }), hasUnread && _jsx("span", { className: "acl-pill-count", children: globalUnreadCount })] }));
}
export function FeatureNewBadge({ featureId, featureLabel, changelogHref = '/changelog', className = '', showWhenEmpty = false, }) {
    const { manifest } = useChangelog();
    const { unread, all, hasUnread, unreadCount, markSeen } = useFeatureChangelog(featureId);
    const [open, setOpen] = useState(false);
    if (!hasUnread && !showWhenEmpty)
        return null;
    if (all.length === 0)
        return null;
    const label = featureLabel ??
        manifest.features.find((f) => f.id === featureId)?.label ??
        featureId;
    const itemsToShow = hasUnread ? unread : all.slice(0, 5);
    const handleClose = () => {
        if (hasUnread)
            markSeen();
        setOpen(false);
    };
    return (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: `acl-pill-btn ${className}`.trim(), "data-has-unread": hasUnread ? 'true' : 'false', onClick: () => setOpen(true), children: [_jsx("span", { children: hasUnread ? 'NEW' : 'Updates' }), hasUnread && _jsx("span", { className: "acl-pill-count", children: unreadCount })] }), open && (_jsx("div", { className: "acl-modal-backdrop", role: "dialog", "aria-modal": "true", "aria-label": `What's new in ${label}`, onClick: handleClose, children: _jsxs("div", { className: "acl-modal", onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: "acl-modal-header", children: [_jsxs("div", { children: [_jsx("h2", { style: { margin: 0, fontSize: '1.2rem' }, children: hasUnread ? `What's New in ${label}` : `Recent Updates in ${label}` }), _jsx("p", { style: { margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--acl-muted)' }, children: hasUnread
                                                ? `${unreadCount} ${unreadCount === 1 ? 'change' : 'changes'} since your last time here`
                                                : 'You are all caught up on this feature.' })] }), _jsx("button", { type: "button", className: "acl-btn", onClick: handleClose, children: "Got it" })] }), _jsx("div", { className: "acl-list", children: itemsToShow.map((item) => (_jsx(ChangelogEntryCard, { item: item, compact: true }, item.entry.id))) }), _jsxs("div", { style: {
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginTop: '1rem',
                            }, children: [_jsx("a", { href: `${changelogHref}?feature=${encodeURIComponent(featureId)}`, className: "acl-back-link", style: { margin: 0 }, children: "View full changelog \u2192" }), _jsx("button", { type: "button", className: "acl-btn acl-btn-primary", onClick: handleClose, children: "Done" })] })] }) }))] }));
}
/**
 * Inline "What's New" callout box — ideal for embedding inside a "How to Play" modal/panel.
 */
export function FeatureInlineWhatsNew({ featureId, featureLabel, changelogHref = '/changelog', }) {
    const { manifest } = useChangelog();
    const { unread, hasUnread, markSeen } = useFeatureChangelog(featureId);
    if (!hasUnread)
        return null;
    const label = featureLabel ??
        manifest.features.find((f) => f.id === featureId)?.label ??
        featureId;
    return (_jsxs("section", { className: "acl-inline-box", "aria-label": `What's new in ${label}`, children: [_jsxs("div", { className: "acl-inline-header", children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.5rem' }, children: [_jsx("span", { className: "acl-badge acl-badge-new", children: "NEW" }), _jsxs("strong", { style: { fontSize: '0.92rem' }, children: ["Updated since you last played ", label] })] }), _jsx("button", { type: "button", className: "acl-btn", onClick: markSeen, children: "Dismiss" })] }), _jsx("div", { className: "acl-list", children: unread.map((item) => (_jsx(ChangelogEntryCard, { item: item, compact: true }, item.entry.id))) }), _jsx("div", { style: { marginTop: '0.6rem' }, children: _jsx("a", { href: `${changelogHref}?feature=${encodeURIComponent(featureId)}`, className: "acl-back-link", style: { margin: 0, fontSize: '0.82rem' }, children: "See full changelog \u2192" }) })] }));
}
export function ChangelogPage({ title = 'Changelog', subtitle = 'See what changed across the app since your last visit.', backHref = '/', backLabel = '← Back to app', initialFeature, }) {
    const { manifest, state, hydrated, devMode, setDevMode, allItems, globalUnreadCount, devUnverifiedCount, markSiteSeen, markDevVerified, } = useChangelog();
    const [selectedFeature, setSelectedFeature] = useState(initialFeature ?? 'all');
    const filteredItems = useMemo(() => {
        if (selectedFeature === 'all')
            return allItems;
        return allItems.filter((item) => item.entry.features.includes(selectedFeature));
    }, [allItems, selectedFeature]);
    const newItems = useMemo(() => filteredItems.filter((i) => i.isNew), [filteredItems]);
    const olderItems = useMemo(() => filteredItems.filter((i) => !i.isNew), [filteredItems]);
    return (_jsx("main", { className: "acl-page", children: _jsxs("div", { className: "acl-container", children: [backHref && (_jsx("a", { href: backHref, className: "acl-back-link", children: backLabel })), _jsxs("header", { className: "acl-header", children: [_jsxs("div", { children: [_jsx("h1", { className: "acl-title", children: title }), _jsx("p", { className: "acl-subtitle", children: subtitle })] }), _jsxs("div", { className: "acl-controls", children: [_jsxs("label", { className: "acl-toggle", children: [_jsx("input", { type: "checkbox", checked: devMode, onChange: (e) => setDevMode(e.target.checked) }), _jsx("span", { children: "Dev Mode" })] }), hydrated && globalUnreadCount > 0 && !devMode && (_jsxs("button", { type: "button", className: "acl-btn acl-btn-primary", onClick: markSiteSeen, children: ["Mark all read (", globalUnreadCount, ")"] }))] })] }), devMode && (_jsxs("div", { className: "acl-dev-banner", children: [_jsxs("div", { children: [_jsx("strong", { children: "Dev Mode active" }), " \u2014 showing technical notes, dev-only changes, PR links, and QA checklists.", ' ', state.devLastVerifiedAt
                                    ? `Last verified ${formatDate(state.devLastVerifiedAt)}.`
                                    : 'Not yet marked verified.'] }), _jsxs("button", { type: "button", className: "acl-btn acl-btn-primary", onClick: markDevVerified, children: ["Mark all tested / deployed (", devUnverifiedCount, ")"] })] })), _jsxs("div", { className: "acl-filters", role: "tablist", "aria-label": "Filter by feature", children: [_jsxs("button", { type: "button", className: "acl-chip", "data-active": selectedFeature === 'all' ? 'true' : 'false', onClick: () => setSelectedFeature('all'), children: ["All (", allItems.length, ")"] }), manifest.features.map((f) => {
                            const count = allItems.filter((i) => i.entry.features.includes(f.id)).length;
                            if (count === 0)
                                return null;
                            return (_jsxs("button", { type: "button", className: "acl-chip", "data-active": selectedFeature === f.id ? 'true' : 'false', onClick: () => setSelectedFeature(f.id), children: [f.label, " (", count, ")"] }, f.id));
                        })] }), filteredItems.length === 0 ? (_jsx("div", { className: "acl-empty", children: "No changelog entries match this filter yet." })) : (_jsxs(_Fragment, { children: [newItems.length > 0 && (_jsxs(_Fragment, { children: [_jsxs("h2", { className: "acl-section-title", children: [_jsx("span", { className: "acl-badge acl-badge-new", children: "NEW" }), _jsxs("span", { children: [devMode ? 'Since your last QA / deploy check' : 'Since your last visit', " (", newItems.length, ")"] })] }), _jsx("div", { className: "acl-list", children: newItems.map((item) => (_jsx(ChangelogEntryCard, { item: item }, item.entry.id))) })] })), olderItems.length > 0 && (_jsxs(_Fragment, { children: [_jsx("h2", { className: "acl-section-title", children: _jsx("span", { children: newItems.length > 0 ? 'Earlier changes' : 'All changes' }) }), _jsx("div", { className: "acl-list", children: olderItems.map((item) => (_jsx(ChangelogEntryCard, { item: item }, item.entry.id))) })] }))] }))] }) }));
}
//# sourceMappingURL=components.js.map