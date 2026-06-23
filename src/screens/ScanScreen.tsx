import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BleManager, type BleDevice } from '@/ble/manager';
import { formatLogLine, parseBase64Payload, type HexLogEntry } from '@/ble/hexParser';

const NOTIFY_CHAR = {
  serviceUuid: '0000fff0-0000-1000-8000-00805f9b34fb',
  characteristicUuid: '0000fff1-0000-1000-8000-00805f9b34fb',
};

export interface ScanScreenProps {
  manager: BleManager;
}

export function ScanScreen({ manager }: ScanScreenProps) {
  const [devices, setDevices] = useState<BleDevice[]>([]);
  const [logs, setLogs] = useState<HexLogEntry[]>([]);
  const session = manager.getSession();

  const upsertDevice = useCallback((device: BleDevice) => {
    setDevices((prev) => {
      const idx = prev.findIndex((d) => d.id === device.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = device;
        return next;
      }
      return [...prev, device].sort((a, b) => b.rssi - a.rssi);
    });
  }, []);

  const onScan = async () => {
    setDevices([]);
    await manager.startScan(upsertDevice);
  };

  const onConnect = async (device: BleDevice) => {
    await manager.stopScan();
    await manager.connect(device, NOTIFY_CHAR, (base64) => {
      setLogs((prev) => [...prev.slice(-199), parseBase64Payload(base64, 'rx')]);
    });
  };

  const onDisconnect = async () => {
    await manager.disconnect();
    setLogs([]);
  };

  const logLines = useMemo(() => logs.map(formatLogLine), [logs]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>BLE hardware</Text>
      <Text style={styles.status}>State: {session.state}</Text>
      <View style={styles.row}>
        <Pressable style={styles.button} onPress={onScan}>
          <Text style={styles.buttonText}>Scan</Text>
        </Pressable>
        <Pressable style={styles.buttonSecondary} onPress={() => manager.stopScan()}>
          <Text style={styles.buttonText}>Stop</Text>
        </Pressable>
        {session.state === 'connected' && (
          <Pressable style={styles.buttonDanger} onPress={onDisconnect}>
            <Text style={styles.buttonText}>Disconnect</Text>
          </Pressable>
        )}
      </View>
      {session.state === 'connecting' && <ActivityIndicator color="#6cf" />}
      <Text style={styles.section}>Devices</Text>
      <FlatList
        data={devices}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable style={styles.deviceRow} onPress={() => onConnect(item)}>
            <Text style={styles.deviceName}>{item.name ?? 'Unnamed'}</Text>
            <Text style={styles.deviceMeta}>{item.rssi} dBm</Text>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={styles.muted}>No devices yet — tap Scan</Text>}
      />
      <Text style={styles.section}>Hex log</Text>
      <FlatList
        data={logLines}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => <Text style={styles.logLine}>{item}</Text>}
        ListEmptyComponent={<Text style={styles.muted}>Notifications appear here after connect</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#101418' },
  title: { fontSize: 22, fontWeight: '700', color: '#e8eef7' },
  status: { color: '#8fa3bf', marginVertical: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  button: { backgroundColor: '#2b7fff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  buttonSecondary: { backgroundColor: '#3a4554', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  buttonDanger: { backgroundColor: '#c0392b', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  buttonText: { color: '#fff', fontWeight: '600' },
  section: { fontSize: 16, fontWeight: '600', color: '#c5d4e8', marginTop: 8, marginBottom: 4 },
  deviceRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: '#1e2630' },
  deviceName: { color: '#dce6f5' },
  deviceMeta: { color: '#7d91ab' },
  logLine: { fontFamily: 'monospace', fontSize: 12, color: '#9fd3ff', paddingVertical: 2 },
  muted: { color: '#5c6b7d', fontStyle: 'italic' },
});
