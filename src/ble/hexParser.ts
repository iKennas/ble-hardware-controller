export interface HexLogEntry {
  timestamp: number;
  direction: 'rx' | 'tx';
  hex: string;
  ascii: string;
}

const HEX_PAIR = /[0-9a-fA-F]{2}/g;

/** Normalize user paste, BLE base64 payload, or spaced hex into byte pairs. */
export function normalizeHexInput(input: string): string[] {
  const stripped = input.replace(/[^0-9a-fA-F]/g, '');
  if (stripped.length < 2) return [];
  const pairs = stripped.match(HEX_PAIR) ?? [];
  if (stripped.length % 2 !== 0) pairs.pop();
  return pairs.map((p) => p.toLowerCase());
}

export function bytesToHex(bytes: number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
}

export function hexToAscii(hexPairs: string[]): string {
  return hexPairs
    .map((pair) => {
      const code = parseInt(pair, 16);
      return code >= 32 && code <= 126 ? String.fromCharCode(code) : '.';
    })
    .join('');
}

export function parseBase64Payload(base64: string, direction: 'rx' | 'tx' = 'rx'): HexLogEntry {
  const binary = Buffer.from(base64, 'base64');
  const bytes = [...binary];
  const pairs = bytes.map((b) => b.toString(16).padStart(2, '0'));
  return {
    timestamp: Date.now(),
    direction,
    hex: bytesToHex(bytes),
    ascii: hexToAscii(pairs),
  };
}

export function formatLogLine(entry: HexLogEntry): string {
  const arrow = entry.direction === 'rx' ? '◀' : '▶';
  const time = new Date(entry.timestamp).toISOString().slice(11, 23);
  return `${time} ${arrow} ${entry.hex}  |${entry.ascii}|`;
}
