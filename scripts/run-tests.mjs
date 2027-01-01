import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const requested = process.env.TEST_TIMEOUT_SECONDS ?? "60";
const seconds = Number(requested);
if (!/^\d+$/.test(requested) || seconds < 1 || seconds > 300) {
  console.error("TEST_TIMEOUT_SECONDS must be an integer from 1 to 300 (default: 60).\n"
    + "Usage: TEST_TIMEOUT_SECONDS=<seconds> npm test -- [Vitest args]\n"
    + "       TEST_TIMEOUT_SECONDS=<seconds> npm run test:integration -- [Vitest args]");
  process.exit(2);
}

const vitest = fileURLToPath(new URL("vitest.mjs", import.meta.resolve("vitest/package.json")));
const useProcessGroup = process.platform !== "win32";
const child = spawn(process.execPath, [vitest, "run", ...process.argv.slice(2)], {
  // Vitest forks test workers. On POSIX, a group lets us stop them all at once.
  detached: useProcessGroup,
  stdio: "inherit",
});

let timedOut = false;
let interruptedBy;
const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
const watchdog = setTimeout(() => {
  timedOut = true;
  console.error(`Vitest exceeded the ${seconds}s test timeout.`);
  killTestTree();
}, seconds * 1_000);

/** Stop the Vitest entry point and its workers without waiting for graceful shutdown. */
function killTestTree() {
  if (child.pid === undefined) return;
  if (useProcessGroup) {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  } else if (spawnSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" }).status !== 0) {
    child.kill("SIGKILL");
  }
}

/** Forward an interruption to the whole test tree and retain its signal status. */
function interrupt(signal) {
  clearTimeout(watchdog);
  interruptedBy ??= signal;
  killTestTree();
}

for (const signal of signals) process.on(signal, interrupt);
child.once("error", (error) => console.error(`Could not start Vitest: ${error.message}`));
child.once("close", (code, signal) => {
  clearTimeout(watchdog);
  for (const name of signals) process.removeListener(name, interrupt);
  const exitSignal = interruptedBy ?? signal;
  if (timedOut) process.exitCode = 124;
  else if (exitSignal) process.kill(process.pid, exitSignal);
  else process.exitCode = code !== null && code >= 0 ? code : 1;
});
