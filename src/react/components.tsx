'use client';

import React, { useMemo, useState } from 'react';
import type { DevAudienceContent, ResolvedChangelogItem } from '../types.js';
import { useChangelog, useFeatureChangelog } from './context.js';

function formatDate(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function isDevContent(content: ResolvedChangelogItem['content']): content is DevAudienceContent {
  return 'testSteps' in content || 'files' in content;
}

export interface ChangelogEntryCardProps {
  item: ResolvedChangelogItem;
  compact?: boolean;
}

export function ChangelogEntryCard({ item, compact = false }: ChangelogEntryCardProps) {
  const { manifest, devMode, isTestStepChecked, toggleTestStep } = useChangelog();
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const featureMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of manifest.features) map.set(f.id, f.label);
    return map;
  }, [manifest.features]);

  const { entry, content, isNew, supersededEntries } = item;
  const devContent = isDevContent(content) ? content : undefined;
  const isDevOnly = Boolean(entry.dev && !entry.user);

  return (
    <article className="acl-card" data-new={isNew ? 'true' : 'false'}>
      <div className="acl-card-meta">
        {isNew && <span className="acl-badge acl-badge-new">NEW</span>}
        {devMode && isDevOnly && <span className="acl-badge acl-badge-dev">DEV ONLY</span>}
        <span className="acl-badge acl-badge-kind">{entry.kind}</span>
        {entry.features.map((fid) => (
          <span key={fid} className="acl-badge acl-badge-feature">
            {featureMap.get(fid) ?? fid}
          </span>
        ))}
        <span>{formatDate(entry.releasedAt)}</span>
        {devMode && entry.pr && manifest.repoUrl && (
          <a
            href={`${manifest.repoUrl.replace(/\/$/, '')}/pull/${entry.pr}`}
            target="_blank"
            rel="noreferrer"
            style={{ color: 'var(--acl-accent)' }}
          >
            PR #{entry.pr}
          </a>
        )}
        {devMode && entry.issue && manifest.repoUrl && (
          <a
            href={`${manifest.repoUrl.replace(/\/$/, '')}/issues/${entry.issue}`}
            target="_blank"
            rel="noreferrer"
            style={{ color: 'var(--acl-accent)' }}
          >
            Issue #{entry.issue}
          </a>
        )}
      </div>

      <h3 className="acl-card-title">{content.title}</h3>
      <p className="acl-card-summary">{content.summary}</p>

      {!compact && content.details && content.details.length > 0 && (
        <ul className="acl-details">
          {content.details.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}

      {devMode && entry.user && entry.dev && !compact && (
        <div className="acl-user-preview">
          <strong>User-facing copy:</strong> {entry.user.title} — {entry.user.summary}
        </div>
      )}

      {devMode && devContent?.testSteps && devContent.testSteps.length > 0 && (
        <div className="acl-test-steps">
          <p className="acl-test-steps-title">QA / Test Checklist</p>
          {devContent.testSteps.map((step, idx) => {
            const checked = isTestStepChecked(entry.id, idx);
            return (
              <label
                key={idx}
                className="acl-test-step"
                data-checked={checked ? 'true' : 'false'}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTestStep(entry.id, idx)}
                />
                <span>{step}</span>
              </label>
            );
          })}
        </div>
      )}

      {content.screenshots && content.screenshots.length > 0 && (
        <div className="acl-screenshots">
          {content.screenshots.map((shot, idx) => (
            <figure key={idx} className="acl-shot">
              <img
                src={shot.src}
                alt={shot.caption}
                loading="lazy"
                onClick={() => setLightboxSrc(shot.src)}
              />
              <figcaption>{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {devMode && supersededEntries.length > 0 && (
        <details className="acl-superseded">
          <summary>
            {supersededEntries.length} earlier{' '}
            {supersededEntries.length === 1 ? 'change' : 'changes'} collapsed on topic{' '}
            <code>{entry.topic}</code>
          </summary>
          <ul className="acl-details">
            {supersededEntries.map((prev) => (
              <li key={prev.id}>
                [{formatDate(prev.releasedAt)}] ({prev.kind}){' '}
                {(prev.dev ?? prev.user)?.title}
              </li>
            ))}
          </ul>
        </details>
      )}

      {lightboxSrc && (
        <div
          className="acl-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc(null)}
        >
          <img
            src={lightboxSrc}
            alt="Expanded screenshot"
            style={{ maxWidth: '92vw', maxHeight: '90vh', borderRadius: 12 }}
          />
        </div>
      )}
    </article>
  );
}

export interface WhatsNewLinkProps {
  href?: string;
  label?: string;
  className?: string;
  showWhenEmpty?: boolean;
}

export function WhatsNewLink({
  href = '/changelog',
  label = "What's New",
  className = '',
  showWhenEmpty = true,
}: WhatsNewLinkProps) {
  const { globalUnreadCount, hydrated } = useChangelog();
  const hasUnread = hydrated && globalUnreadCount > 0;
  if (!showWhenEmpty && !hasUnread) return null;

  return (
    <a
      href={href}
      className={`acl-pill-btn ${className}`.trim()}
      data-has-unread={hasUnread ? 'true' : 'false'}
    >
      <span>{label}</span>
      {hasUnread && <span className="acl-pill-count">{globalUnreadCount}</span>}
    </a>
  );
}

export interface FeatureNewBadgeProps {
  featureId: string;
  featureLabel?: string;
  changelogHref?: string;
  className?: string;
  /** Render even when there are no unread items (as a subtle "Updates" button). */
  showWhenEmpty?: boolean;
}

export function FeatureNewBadge({
  featureId,
  featureLabel,
  changelogHref = '/changelog',
  className = '',
  showWhenEmpty = false,
}: FeatureNewBadgeProps) {
  const { manifest } = useChangelog();
  const { unread, all, hasUnread, unreadCount, markSeen } = useFeatureChangelog(featureId);
  const [open, setOpen] = useState(false);

  if (!hasUnread && !showWhenEmpty) return null;
  if (all.length === 0) return null;

  const label =
    featureLabel ??
    manifest.features.find((f) => f.id === featureId)?.label ??
    featureId;

  const itemsToShow = hasUnread ? unread : all.slice(0, 5);

  const handleClose = () => {
    if (hasUnread) markSeen();
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className={`acl-pill-btn ${className}`.trim()}
        data-has-unread={hasUnread ? 'true' : 'false'}
        onClick={() => setOpen(true)}
      >
        <span>{hasUnread ? 'NEW' : 'Updates'}</span>
        {hasUnread && <span className="acl-pill-count">{unreadCount}</span>}
      </button>

      {open && (
        <div
          className="acl-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`What's new in ${label}`}
          onClick={handleClose}
        >
          <div className="acl-modal" onClick={(e) => e.stopPropagation()}>
            <div className="acl-modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
                  {hasUnread ? `What's New in ${label}` : `Recent Updates in ${label}`}
                </h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--acl-muted)' }}>
                  {hasUnread
                    ? `${unreadCount} ${unreadCount === 1 ? 'change' : 'changes'} since your last time here`
                    : 'You are all caught up on this feature.'}
                </p>
              </div>
              <button type="button" className="acl-btn" onClick={handleClose}>
                Got it
              </button>
            </div>

            <div className="acl-list">
              {itemsToShow.map((item) => (
                <ChangelogEntryCard key={item.entry.id} item={item} compact />
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1rem',
              }}
            >
              <a href={`${changelogHref}?feature=${encodeURIComponent(featureId)}`} className="acl-back-link" style={{ margin: 0 }}>
                View full changelog →
              </a>
              <button type="button" className="acl-btn acl-btn-primary" onClick={handleClose}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export interface FeatureInlineWhatsNewProps {
  featureId: string;
  featureLabel?: string;
  changelogHref?: string;
}

/**
 * Inline "What's New" callout box — ideal for embedding inside a "How to Play" modal/panel.
 */
export function FeatureInlineWhatsNew({
  featureId,
  featureLabel,
  changelogHref = '/changelog',
}: FeatureInlineWhatsNewProps) {
  const { manifest } = useChangelog();
  const { unread, hasUnread, markSeen } = useFeatureChangelog(featureId);

  if (!hasUnread) return null;

  const label =
    featureLabel ??
    manifest.features.find((f) => f.id === featureId)?.label ??
    featureId;

  return (
    <section className="acl-inline-box" aria-label={`What's new in ${label}`}>
      <div className="acl-inline-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="acl-badge acl-badge-new">NEW</span>
          <strong style={{ fontSize: '0.92rem' }}>
            Updated since you last played {label}
          </strong>
        </div>
        <button type="button" className="acl-btn" onClick={markSeen}>
          Dismiss
        </button>
      </div>
      <div className="acl-list">
        {unread.map((item) => (
          <ChangelogEntryCard key={item.entry.id} item={item} compact />
        ))}
      </div>
      <div style={{ marginTop: '0.6rem' }}>
        <a
          href={`${changelogHref}?feature=${encodeURIComponent(featureId)}`}
          className="acl-back-link"
          style={{ margin: 0, fontSize: '0.82rem' }}
        >
          See full changelog →
        </a>
      </div>
    </section>
  );
}

export interface ChangelogPageProps {
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  initialFeature?: string;
}

export function ChangelogPage({
  title = 'Changelog',
  subtitle = 'See what changed across the app since your last visit.',
  backHref = '/',
  backLabel = '← Back to app',
  initialFeature,
}: ChangelogPageProps) {
  const {
    manifest,
    state,
    hydrated,
    devMode,
    setDevMode,
    allItems,
    globalUnreadCount,
    devUnverifiedCount,
    markSiteSeen,
    markDevVerified,
  } = useChangelog();

  const [selectedFeature, setSelectedFeature] = useState<string>(initialFeature ?? 'all');

  const filteredItems = useMemo(() => {
    if (selectedFeature === 'all') return allItems;
    return allItems.filter((item) => item.entry.features.includes(selectedFeature));
  }, [allItems, selectedFeature]);

  const newItems = useMemo(() => filteredItems.filter((i) => i.isNew), [filteredItems]);
  const olderItems = useMemo(() => filteredItems.filter((i) => !i.isNew), [filteredItems]);

  return (
    <main className="acl-page">
      <div className="acl-container">
        {backHref && (
          <a href={backHref} className="acl-back-link">
            {backLabel}
          </a>
        )}

        <header className="acl-header">
          <div>
            <h1 className="acl-title">{title}</h1>
            <p className="acl-subtitle">{subtitle}</p>
          </div>

          <div className="acl-controls">
            <label className="acl-toggle">
              <input
                type="checkbox"
                checked={devMode}
                onChange={(e) => setDevMode(e.target.checked)}
              />
              <span>Dev Mode</span>
            </label>

            {hydrated && globalUnreadCount > 0 && !devMode && (
              <button type="button" className="acl-btn acl-btn-primary" onClick={markSiteSeen}>
                Mark all read ({globalUnreadCount})
              </button>
            )}
          </div>
        </header>

        {devMode && (
          <div className="acl-dev-banner">
            <div>
              <strong>Dev Mode active</strong> — showing technical notes, dev-only changes, PR
              links, and QA checklists.{' '}
              {state.devLastVerifiedAt
                ? `Last verified ${formatDate(state.devLastVerifiedAt)}.`
                : 'Not yet marked verified.'}
            </div>
            <button type="button" className="acl-btn acl-btn-primary" onClick={markDevVerified}>
              Mark all tested / deployed ({devUnverifiedCount})
            </button>
          </div>
        )}

        <div className="acl-filters" role="tablist" aria-label="Filter by feature">
          <button
            type="button"
            className="acl-chip"
            data-active={selectedFeature === 'all' ? 'true' : 'false'}
            onClick={() => setSelectedFeature('all')}
          >
            All ({allItems.length})
          </button>
          {manifest.features.map((f) => {
            const count = allItems.filter((i) => i.entry.features.includes(f.id)).length;
            if (count === 0) return null;
            return (
              <button
                key={f.id}
                type="button"
                className="acl-chip"
                data-active={selectedFeature === f.id ? 'true' : 'false'}
                onClick={() => setSelectedFeature(f.id)}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        {filteredItems.length === 0 ? (
          <div className="acl-empty">No changelog entries match this filter yet.</div>
        ) : (
          <>
            {newItems.length > 0 && (
              <>
                <h2 className="acl-section-title">
                  <span className="acl-badge acl-badge-new">NEW</span>
                  <span>
                    {devMode ? 'Since your last QA / deploy check' : 'Since your last visit'} (
                    {newItems.length})
                  </span>
                </h2>
                <div className="acl-list">
                  {newItems.map((item) => (
                    <ChangelogEntryCard key={item.entry.id} item={item} />
                  ))}
                </div>
              </>
            )}

            {olderItems.length > 0 && (
              <>
                <h2 className="acl-section-title">
                  <span>{newItems.length > 0 ? 'Earlier changes' : 'All changes'}</span>
                </h2>
                <div className="acl-list">
                  {olderItems.map((item) => (
                    <ChangelogEntryCard key={item.entry.id} item={item} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
