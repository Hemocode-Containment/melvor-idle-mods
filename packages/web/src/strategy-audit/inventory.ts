import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Claim, Note } from './model.ts';

const directory = '.agents/references/strategies/';
// SHA-256 of the ordered [canonical title, revision, local stems] tuples at Guides 86847.
const pinnedDirectory = '71ab6baa31874ddf2c5a429daca156f599200926f7c69400339e2a9e55e26d44';

export interface Source {
  page: string;
  revision: number;
  url: string;
  notes: (Note & { version: string })[];
}

function sourceKey(url: string, revision: string) {
  const link = new URL(url);
  const page = link.searchParams.get('title');
  if (!page || link.origin !== 'https://wiki.melvoridle.com' || link.pathname !== '/index.php' ||
      link.searchParams.get('oldid') !== revision || !/^\d+$/.test(revision)) {
    throw Error(`Invalid source pin: ${url} (${revision})`);
  }
  return page;
}

function nonempty(field: string | undefined, where: string) {
  if (!field?.trim()) throw Error(`Empty disposition: ${where}`);
}

function validateClaim(claim: Claim, ids: Set<string>, stem: string) {
  const { id, variants } = claim;
  if (!id.startsWith(stem + ':') || !/^[a-z0-9-]+:[a-z0-9-]+$/.test(id)) throw Error(`${stem}: invalid case ${id}`);
  if (ids.has(id)) throw Error(`Duplicate case ${id}`);
  ids.add(id);
  for (const field of ['section', 'claim', 'assumptions', 'output', 'code'] as const) nonempty(claim[field], `${id} ${field}`);
  if (!variants.length || claim.blocker !== undefined) nonempty(claim.blocker, `${id} blocker`);
  const labels = new Set<string>();
  for (const { label, state, measure } of variants) {
    nonempty(label, id);
    if (labels.has(label)) throw Error(`${id}: duplicate variant ${label}`);
    labels.add(label);
    if (typeof measure !== 'function') throw Error(`${id}: missing experiment`);
    if (state.prepare && (!state.verify || !state.changes?.trim())) throw Error(`${id}: undeclared or unchecked setup`);
  }
}

/** Parse the published table, not the directory summary, aliases, or edit-link counts. */
export function inventory(notes: Note[], index = readFileSync(directory + 'INDEX.md', 'utf8')): Source[] {
  const pending = new Map(notes.map(note => [note.stem, note]));
  if (pending.size !== notes.length) throw Error('Duplicate inventory note');
  const cases = new Set<string>();
  const pages = new Set<string>();
  const sources: Source[] = [];
  for (const line of index.split('\n')) {
    if (!line.startsWith('|') || /^\| (Guide \/ aliases|---)/.test(line)) continue;
    const cells = line.split('|');
    const pin = cells[4]?.trim().match(/^\[(\d+)\]\(([^)]+)\)$/);
    if (cells.length !== 6 || !pin) throw Error(`Invalid published row: ${line}`);
    const url = pin[2]!;
    const page = sourceKey(url, pin[1]!);
    if (pages.has(page)) throw Error(`Duplicate canonical page: ${page}`);
    pages.add(page);
    const source: Source = { page, revision: Number(pin[1]), url, notes: [] };
    for (const match of line.matchAll(/\]\(\.\/([a-z0-9-]+)\.md\)/g)) {
      const stem = match[1]!;
      const note = pending.get(stem);
      if (!note) throw Error(`${page}: duplicate or unaccounted note ${stem}`);
      pending.delete(stem);
      const text = readFileSync(directory + stem + '.md', 'utf8');
      const local = text.match(/^Source: \[revision (\d+)\]\(([^)]+)\)/m);
      if (!local || local[1] !== pin[1] || sourceKey(local[2]!, local[1]!) !== page) throw Error(`Revision drift: ${stem}`);
      const version = text.match(/^Version: (.+)$/m)?.[1]?.trim();
      if (!version) throw Error(`Missing version warning: ${stem}`);
      if (!note.claims.length && !note.exclusions?.length) throw Error(`Empty disposition: ${stem}`);
      for (const exclusion of note.exclusions ?? []) {
        nonempty(exclusion.section, stem);
        nonempty(exclusion.reason, stem);
      }
      for (const claim of note.claims) validateClaim(claim, cases, stem);
      source.notes.push({ ...note, version });
    }
    if (!source.notes.length) throw Error(`Unaccounted source: ${page}`);
    sources.push(source);
  }
  if (pending.size) throw Error(`Unindexed inventory notes: ${[...pending.keys()].join(', ')}`);
  const keys = sources.map(s => [s.page, s.revision, s.notes.map(n => n.stem)]);
  if (sources.length !== 119 || createHash('sha256').update(JSON.stringify(keys)).digest('hex') !== pinnedDirectory) {
    throw Error('Strategy directory drift: expected all 119 canonical pages, pinned revisions and split notes');
  }
  for (const note of notes) for (const claim of note.claims) for (const id of claim.related ?? []) {
    if (!cases.has(id)) throw Error(`${claim.id}: dangling case ${id}`);
  }
  return sources;
}
