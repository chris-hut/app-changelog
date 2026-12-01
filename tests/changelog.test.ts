import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyState,
  getFeatureWatermark,
  markFeatureSeenState,
  markFeatureUsedState,
  markSiteChangelogSeen,
  recordSiteVisit,
  resolveChangelog,
  validateConfig,
  validateEntry,
  type ChangelogEntry,
} from '../src/index.js';

test('collapses overlapping changes on the same topic (June 1 -> June 5 blue/green/removed)', () => {
  const entries: ChangelogEntry[] = [
    {
      id: '2026-06-02-btn-blue',
      releasedAt: '2026-06-02T12:00:00Z',
      features: ['lobby'],
      kind: 'changed',
      topic: 'ready-button',
      user: { title: 'Ready button is now blue', summary: 'Updated button color to blue.' },
      dev: { title: 'Change ready button to blue', summary: 'CSS color -> blue.' },
    },
    {
      id: '2026-06-03-btn-green',
      releasedAt: '2026-06-03T12:00:00Z',
      features: ['lobby'],
      kind: 'changed',
      topic: 'ready-button',
      user: { title: 'Ready button is now green', summary: 'Updated button color to green.' },
      dev: { title: 'Change ready button to green', summary: 'CSS color -> green.' },
    },
    {
      id: '2026-06-04-btn-removed',
      releasedAt: '2026-06-04T12:00:00Z',
      features: ['lobby'],
      kind: 'removed',
      topic: 'ready-button',
      user: { title: 'Removed the ready button', summary: 'Players ready up automatically now.' },
      dev: { title: 'Remove ready button', summary: 'Deleted ReadyButton component.' },
    },
  ];

  // User last seen June 1 -> should only see "Removed the ready button"
  const userResult = resolveChangelog(entries, {
    mode: 'user',
    since: '2026-06-01T12:00:00Z',
    onlyNew: true,
  });
  assert.equal(userResult.length, 1);
  assert.equal(userResult[0].entry.id, '2026-06-04-btn-removed');
  assert.equal(userResult[0].content.title, 'Removed the ready button');
  assert.equal(userResult[0].supersededEntries.length, 2);

  // Dev mode also collapses to latest, preserving superseded trail newest-first
  const devResult = resolveChangelog(entries, {
    mode: 'dev',
    since: '2026-06-01T12:00:00Z',
    onlyNew: true,
  });
  assert.equal(devResult.length, 1);
  assert.equal(devResult[0].content.title, 'Remove ready button');
  assert.deepEqual(
    devResult[0].supersededEntries.map((e) => e.id),
    ['2026-06-03-btn-green', '2026-06-02-btn-blue'],
  );
});

test('omits topic in user mode when added and removed before user ever saw it', () => {
  const entries: ChangelogEntry[] = [
    {
      id: '2026-06-02-exp-added',
      releasedAt: '2026-06-02T12:00:00Z',
      features: ['arcade'],
      kind: 'added',
      topic: 'experimental-turbo',
      user: { title: 'Added turbo button', summary: 'Try turbo boost.' },
    },
    {
      id: '2026-06-04-exp-removed',
      releasedAt: '2026-06-04T12:00:00Z',
      features: ['arcade'],
      kind: 'removed',
      topic: 'experimental-turbo',
      user: { title: 'Removed turbo button', summary: 'Removed turbo experiment.' },
    },
  ];

  const userResult = resolveChangelog(entries, {
    mode: 'user',
    since: '2026-06-01T12:00:00Z',
    onlyNew: true,
  });
  assert.equal(userResult.length, 0);

  // Dev mode still sees the removal + superseded addition
  const devResult = resolveChangelog(entries, {
    mode: 'dev',
    since: '2026-06-01T12:00:00Z',
    onlyNew: true,
  });
  assert.equal(devResult.length, 1);
  assert.equal(devResult[0].entry.id, '2026-06-04-exp-removed');
});

test('separates user-only, dev-only, and dual-audience entries', () => {
  const entries: ChangelogEntry[] = [
    {
      id: 'user-only',
      releasedAt: '2026-06-02T12:00:00Z',
      features: ['global'],
      kind: 'added',
      user: { title: 'User feature', summary: 'Visible to everyone.' },
    },
    {
      id: 'dev-only',
      releasedAt: '2026-06-03T12:00:00Z',
      features: ['global'],
      kind: 'changed',
      dev: { title: 'Refactored socket pool', summary: 'Internal change.', testSteps: ['Check logs'] },
    },
    {
      id: 'both-different',
      releasedAt: '2026-06-04T12:00:00Z',
      features: ['global'],
      kind: 'fixed',
      user: { title: 'Smoother animations', summary: 'Fixed jitter on mobile.' },
      dev: { title: 'Switch RAF loop to fixed timestep', summary: 'Clamped dt to 33ms.' },
    },
  ];

  const userItems = resolveChangelog(entries, { mode: 'user', since: '2026-06-01T00:00:00Z' });
  assert.deepEqual(
    userItems.map((i) => [i.entry.id, i.content.title]),
    [
      ['both-different', 'Smoother animations'],
      ['user-only', 'User feature'],
    ],
  );

  const devItems = resolveChangelog(entries, { mode: 'dev', since: '2026-06-01T00:00:00Z' });
  assert.deepEqual(
    devItems.map((i) => [i.entry.id, i.content.title]),
    [
      ['both-different', 'Switch RAF loop to fixed timestep'],
      ['dev-only', 'Refactored socket pool'],
      ['user-only', 'User feature'],
    ],
  );
});

test('per-feature watermark stays independent from global changelog visits', () => {
  let state = createEmptyState();
  // First visit on June 1
  state = recordSiteVisit(state, '2026-06-01T10:00:00Z');
  assert.equal(state.firstVisitedAt, '2026-06-01T10:00:00.000Z');

  // User reads global changelog on June 6
  state = markSiteChangelogSeen(state, '2026-06-06T10:00:00Z');
  assert.equal(state.siteLastSeenAt, '2026-06-06T10:00:00Z');

  // Feature "catan" has never been opened -> watermark is still June 1!
  const catanWatermark = getFeatureWatermark(state.features.catan, state.firstVisitedAt);
  assert.equal(catanWatermark, '2026-06-01T10:00:00.000Z');

  // Once user plays or dismisses catan on June 10, watermark advances
  state = markFeatureUsedState(state, 'catan', '2026-06-10T10:00:00Z');
  assert.equal(
    getFeatureWatermark(state.features.catan, state.firstVisitedAt),
    '2026-06-10T10:00:00Z',
  );
  state = markFeatureSeenState(state, 'catan', '2026-06-11T10:00:00Z');
  assert.equal(
    getFeatureWatermark(state.features.catan, state.firstVisitedAt),
    '2026-06-11T10:00:00Z',
  );
});

test('validates config and entries strictly', () => {
  const { config, errors: cfgErrors } = validateConfig({
    app: 'demo',
    features: [{ id: 'global', label: 'General' }],
  });
  assert.equal(cfgErrors.length, 0);
  assert.equal(config?.app, 'demo');

  const known = new Set(['global']);
  const bad = validateEntry({ id: 'bad', releasedAt: 'not-a-date', features: ['unknown'], kind: 'oops' }, known);
  assert.ok(bad.errors.length >= 4);
});

test('exports resolve under CJS require condition (tsx default)', async () => {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  assert.ok(require.resolve('@chris-hut/app-changelog').endsWith('dist/index.js'));
  assert.ok(require.resolve('@chris-hut/app-changelog/react').endsWith('dist/react/index.js'));
});
