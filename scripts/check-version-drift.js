#!/usr/bin/env node
/**
 * Compare the pins in src/registry/versions.js against the npm registry.
 *
 * Run weekly in CI. Exits non-zero on a major-version drift or a deprecated
 * package — those are the cases that silently break generated projects.
 * Patch and minor drift are reported but do not fail the build.
 *
 *   node scripts/check-version-drift.js          # markdown table
 *   node scripts/check-version-drift.js --json   # machine readable
 *
 * This script is never imported from src/ — scaffolding must not make registry
 * calls at generation time.
 */

import { PINS, SCAFFOLDERS, HOLDS } from '../src/registry/versions.js';

const CONCURRENCY = 8;
const TIMEOUT_MS = 10_000;

/** Strip a range prefix: '^19.2.8' -> '19.2.8' */
function bare(range) {
    return range.replace(/^[\^~><= ]+/, '');
}

function parseSemver(v) {
    const [major, minor, patch] = bare(v).split('.').map((n) => parseInt(n, 10) || 0);
    return { major, minor, patch };
}

/**
 * Fetch the latest published manifest for a package.
 *
 * The `/latest` endpoint returns a single version manifest (a few KB) rather
 * than the whole packument. The full document is megabytes and, for some
 * packages, takes tens of seconds to serve — well past any sane timeout.
 * This endpoint carries both the version and the deprecation notice.
 */
async function fetchOnce(name) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const res = await fetch(
            `https://registry.npmjs.org/${name.replace('/', '%2F')}/latest`,
            { signal: controller.signal }
        );
        if (!res.ok) return { error: `HTTP ${res.status}` };

        const manifest = await res.json();
        return { latest: manifest.version, deprecated: manifest.deprecated || null };
    } catch (error) {
        return { error: error.name === 'AbortError' ? 'timeout' : error.message };
    } finally {
        clearTimeout(timer);
    }
}

/** One retry, so a single flaky response does not fail the weekly run. */
async function fetchPackage(name) {
    const first = await fetchOnce(name);
    if (!first.error) return first;
    return fetchOnce(name);
}

function classify(name, pinned, result) {
    if (result.error) return 'error';
    if (result.deprecated) return 'deprecated';
    if (HOLDS[name]) return 'held';

    const a = parseSemver(pinned);
    const b = parseSemver(result.latest);

    if (a.major !== b.major) return 'major';
    if (a.minor !== b.minor) return 'minor';
    if (a.patch !== b.patch) return 'patch';
    return 'ok';
}

/** Run an async mapper over items with a fixed concurrency. */
async function mapLimit(items, limit, fn) {
    const results = new Array(items.length);
    let cursor = 0;

    await Promise.all(
        Array.from({ length: Math.min(limit, items.length) }, async () => {
            while (cursor < items.length) {
                const index = cursor++;
                results[index] = await fn(items[index]);
            }
        })
    );

    return results;
}

async function main() {
    const asJson = process.argv.includes('--json');

    // Scaffolder specs are pinned exactly ('create-vite@9.1.2'), so split them
    // back into name and version to compare the same way as package pins.
    const targets = [
        ...Object.entries(PINS).map(([name, range]) => ({ name, pinned: range, kind: 'package' })),
        ...Object.values(SCAFFOLDERS).map((spec) => {
            const at = spec.lastIndexOf('@');
            return { name: spec.slice(0, at), pinned: spec.slice(at + 1), kind: 'scaffolder' };
        })
    ];

    const rows = await mapLimit(targets, CONCURRENCY, async (target) => {
        const result = await fetchPackage(target.name);
        return {
            ...target,
            latest: result.latest ?? null,
            status: classify(target.name, target.pinned, result),
            error: result.error ?? null,
            deprecated: result.deprecated ?? null
        };
    });

    const rank = { major: 0, deprecated: 1, error: 2, minor: 3, patch: 4, held: 5, ok: 6 };
    rows.sort((a, b) => rank[a.status] - rank[b.status] || a.name.localeCompare(b.name));

    const failing = rows.filter((r) => r.status === 'major' || r.status === 'deprecated');

    if (asJson) {
        console.log(JSON.stringify({ rows, failing: failing.length }, null, 2));
    } else {
        const counts = rows.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {});
        console.log('## Dependency drift\n');
        const summary = Object.entries(counts)
            .map(([status, n]) => `${n} ${status}`)
            .join(' · ');
        console.log(`${summary}\n`);
        console.log('| package | kind | pinned | latest | status |');
        console.log('|---|---|---|---|---|');
        for (const r of rows) {
            if (r.status === 'ok') continue; // only report what needs attention
            const note = r.status === 'held' ? ` (until ${HOLDS[r.name].until})` : '';
            console.log(
                `| ${r.name} | ${r.kind} | ${r.pinned} | ${r.latest ?? r.error} | ${r.status}${note} |`
            );
        }
        const deprecations = rows.filter((r) => r.deprecated);
        if (deprecations.length > 0) {
            console.log('\n### Deprecation notices\n');
            for (const r of deprecations) {
                console.log(`- **${r.name}** — ${r.deprecated}`);
            }
        }

        if (failing.length === 0) {
            console.log('\nNo major drift or deprecations.');
        }
    }

    process.exit(failing.length > 0 ? 1 : 0);
}

main().catch((error) => {
    console.error(`Drift check failed: ${error.message}`);
    process.exit(2);
});
