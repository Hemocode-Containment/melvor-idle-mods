import { readCheckpoint } from "../src/save/checkpoints/read.ts";
import { refreshCheckpoint } from "../src/save/checkpoints/replay.ts";

const USAGE = "Usage: npm run checkpoint:replay -- <fresh|economy|combat>";

const args = process.argv.slice(2);
if (args.length !== 1) {
  console.error(USAGE);
  process.exit(1);
}

try {
  const raw = readCheckpoint(args[0]);
  process.stdout.write(`${refreshCheckpoint(raw, Date.now())}\n`);
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
