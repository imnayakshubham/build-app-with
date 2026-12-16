#!/usr/bin/env node

import { PINS, SCAFFOLDERS, HOLDS } from '../src/registry/versions.js';

const CONCURRENCY = 8;
const TIMEOUT_MS = 10_000;

function bare(range) {
    return range.replace(/^[\^~><= ]+/, '');
}

function parseSemver(v) {
    const [major, minor, patch] = bare(v).split('.').map((n) => parseInt(n, 10) || 0);
    return { major, minor, patch };
}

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
            if (r.status === 'ok') continue;
            const note = r.status === 'held' ? `: ${HOLDS[r.name]}` : '';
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
