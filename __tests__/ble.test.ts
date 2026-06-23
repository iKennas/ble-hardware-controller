import {
  bytesToHex,
  formatLogLine,
  hexToAscii,
  normalizeHexInput,
  parseBase64Payload,
} from '../src/ble/hexParser';
import { BleManager, type BleDevice, type BleManagerAdapter } from '../src/ble/manager';

describe('hex parser', () => {
  it('normalizes spaced and compact hex', () => {
    expect(normalizeHexInput('DE AD BE EF')).toEqual(['de', 'ad', 'be', 'ef']);
    expect(normalizeHexInput('deadbeef')).toEqual(['de', 'ad', 'be', 'ef']);
  });

  it('renders ascii preview for printable bytes', () => {
    const pairs = normalizeHexInput('48 65 6c 6c 6f');
    expect(hexToAscii(pairs)).toBe('Hello');
  });

  it('parses base64 BLE payloads into log lines', () => {
    const entry = parseBase64Payload(Buffer.from([0x01, 0x02, 0x41]).toString('base64'));
    expect(entry.hex).toBe(bytesToHex([0x01, 0x02, 0x41]));
    expect(formatLogLine(entry)).toMatch(/◀ 01 02 41/);
  });
});

describe('ble manager', () => {
  const devices: BleDevice[] = [
    { id: 'aa:bb', name: 'Sensor', rssi: -55 },
    { id: 'cc:dd', name: 'Relay', rssi: -72 },
  ];

  const adapter: BleManagerAdapter = {
    async startScan(onDevice) {
      devices.forEach(onDevice);
    },
    async stopScan() {},
    async connect(deviceId) {
      if (!devices.some((d) => d.id === deviceId)) throw new Error('not found');
    },
    async disconnect() {},
    async monitorCharacteristic(_deviceId, _char, onData) {
      onData(Buffer.from([0x10, 0x20]).toString('base64'));
      return () => {};
    },
  };

  it('scans and connects to a device', async () => {
    const manager = new BleManager(adapter);
    const found: BleDevice[] = [];
    await manager.startScan((d) => found.push(d));
    expect(found).toHaveLength(2);
    await manager.connect(found[0], {
      serviceUuid: 'svc',
      characteristicUuid: 'chr',
    }, () => {});
    expect(manager.getSession().state).toBe('connected');
    await manager.disconnect();
    expect(manager.getSession().state).toBe('idle');
  });
});
