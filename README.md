# ble-hardware-controller

A React Native BLE lab for prototyping hardware integrations. Scan nearby peripherals, connect to a notify characteristic, and watch raw payloads roll in as formatted hex logs.

I built this as a reusable shell around **react-native-ble-plx** patterns: the UI stays thin, the manager handles session state, and the hex parser makes UART-style debugging tolerable on a phone screen.

## Features

- **Device scan** — RSSI-sorted list with tap-to-connect
- **Session management** — idle → scanning → connecting → connected
- **Hex log display** — base64 notify payloads decoded to `hex |ascii|` lines
- **Testable adapter** — swap `BleManagerAdapter` mock in Jest without a radio

## Project structure

```
src/ble/manager.ts       Session + scan/connect orchestration
src/ble/hexParser.ts     Normalize, decode, format hex logs
src/screens/ScanScreen.tsx  Scan UI + live log panel
__tests__/ble.test.ts    Parser + manager integration tests
```

## Getting started

```bash
npm install
npm test
npm run typecheck
```

For on-device BLE, add `react-native-ble-plx` and implement `BleManagerAdapter` with `BleManager` from the library. Wire `ScanScreen` into your Expo or bare React Native entry.

## Hex log format

```
12:34:56.789 ◀ de ad be ef  |....|
```

RX lines use ◀; TX would use ▶ when you add write support.

## License

MIT
