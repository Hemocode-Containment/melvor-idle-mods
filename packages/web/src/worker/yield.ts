// Nested timers incur a 4 ms minimum delay in Chrome, even for tiny slices.
// A posted message queues an ordinary task, unlike scheduler.yield() which
// promotes continuations above incoming cancellation and focus messages.
const pending: Array<() => void> = [];
let channel: MessageChannel | undefined;

export function yieldToEventLoop(): Promise<void> {
  // Outside a browser there is no nested timer clamp or worker-owned port lifetime.
  if (typeof self === "undefined" || typeof MessageChannel === "undefined") {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }
  if (!channel) {
    channel = new MessageChannel();
    channel.port1.onmessage = () => pending.shift()!();
  }
  const { port2 } = channel;
  return new Promise((resolve) => {
    pending.push(resolve);
    port2.postMessage(null);
  });
}
