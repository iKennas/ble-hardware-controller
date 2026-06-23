export interface BleDevice {
  id: string;
  name: string | null;
  rssi: number;
}

export interface BleCharacteristic {
  serviceUuid: string;
  characteristicUuid: string;
}

export interface BleManagerAdapter {
  startScan(onDevice: (device: BleDevice) => void): Promise<void>;
  stopScan(): Promise<void>;
  connect(deviceId: string): Promise<void>;
  disconnect(deviceId: string): Promise<void>;
  monitorCharacteristic(
    deviceId: string,
    characteristic: BleCharacteristic,
    onData: (base64: string) => void
  ): Promise<() => void>;
}

export type ConnectionState = 'idle' | 'scanning' | 'connecting' | 'connected' | 'error';

export interface BleSession {
  deviceId: string | null;
  state: ConnectionState;
  lastError: string | null;
}

export class BleManager {
  private session: BleSession = { deviceId: null, state: 'idle', lastError: null };
  private unsubscribe: (() => void) | null = null;

  constructor(private readonly adapter: BleManagerAdapter) {}

  getSession(): BleSession {
    return { ...this.session };
  }

  async startScan(onDevice: (device: BleDevice) => void): Promise<void> {
    this.session = { deviceId: null, state: 'scanning', lastError: null };
    await this.adapter.startScan(onDevice);
  }

  async stopScan(): Promise<void> {
    await this.adapter.stopScan();
    if (this.session.state === 'scanning') {
      this.session = { ...this.session, state: 'idle' };
    }
  }

  async connect(device: BleDevice, characteristic: BleCharacteristic, onData: (base64: string) => void): Promise<void> {
    this.session = { deviceId: device.id, state: 'connecting', lastError: null };
    try {
      await this.adapter.connect(device.id);
      this.unsubscribe?.();
      this.unsubscribe = await this.adapter.monitorCharacteristic(device.id, characteristic, onData);
      this.session = { deviceId: device.id, state: 'connected', lastError: null };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection failed';
      this.session = { deviceId: device.id, state: 'error', lastError: message };
      throw err;
    }
  }

  async disconnect(): Promise<void> {
    const { deviceId } = this.session;
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (deviceId) await this.adapter.disconnect(deviceId);
    this.session = { deviceId: null, state: 'idle', lastError: null };
  }
}
