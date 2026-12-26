const VANILLA_NAMESPACES = new Set([
  "melvorD",
  "melvorF",
  "melvorTotH",
  "melvorAoD",
  "melvorItA",
]);

export interface ResolvedNamespaceEntry {
  namespace: string;
  localId: string;
  fullId: string;
}

export interface TimerState {
  ticksLeft: number;
  maxTicks: number;
  active: boolean;
}

export interface ModifierValueEntry {
  value: number;
  scopeBitField: number;
  scopeIds: string[];
}

export interface ActiveEffectEntry {
  player: boolean;
  type: number;
  damageDealt: number;
  damageTaken: number;
  parameters: Array<[string, number]>;
  statGroups: Array<[string, number]>;
  timers: Array<{
    key: string;
    ticksLeft: number;
    maxTicks: number;
    active: boolean;
  }>;
}

export interface CharacterBaseState {
  hp: number;
  nextAction: number;
  attackCount: number;
  nextAttack: string;
  isAttacking: boolean;
  firstHit: boolean;
  actionTimer: TimerState;
  regenTimer: TimerState;
  turnsTaken: number;
  bufferedRegen: number;
  activeEffects: Record<string, ActiveEffectEntry>;
  firstMiss: boolean;
  barrier: number;
}

export interface EquipmentSlotState {
  slot: string;
  equipped: boolean;
  item?: string;
  quantity?: number;
  quickEquip: string[];
}

export interface EquipmentSetState {
  equipment: EquipmentSlotState[];
  spells: {
    spell?: string;
    aura?: string;
    curse?: string;
  };
  prayers: string[];
}

export interface BankState {
  lockedItems: string[];
  tabs: Array<Record<string, number>>;
  defaultTabs: Record<string, number>;
  customSortOrder: string[];
  glowingItems: string[];
  tabIcons: Record<string, string>;
}

/** Safe plain object setter that avoids prototype pollution on arbitrary keys. */
export function setSafeProperty<T>(obj: Record<string, T>, key: string, value: T): void {
  Object.defineProperty(obj, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  });
}

export class BinaryReader {
  readonly bytes: Uint8Array;
  readonly view: DataView;
  readonly decoder: TextDecoder;
  offset: number;
  context: string;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.decoder = new TextDecoder("utf-8", { fatal: false });
    this.offset = 0;
    this.context = "root";
  }

  get remainingBytes(): number {
    return this.bytes.byteLength - this.offset;
  }

  private ensureAvailable(byteCount: number): void {
    if (byteCount < 0 || this.offset + byteCount > this.bytes.byteLength) {
      throw new RangeError(
        `Unexpected EOF in ${this.context} at offset ${this.offset}: needed ${byteCount} byte(s), ${this.remainingBytes} remaining`
      );
    }
  }

  getStaticString(length: number): string {
    this.ensureAvailable(length);
    const slice = this.bytes.subarray(this.offset, this.offset + length);
    this.offset += length;
    return this.decoder.decode(slice);
  }

  getString(): string {
    const length = this.getUint32();
    return this.getStaticString(length);
  }

  getInt8(): number {
    this.ensureAvailable(1);
    const val = this.view.getInt8(this.offset);
    this.offset += 1;
    return val;
  }

  getUint8(): number {
    this.ensureAvailable(1);
    const val = this.view.getUint8(this.offset);
    this.offset += 1;
    return val;
  }

  getInt16(): number {
    this.ensureAvailable(2);
    const val = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return val;
  }

  getUint16(): number {
    this.ensureAvailable(2);
    const val = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return val;
  }

  getInt32(): number {
    this.ensureAvailable(4);
    const val = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return val;
  }

  getUint32(): number {
    this.ensureAvailable(4);
    const val = this.view.getUint32(this.offset, false);
    this.offset += 4;
    return val;
  }

  getFloat64(): number {
    this.ensureAvailable(8);
    const val = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return val;
  }

  getBoolean(): boolean {
    return this.getUint8() === 1;
  }

  getFixedLengthBytes(length: number): Uint8Array {
    this.ensureAvailable(length);
    const slice = this.bytes.slice(this.offset, this.offset + length);
    this.offset += length;
    return slice;
  }

  getArray<T>(readItem: (reader: BinaryReader) => T): T[] {
    const count = this.getUint32();
    const out: T[] = [];
    for (let i = 0; i < count; i += 1) {
      out.push(readItem(this));
    }
    return out;
  }

  getMapEntries<K, V>(
    readKey: (reader: BinaryReader) => K,
    readValue: (reader: BinaryReader, key: K) => V
  ): Array<[K, V]> {
    const count = this.getUint32();
    const out: Array<[K, V]> = [];
    for (let i = 0; i < count; i += 1) {
      const key = readKey(this);
      const value = readValue(this, key);
      out.push([key, value]);
    }
    return out;
  }

  getRecord<V>(
    readKey: (reader: BinaryReader) => string | number,
    readValue: (reader: BinaryReader, key: string) => V
  ): Record<string, V> {
    const count = this.getUint32();
    const out: Record<string, V> = {};
    for (let i = 0; i < count; i += 1) {
      const key = String(readKey(this));
      const value = readValue(this, key);
      setSafeProperty(out, key, value);
    }
    return out;
  }
}

