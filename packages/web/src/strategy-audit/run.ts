import { notes as early } from './early.ts';
import { notes as economy } from './economy.ts';
import { notes as gathering } from './gathering.ts';
import { notes as production } from './production.ts';
import { notes as mastery } from './mastery.ts';
import { notes as training } from './training.ts';
import { notes as collections } from './collections.ts';
import { notes as dungeons } from './dungeons.ts';
import { notes as endgame } from './endgame.ts';
import { inventory } from './inventory.ts';
import { runClaims } from './measure.ts';
import { render } from './report.ts';

function run(args: string[]) {
  const sources = inventory([
    ...early, ...economy, ...gathering, ...production, ...mastery, ...training, ...collections, ...dungeons, ...endgame,
  ]);
  if (args.length && (args.length !== 2 || args[0] !== '--case' || !args[1]?.trim() || args[1].startsWith('-'))) {
    throw Error('Usage: npm run --silent audit:strategies [-- --case <id>]');
  }
  const claims = sources.flatMap(s => s.notes.flatMap(n => n.claims)).filter(c => !args.length || c.id === args[1]);
  if (!claims.length) throw Error(`Unknown case: ${args[1]}`);
  process.stdout.write(render(sources, claims, runClaims(claims)));
}

try {
  run(process.argv.slice(2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
