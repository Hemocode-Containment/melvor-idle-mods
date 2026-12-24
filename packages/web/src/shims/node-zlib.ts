import { Unzlib } from "fflate";

export const MAX_DECOMPRESSED_BYTES = 16 * 1024 * 1024;
const INPUT_SLICE_BYTES = 32 * 1024;

// Node's zlib.inflateSync expects a zlib-wrapped stream (Melvor save payloads).
// Stream in bounded slices through fflate's Unzlib so oversized or malicious
// payloads abort before exhausting browser tab memory.
export function inflateSync(
  buf: Uint8Array,
  maxBytes: number = MAX_DECOMPRESSED_BYTES
): Uint8Array {
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  let overflow = false;
  let streamError: Error | undefined;

  const inflator = new Unzlib((chunk) => {
    if (overflow) return;
    totalBytes += chunk.byteLength;
    if (totalBytes > maxBytes) {
      overflow = true;
      return;
    }
    chunks.push(chunk);
  });

  try {
    if (buf.byteLength === 0) {
      inflator.push(buf, true);
    } else {
      for (let offset = 0; offset < buf.byteLength; offset += INPUT_SLICE_BYTES) {
        const end = Math.min(buf.byteLength, offset + INPUT_SLICE_BYTES);
        inflator.push(buf.subarray(offset, end), end === buf.byteLength);
        if (overflow) {
          throw new Error(
            `Decompressed save payload exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB safety limit.`
          );
        }
      }
    }
  } catch (err) {
    streamError = err instanceof Error ? err : new Error(String(err));
  }

  if (overflow) {
    throw new Error(
      `Decompressed save payload exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB safety limit.`
    );
  }
  if (streamError) {
    throw streamError;
  }

  const out = new Uint8Array(totalBytes);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return out;
}
