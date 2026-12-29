export type ControlCommand = 'ON' | 'OFF';
export type SecurityStatus = 'AMAN' | 'BAHAYA';
export type BrokerConnectionState = 'Connected' | 'Disconnected' | 'Reconnecting';

export const DEVICE_ID = 'esp32-node01';
export const NODE_LABEL = 'NODE-01';

export const MQTT_BROKER_URL = 'wss://broker.hivemq.com:8884/mqtt';

export const MQTT_TOPICS = {
  control: `securesense/${DEVICE_ID}/control`,
  status: `securesense/${DEVICE_ID}/status`,
  telemetry: `securesense/${DEVICE_ID}/telemetry`,
} as const;

export const MQTT_SUBSCRIBE_TOPICS: readonly string[] = [
  MQTT_TOPICS.status,
  MQTT_TOPICS.telemetry,
];

export function generateMqttClientId(prefix = 'securesense-web'): string {
  const randomSuffix = Math.random().toString(16).substring(2, 10);
  return `${prefix}-${randomSuffix}`;
}

export const MQTT_CLIENT_DEFAULTS = {
  reconnectPeriod: 3000,
  connectTimeout: 10000,
  keepalive: 30,
  clean: true,
} as const;