export class NamespaceTable {
  readonly byNamespace: Record<string, Record<string, number>>;
  readonly reverse: Map<number, ResolvedNamespaceEntry>;

  constructor(byNamespace: Record<string, Record<string, number>>) {
    this.byNamespace = byNamespace;
    this.reverse = new Map();
    for (const [namespace, entries] of Object.entries(byNamespace)) {
      for (const [localId, numericId] of Object.entries(entries)) {
        this.reverse.set(numericId, {
          namespace,
          localId,
          fullId: `${namespace}:${localId}`,
        });
      }
    }
  }

  static readFrom(reader: BinaryReader): NamespaceTable {
    const map = reader.getRecord(
      (r) => r.getString(),
      (r) =>
        r.getRecord(
          (inner) => inner.getString(),
          (inner) => inner.getUint16()
        )
    );
    return new NamespaceTable(map);
  }

  resolveId(id: number): string {
    return this.reverse.get(id)?.fullId ?? `#${id}`;
  }

  getLocalId(id: number): string | undefined {
    return this.reverse.get(id)?.localId;
  }

  getNamespace(id: number): string | undefined {
    return this.reverse.get(id)?.namespace;
  }

  getCustomNamespaces(): string[] {
    return Object.keys(this.byNamespace).filter((ns) => !VANILLA_NAMESPACES.has(ns));
  }
}

export function readOptional<T>(
  reader: BinaryReader,
  readValue: (reader: BinaryReader) => T
): T | undefined {
  return reader.getBoolean() ? readValue(reader) : undefined;
}

export function readOptionalNs(reader: BinaryReader, ns: NamespaceTable): string | undefined {
  return reader.getBoolean() ? ns.resolveId(reader.getUint16()) : undefined;
}

export function readTimer(reader: BinaryReader): TimerState {
  return {
    ticksLeft: reader.getUint32(),
    maxTicks: reader.getUint32(),
    active: reader.getBoolean(),
  };
}

export function readModifierValues(
  reader: BinaryReader,
  ns: NamespaceTable
): Record<string, ModifierValueEntry> {
  return reader.getRecord(
    (r) => ns.resolveId(r.getUint16()),
    (r) => {
      const value = r.getFloat64();
      const scopeBitField = r.getUint32();
      const scopeIds: string[] = [];
      for (let bit = 1; bit <= 256; bit *= 2) {
        if ((scopeBitField & bit) !== 0) {
          scopeIds.push(ns.resolveId(r.getUint16()));
        }
      }
      return { value, scopeBitField, scopeIds };
    }
  );
}

