const VALID_KINDS = new Set([
    'added',
    'changed',
    'fixed',
    'removed',
]);
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isIsoDate(value) {
    if (typeof value !== 'string' || !value.trim())
        return false;
    const ms = Date.parse(value);
    return Number.isFinite(ms);
}
function validateScreenshots(raw, path, errors) {
    if (raw === undefined)
        return undefined;
    if (!Array.isArray(raw)) {
        errors.push(`${path} must be an array`);
        return undefined;
    }
    const out = [];
    raw.forEach((item, idx) => {
        const p = `${path}[${idx}]`;
        if (!isRecord(item)) {
            errors.push(`${p} must be an object`);
            return;
        }
        if (typeof item.src !== 'string' || !item.src.trim()) {
            errors.push(`${p}.src must be a non-empty string`);
        }
        if (typeof item.caption !== 'string' || !item.caption.trim()) {
            errors.push(`${p}.caption must be a non-empty string`);
        }
        if (item.viewport !== undefined &&
            item.viewport !== 'desktop' &&
            item.viewport !== 'mobile' &&
            item.viewport !== 'both') {
            errors.push(`${p}.viewport must be "desktop", "mobile", or "both"`);
        }
        if (item.before !== undefined && typeof item.before !== 'boolean') {
            errors.push(`${p}.before must be a boolean`);
        }
        out.push({
            src: String(item.src ?? ''),
            caption: String(item.caption ?? ''),
            ...(item.viewport ? { viewport: item.viewport } : {}),
            ...(typeof item.before === 'boolean' ? { before: item.before } : {}),
        });
    });
    return out;
}
function validateAudienceContent(raw, path, isDev, errors) {
    if (raw === undefined)
        return undefined;
    if (!isRecord(raw)) {
        errors.push(`${path} must be an object`);
        return undefined;
    }
    if (typeof raw.title !== 'string' || !raw.title.trim()) {
        errors.push(`${path}.title must be a non-empty string`);
    }
    if (typeof raw.summary !== 'string' || !raw.summary.trim()) {
        errors.push(`${path}.summary must be a non-empty string`);
    }
    if (raw.details !== undefined) {
        if (!Array.isArray(raw.details) || !raw.details.every((d) => typeof d === 'string')) {
            errors.push(`${path}.details must be an array of strings`);
        }
    }
    const screenshots = validateScreenshots(raw.screenshots, `${path}.screenshots`, errors);
    const base = {
        title: String(raw.title ?? ''),
        summary: String(raw.summary ?? ''),
        ...(Array.isArray(raw.details) ? { details: raw.details } : {}),
        ...(screenshots ? { screenshots } : {}),
    };
    if (!isDev)
        return base;
    const dev = { ...base };
    if (raw.testSteps !== undefined) {
        if (!Array.isArray(raw.testSteps) || !raw.testSteps.every((s) => typeof s === 'string')) {
            errors.push(`${path}.testSteps must be an array of strings`);
        }
        else {
            dev.testSteps = raw.testSteps;
        }
    }
    if (raw.files !== undefined) {
        if (!Array.isArray(raw.files) || !raw.files.every((s) => typeof s === 'string')) {
            errors.push(`${path}.files must be an array of strings`);
        }
        else {
            dev.files = raw.files;
        }
    }
    return dev;
}
export function validateConfig(raw) {
    const errors = [];
    if (!isRecord(raw)) {
        return { errors: ['config must be a JSON object'] };
    }
    if (typeof raw.app !== 'string' || !raw.app.trim()) {
        errors.push('config.app must be a non-empty string');
    }
    if (raw.repoUrl !== undefined && (typeof raw.repoUrl !== 'string' || !raw.repoUrl.trim())) {
        errors.push('config.repoUrl must be a non-empty string if provided');
    }
    if (!Array.isArray(raw.features) || raw.features.length === 0) {
        errors.push('config.features must be a non-empty array');
    }
    else {
        const seen = new Set();
        raw.features.forEach((f, idx) => {
            const p = `config.features[${idx}]`;
            if (!isRecord(f)) {
                errors.push(`${p} must be an object`);
                return;
            }
            if (typeof f.id !== 'string' || !f.id.trim()) {
                errors.push(`${p}.id must be a non-empty string`);
            }
            else if (seen.has(f.id)) {
                errors.push(`${p}.id "${f.id}" is duplicated`);
            }
            else {
                seen.add(f.id);
            }
            if (typeof f.label !== 'string' || !f.label.trim()) {
                errors.push(`${p}.label must be a non-empty string`);
            }
        });
    }
    if (errors.length > 0)
        return { errors };
    return {
        config: {
            app: String(raw.app),
            ...(raw.repoUrl ? { repoUrl: String(raw.repoUrl) } : {}),
            features: raw.features.map((f) => ({
                id: String(f.id),
                label: String(f.label),
                ...(typeof f.category === 'string' ? { category: f.category } : {}),
                ...(typeof f.icon === 'string' ? { icon: f.icon } : {}),
            })),
        },
        errors,
    };
}
export function validateEntry(raw, knownFeatureIds) {
    const errors = [];
    if (!isRecord(raw)) {
        return { errors: ['entry must be a JSON object'] };
    }
    if (typeof raw.id !== 'string' || !/^[a-z0-9][a-z0-9-_]*$/i.test(raw.id)) {
        errors.push('entry.id must be a non-empty slug (letters, digits, hyphens, underscores)');
    }
    if (!isIsoDate(raw.releasedAt)) {
        errors.push('entry.releasedAt must be a valid ISO-8601 timestamp');
    }
    if (!Array.isArray(raw.features) || raw.features.length === 0) {
        errors.push('entry.features must be a non-empty array of feature IDs');
    }
    else {
        raw.features.forEach((f, idx) => {
            if (typeof f !== 'string' || !f.trim()) {
                errors.push(`entry.features[${idx}] must be a non-empty string`);
            }
            else if (knownFeatureIds && !knownFeatureIds.has(f)) {
                errors.push(`entry.features[${idx}] "${f}" is not listed in changelog/config.json`);
            }
        });
    }
    if (typeof raw.kind !== 'string' || !VALID_KINDS.has(raw.kind)) {
        errors.push('entry.kind must be one of "added", "changed", "fixed", "removed"');
    }
    if (raw.topic !== undefined && (typeof raw.topic !== 'string' || !raw.topic.trim())) {
        errors.push('entry.topic must be a non-empty string if provided');
    }
    if (raw.pr !== undefined && (typeof raw.pr !== 'number' || !Number.isInteger(raw.pr) || raw.pr <= 0)) {
        errors.push('entry.pr must be a positive integer if provided');
    }
    if (raw.issue !== undefined && (typeof raw.issue !== 'number' || !Number.isInteger(raw.issue) || raw.issue <= 0)) {
        errors.push('entry.issue must be a positive integer if provided');
    }
    if (raw.commit !== undefined && typeof raw.commit !== 'string') {
        errors.push('entry.commit must be a string if provided');
    }
    const user = validateAudienceContent(raw.user, 'entry.user', false, errors);
    const dev = validateAudienceContent(raw.dev, 'entry.dev', true, errors);
    if (!user && !dev) {
        errors.push('entry must include at least one of "user" or "dev"');
    }
    if (errors.length > 0)
        return { errors };
    return {
        entry: {
            id: String(raw.id),
            releasedAt: String(raw.releasedAt),
            features: raw.features,
            kind: raw.kind,
            ...(raw.topic ? { topic: String(raw.topic) } : {}),
            ...(typeof raw.pr === 'number' ? { pr: raw.pr } : {}),
            ...(typeof raw.issue === 'number' ? { issue: raw.issue } : {}),
            ...(typeof raw.commit === 'string' ? { commit: raw.commit } : {}),
            ...(user ? { user } : {}),
            ...(dev ? { dev } : {}),
        },
        errors,
    };
}
//# sourceMappingURL=validate.js.map