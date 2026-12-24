import { inflateSync } from "node:zlib";
import { extractPrintableStrings, setSafeProperty } from "./binary-reader.ts";
import { base64ToBytes } from "./base64.ts";

export interface DecodedModEntry {
  modId: number;
  settingSections: string[];
  storageKeys: string[];
  settings: unknown;
  storage: unknown;
  rawSettings?: string;
  rawStorage?: string;
  parseErrors?: string[];
}

export interface DecodeModOptions {
  decodeNested?: boolean;
  includeRaw?: boolean;
}

const MAX_NESTED_DEPTH = 6;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

type DecodedZlibResult =
  | { kind: "text"; text: string }
  | {
      kind: "binary";
      byteLength: number;
      magicPreview: string;
      printableStrings: string[];
      rawBase64: string;
    };

function asciiPreview(bytes: Uint8Array): string {
  let out = "";
  for (const b of bytes) {
    out += b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : ".";
  }
  return out;
}

function isCleanUtf8Text(bytes: Uint8Array): string | undefined {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
  let controlCount = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i];
    if (b === undefined) {
      continue;
    }
    if (b === 0x00) {
      return undefined;
    }
    if (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d) {
      controlCount += 1;
    }
  }
  if (bytes.length > 0 && controlCount / bytes.length > 0.05) {
    return undefined;
  }
  return text;
}

function tryDecodeBase64Zlib(value: string): DecodedZlibResult | undefined {
  if (value.length < 16 || value.length % 4 !== 0 || !BASE64_PATTERN.test(value)) {
    return undefined;
  }
  let compressed: Uint8Array;
  try {
    compressed = base64ToBytes(value);
  } catch {
    return undefined;
  }
  if (compressed.length < 6 || compressed[0] !== 0x78) {
    return undefined;
  }
  const flg = compressed[1];
  if (flg !== 0x01 && flg !== 0x5e && flg !== 0x9c && flg !== 0xda) {
    return undefined;
  }
  try {
    const inflated = inflateSync(compressed);
    const bytes = new Uint8Array(inflated.buffer, inflated.byteOffset, inflated.byteLength);
    const text = isCleanUtf8Text(bytes);
    if (text !== undefined) {
      return { kind: "text", text };
    }
    return {
      kind: "binary",
      byteLength: bytes.byteLength,
      magicPreview: asciiPreview(bytes.subarray(0, 16)),
      printableStrings: extractPrintableStrings(bytes, 60),
      rawBase64: value,
    };
  } catch {
    return undefined;
  }
}

function decodeNestedValue(value: unknown, depth: number, includeRaw: boolean): unknown {
  if (depth >= MAX_NESTED_DEPTH) {
    return value;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    ) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        return decodeNestedValue(parsed, depth + 1, includeRaw);
      } catch {
        // Leave malformed JSON as raw string.
      }
    }
    const zlibRes = tryDecodeBase64Zlib(trimmed);
    if (zlibRes !== undefined) {
      if (zlibRes.kind === "binary") {
        return {
          _decodedZlibBinary: {
            byteLength: zlibRes.byteLength,
            magicPreview: zlibRes.magicPreview,
            printableStrings: zlibRes.printableStrings,
            ...(includeRaw ? { rawBase64: zlibRes.rawBase64 } : {}),
          },
        };
      }
      const innerTrimmed = zlibRes.text.trim();
      if (
        (innerTrimmed.startsWith("{") && innerTrimmed.endsWith("}")) ||
        (innerTrimmed.startsWith("[") && innerTrimmed.endsWith("]"))
      ) {
        try {
          const parsed: unknown = JSON.parse(innerTrimmed);
          return decodeNestedValue(parsed, depth + 1, includeRaw);
        } catch {
          return { _decodedZlibText: zlibRes.text };
        }
      }
      return { _decodedZlibText: zlibRes.text };
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => decodeNestedValue(item, depth + 1, includeRaw));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      setSafeProperty(out, k, decodeNestedValue(v, depth + 1, includeRaw));
    }
    return out;
  }
  return value;
}

function isTuplePairArray(value: unknown): value is Array<[string, unknown]> {
  return (
    Array.isArray(value) &&
    value.every((entry) => Array.isArray(entry) && entry.length === 2 && typeof entry[0] === "string")
  );
}

function normalizeSettingsShape(parsed: unknown): { value: unknown; sections: string[] } {
  if (!isTuplePairArray(parsed)) {
    return {
      value: parsed,
      sections:
        parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
          ? Object.keys(parsed)
          : [],
    };
  }
  const out: Record<string, unknown> = {};
  const sections: string[] = [];
  for (const [sectionName, sectionEntries] of parsed) {
    sections.push(sectionName);
    if (isTuplePairArray(sectionEntries)) {
      const sectionObj: Record<string, unknown> = {};
      for (const [key, val] of sectionEntries) {
        setSafeProperty(sectionObj, key, val);
      }
      setSafeProperty(out, sectionName, sectionObj);
    } else {
      setSafeProperty(out, sectionName, sectionEntries);
    }
  }
  return { value: out, sections };
}

function normalizeStorageShape(parsed: unknown): { value: unknown; keys: string[] } {
  if (!isTuplePairArray(parsed)) {
    return {
      value: parsed,
      keys:
        parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
          ? Object.keys(parsed)
          : [],
    };
  }
  const out: Record<string, unknown> = {};
  const keys: string[] = [];
  for (const [key, val] of parsed) {
    keys.push(key);
    setSafeProperty(out, key, val);
  }
  return { value: out, keys };
}

export function decodeModEntry(
  modId: number,
  rawSettings: string,
  rawStorage: string,
  options: DecodeModOptions = {}
): DecodedModEntry {
  const decodeNested = options.decodeNested ?? true;
  const includeRaw = options.includeRaw ?? false;
  const parseErrors: string[] = [];

  let settings: unknown = rawSettings;
  let settingSections: string[] = [];
  try {
    const parsedSettings: unknown = JSON.parse(rawSettings);
    const normalized = normalizeSettingsShape(parsedSettings);
    settingSections = normalized.sections;
    settings = decodeNested ? decodeNestedValue(normalized.value, 0, includeRaw) : normalized.value;
  } catch (err) {
    parseErrors.push(
      `settings JSON parse failed: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  let storage: unknown = rawStorage;
  let storageKeys: string[] = [];
  try {
    const parsedStorage: unknown = JSON.parse(rawStorage);
    const normalized = normalizeStorageShape(parsedStorage);
    storageKeys = normalized.keys;
    storage = decodeNested ? decodeNestedValue(normalized.value, 0, includeRaw) : normalized.value;
  } catch (err) {
    parseErrors.push(
      `storage JSON parse failed: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  return {
    modId,
    settingSections,
    storageKeys,
    settings,
    storage,
    ...(includeRaw || parseErrors.length > 0 ? { rawSettings, rawStorage } : {}),
    ...(parseErrors.length > 0 ? { parseErrors } : {}),
  };
}
