import React from 'react';
import type { ResolvedChangelogItem } from '../types.js';
export interface ChangelogEntryCardProps {
    item: ResolvedChangelogItem;
    compact?: boolean;
}
export declare function ChangelogEntryCard({ item, compact }: ChangelogEntryCardProps): React.JSX.Element;
export interface WhatsNewLinkProps {
    href?: string;
    label?: string;
    className?: string;
    showWhenEmpty?: boolean;
}
export declare function WhatsNewLink({ href, label, className, showWhenEmpty, }: WhatsNewLinkProps): React.JSX.Element | null;
export interface FeatureNewBadgeProps {
    featureId: string;
    featureLabel?: string;
    changelogHref?: string;
    className?: string;
    /** Render even when there are no unread items (as a subtle "Updates" button). */
    showWhenEmpty?: boolean;
}
export declare function FeatureNewBadge({ featureId, featureLabel, changelogHref, className, showWhenEmpty, }: FeatureNewBadgeProps): React.JSX.Element | null;
export interface FeatureInlineWhatsNewProps {
    featureId: string;
    featureLabel?: string;
    changelogHref?: string;
}
/**
 * Inline "What's New" callout box — ideal for embedding inside a "How to Play" modal/panel.
 */
export declare function FeatureInlineWhatsNew({ featureId, featureLabel, changelogHref, }: FeatureInlineWhatsNewProps): React.JSX.Element | null;
export interface ChangelogPageProps {
    title?: string;
    subtitle?: string;
    backHref?: string;
    backLabel?: string;
    initialFeature?: string;
}
export declare function ChangelogPage({ title, subtitle, backHref, backLabel, initialFeature, }: ChangelogPageProps): React.JSX.Element;
//# sourceMappingURL=components.d.ts.map