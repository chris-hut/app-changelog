export type ChangeKind = 'added' | 'changed' | 'fixed' | 'removed';
export interface ChangelogScreenshot {
    src: string;
    caption: string;
    viewport?: 'desktop' | 'mobile' | 'both';
    before?: boolean;
}
export interface AudienceContent {
    title: string;
    summary: string;
    details?: string[];
    screenshots?: ChangelogScreenshot[];
}
export interface DevAudienceContent extends AudienceContent {
    testSteps?: string[];
    files?: string[];
}
export interface ChangelogEntry {
    id: string;
    releasedAt: string;
    features: string[];
    kind: ChangeKind;
    topic?: string;
    pr?: number;
    issue?: number;
    commit?: string;
    user?: AudienceContent;
    dev?: DevAudienceContent;
}
export interface ChangelogFeatureMeta {
    id: string;
    label: string;
    category?: string;
    icon?: string;
}
export interface ChangelogConfig {
    app: string;
    repoUrl?: string;
    features: ChangelogFeatureMeta[];
}
export interface ChangelogManifest {
    version: 1;
    generatedAt: string;
    app: string;
    repoUrl?: string;
    features: ChangelogFeatureMeta[];
    entries: ChangelogEntry[];
}
export interface FeatureVisitState {
    lastSeenAt: string | null;
    lastUsedAt: string | null;
}
export interface ChangelogLocalState {
    version: 1;
    firstVisitedAt: string | null;
    siteLastSeenAt: string | null;
    siteLastVisitedAt: string | null;
    features: Record<string, FeatureVisitState>;
    devMode: boolean;
    devLastVerifiedAt: string | null;
    checkedTestSteps: Record<string, boolean>;
}
export type ChangelogMode = 'user' | 'dev';
export interface ResolvedChangelogItem {
    entry: ChangelogEntry;
    mode: ChangelogMode;
    content: AudienceContent | DevAudienceContent;
    userContent?: AudienceContent;
    devContent?: DevAudienceContent;
    isNew: boolean;
    supersededEntries: ChangelogEntry[];
}
export interface ResolveChangelogOptions {
    mode: ChangelogMode;
    since?: string | null;
    feature?: string;
    onlyNew?: boolean;
    collapseTopics?: boolean;
}
//# sourceMappingURL=types.d.ts.map