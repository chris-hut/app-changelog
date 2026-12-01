#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { validateConfig, validateEntry } from './validate.js';
function parseArgs(argv) {
    const [command = 'help', ...rest] = argv;
    const flags = {};
    for (let i = 0; i < rest.length; i++) {
        const token = rest[i];
        if (!token.startsWith('--'))
            continue;
        const eqIdx = token.indexOf('=');
        if (eqIdx !== -1) {
            flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
        }
        else if (rest[i + 1] && !rest[i + 1].startsWith('--')) {
            flags[token.slice(2)] = rest[i + 1];
            i++;
        }
        else {
            flags[token.slice(2)] = true;
        }
    }
    return { command, flags };
}
function loadAndValidateDir(changelogDir) {
    const errors = [];
    const configPath = path.join(changelogDir, 'config.json');
    if (!fs.existsSync(configPath)) {
        return { errors: [`Missing ${configPath}`], entryCount: 0 };
    }
    let rawConfig;
    try {
        rawConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
    catch (err) {
        return {
            errors: [`Failed to parse ${configPath}: ${err.message}`],
            entryCount: 0,
        };
    }
    const { config, errors: configErrors } = validateConfig(rawConfig);
    errors.push(...configErrors.map((e) => `${configPath}: ${e}`));
    if (!config) {
        return { errors, entryCount: 0 };
    }
    const knownFeatures = new Set(config.features.map((f) => f.id));
    const entriesDir = path.join(changelogDir, 'entries');
    const entries = [];
    const seenIds = new Set();
    if (fs.existsSync(entriesDir)) {
        const files = fs
            .readdirSync(entriesDir)
            .filter((f) => f.endsWith('.json'))
            .sort();
        for (const file of files) {
            const fullPath = path.join(entriesDir, file);
            let rawEntry;
            try {
                rawEntry = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
            }
            catch (err) {
                errors.push(`${fullPath}: invalid JSON (${err.message})`);
                continue;
            }
            const { entry, errors: entryErrors } = validateEntry(rawEntry, knownFeatures);
            if (entryErrors.length > 0 || !entry) {
                errors.push(...entryErrors.map((e) => `${fullPath}: ${e}`));
                continue;
            }
            if (seenIds.has(entry.id)) {
                errors.push(`${fullPath}: duplicate entry id "${entry.id}"`);
                continue;
            }
            seenIds.add(entry.id);
            entries.push(entry);
        }
    }
    entries.sort((a, b) => Date.parse(b.releasedAt) - Date.parse(a.releasedAt));
    if (errors.length > 0) {
        return { errors, entryCount: entries.length };
    }
    const manifest = {
        version: 1,
        generatedAt: new Date().toISOString(),
        app: config.app,
        ...(config.repoUrl ? { repoUrl: config.repoUrl } : {}),
        features: config.features,
        entries,
    };
    return { manifest, errors: [], entryCount: entries.length };
}
function runBuild(flags) {
    const dir = path.resolve(String(flags.dir ?? 'changelog'));
    const out = path.resolve(String(flags.out ?? 'src/generated/changelog.json'));
    const { manifest, errors, entryCount } = loadAndValidateDir(dir);
    if (errors.length > 0 || !manifest) {
        console.error('app-changelog build failed:');
        for (const err of errors)
            console.error(`  - ${err}`);
        return 1;
    }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    console.log(`app-changelog: wrote ${entryCount} entries (${manifest.features.length} features) -> ${path.relative(process.cwd(), out)}`);
    return 0;
}
function runCheck(flags) {
    const dir = path.resolve(String(flags.dir ?? 'changelog'));
    const { errors, entryCount } = loadAndValidateDir(dir);
    if (errors.length > 0) {
        console.error('app-changelog check failed:');
        for (const err of errors)
            console.error(`  - ${err}`);
        return 1;
    }
    if (flags['require-entry']) {
        const base = String(flags.base ?? 'origin/main');
        const relDir = path.relative(process.cwd(), path.join(dir, 'entries')).replace(/\\/g, '/');
        try {
            const diff = execSync(`git diff --name-only ${base}...HEAD`, {
                encoding: 'utf8',
                stdio: ['ignore', 'pipe', 'pipe'],
            });
            const changed = diff
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean);
            const hasEntry = changed.some((file) => file.startsWith(`${relDir}/`) && file.endsWith('.json'));
            if (!hasEntry) {
                const log = execSync(`git log ${base}..HEAD --pretty=%B`, {
                    encoding: 'utf8',
                    stdio: ['ignore', 'pipe', 'pipe'],
                });
                if (!/\[skip-changelog\]/i.test(log)) {
                    console.error(`app-changelog check failed: no entry added under ${relDir}/*.json compared to ${base}.`);
                    console.error('Add a JSON entry file or include [skip-changelog] in a commit message for internal-only changes.');
                    return 1;
                }
            }
        }
        catch (err) {
            console.error(`app-changelog check warning: could not diff against ${base}: ${err.message}`);
            return 1;
        }
    }
    console.log(`app-changelog: ${entryCount} entries valid.`);
    return 0;
}
function printHelp() {
    console.log(`Usage: app-changelog <command> [options]

Commands:
  build   Validate and compile changelog/entries/*.json into a single JSON manifest.
          --dir <path>   Changelog source directory (default: changelog)
          --out <path>   Output manifest JSON path (default: src/generated/changelog.json)

  check   Validate changelog/config.json and changelog/entries/*.json.
          --dir <path>      Changelog source directory (default: changelog)
          --require-entry   Fail if no entry was added/updated vs --base (unless [skip-changelog])
          --base <ref>      Git base ref for --require-entry (default: origin/main)
`);
}
const { command, flags } = parseArgs(process.argv.slice(2));
if (command === 'build') {
    process.exit(runBuild(flags));
}
else if (command === 'check') {
    process.exit(runCheck(flags));
}
else {
    printHelp();
    process.exit(command === 'help' || command === '--help' || command === '-h' ? 0 : 1);
}
//# sourceMappingURL=cli.js.map