export function readActiveEffects(
  reader: BinaryReader,
  ns: NamespaceTable
): Record<string, ActiveEffectEntry> {
  return reader.getRecord(
    (r) => ns.resolveId(r.getUint16()),
    (r) => ({
      player: r.getBoolean(),
      type: r.getUint8(),
      damageDealt: r.getFloat64(),
      damageTaken: r.getFloat64(),
      parameters: r.getArray((inner) => [inner.getString(), inner.getUint32()] as [string, number]),
      statGroups: r.getArray((inner) => [inner.getString(), inner.getUint32()] as [string, number]),
      timers: r.getArray((inner) => ({
        key: inner.getString(),
        ticksLeft: inner.getUint32(),
        maxTicks: inner.getUint32(),
        active: inner.getBoolean(),
      })),
    })
  );
}

export function readCharacterBase(reader: BinaryReader, ns: NamespaceTable): CharacterBaseState {
  return {
    hp: reader.getUint32(),
    nextAction: reader.getUint8(),
    attackCount: reader.getUint32(),
    nextAttack: ns.resolveId(reader.getUint16()),
    isAttacking: reader.getBoolean(),
    firstHit: reader.getBoolean(),
    actionTimer: readTimer(reader),
    regenTimer: readTimer(reader),
    turnsTaken: reader.getUint32(),
    bufferedRegen: reader.getUint32(),
    activeEffects: readActiveEffects(reader, ns),
    firstMiss: reader.getBoolean(),
    barrier: reader.getUint32(),
  };
}

export function readEquipmentSets(reader: BinaryReader, ns: NamespaceTable): EquipmentSetState[] {
  return reader.getArray((r) => ({
    equipment: r.getArray((slotReader) => {
      const slot = ns.resolveId(slotReader.getUint16());
      const equipped = slotReader.getBoolean();
      let item: string | undefined;
      let quantity: number | undefined;
      if (equipped) {
        item = ns.resolveId(slotReader.getUint16());
        quantity = slotReader.getUint32();
      }
      const quickEquip = slotReader.getArray((q) => ns.resolveId(q.getUint16()));
      return {
        slot,
        equipped,
        ...(item !== undefined ? { item } : {}),
        ...(quantity !== undefined ? { quantity } : {}),
        quickEquip,
      };
    }),
    spells: {
      spell: readOptionalNs(r, ns),
      aura: readOptionalNs(r, ns),
      curse: readOptionalNs(r, ns),
    },
    prayers: r.getArray((p) => ns.resolveId(p.getUint16())),
  }));
}

export function readBank(reader: BinaryReader, ns: NamespaceTable): BankState {
  return {
    lockedItems: reader.getArray((r) => ns.resolveId(r.getUint16())),
    tabs: reader.getArray((r) =>
      r.getRecord(
        (k) => ns.resolveId(k.getUint16()),
        (v) => v.getUint32()
      )
    ),
    defaultTabs: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint8()
    ),
    customSortOrder: reader.getArray((r) => ns.resolveId(r.getUint16())),
    glowingItems: reader.getArray((r) => ns.resolveId(r.getUint16())),
    tabIcons: reader.getRecord(
      (k) => k.getUint8(),
      (v) => ns.resolveId(v.getUint16())
    ),
  };
}

export function extractPrintableStrings(bytes: Uint8Array, maxStrings = 50): string[] {
  const results: string[] = [];
  let current = "";
  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i];
    if (b !== undefined && b >= 0x20 && b <= 0x7e) {
      current += String.fromCharCode(b);
    } else {
      if (current.length >= 4) {
        results.push(current);
        if (results.length >= maxStrings) {
          return results;
        }
      }
      current = "";
    }
  }
  if (current.length >= 4 && results.length < maxStrings) {
    results.push(current);
  }
  return results;
}
