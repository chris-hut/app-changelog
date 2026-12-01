import type { ChangelogConfig, ChangelogEntry } from './types.js';
export declare function validateConfig(raw: unknown): {
    config?: ChangelogConfig;
    errors: string[];
};
export declare function validateEntry(raw: unknown, knownFeatureIds?: ReadonlySet<string>): {
    entry?: ChangelogEntry;
    errors: string[];
};
//# sourceMappingURL=validate.d.ts.map