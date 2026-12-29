import mqtt, { type IClientOptions, type MqttClient } from 'mqtt';
import {
  MQTT_BROKER_URL,
  MQTT_CLIENT_DEFAULTS,
  MQTT_SUBSCRIBE_TOPICS,
  MQTT_TOPICS,
  generateMqttClientId,
  type BrokerConnectionState,
  type ControlCommand,
} from '../config/mqtt';

export interface MqttClientHandlers {
  onConnectionChange?: (state: BrokerConnectionState, clientId: string) => void;
  onMessage?: (topic: string, payload: string) => void;
  onError?: (error: Error) => void;
}

export class SecureSenseMqttClient {
  private client: MqttClient | null = null;
  private clientId: string;
  private connectionState: BrokerConnectionState = 'Disconnected';
  private handlers: MqttClientHandlers = {};
  private manualDisconnect = false;

  constructor(handlers: MqttClientHandlers = {}) {
    this.clientId = generateMqttClientId();
    this.handlers = handlers;
  }

  public getClientId(): string {
    return this.clientId;
  }

  public getConnectionState(): BrokerConnectionState {
    return this.connectionState;
  }

  public setHandlers(handlers: MqttClientHandlers): void {
    this.handlers = handlers;
  }

  private setConnectionState(next: BrokerConnectionState): void {
    if (this.connectionState === next) return;
    this.connectionState = next;
    this.handlers.onConnectionChange?.(next, this.clientId);
  }

  public connect(): void {
    if (this.client) {
      return;
    }

    this.manualDisconnect = false;
    this.clientId = generateMqttClientId();

    const options: IClientOptions = {
      clientId: this.clientId,
      reconnectPeriod: MQTT_CLIENT_DEFAULTS.reconnectPeriod,
      connectTimeout: MQTT_CLIENT_DEFAULTS.connectTimeout,
      keepalive: MQTT_CLIENT_DEFAULTS.keepalive,
      clean: MQTT_CLIENT_DEFAULTS.clean,
    };

    this.setConnectionState('Reconnecting');
    const client = mqtt.connect(MQTT_BROKER_URL, options);
    this.client = client;

    client.on('connect', () => {
      this.setConnectionState('Connected');
      client.subscribe([...MQTT_SUBSCRIBE_TOPICS], { qos: 0 }, (err) => {
        if (err) {
          this.handlers.onError?.(err);
        }
      });
    });

    client.on('reconnect', () => {
      if (!this.manualDisconnect) {
        this.setConnectionState('Reconnecting');
      }
    });

    client.on('offline', () => {
      if (!this.manualDisconnect) {
        this.setConnectionState('Disconnected');
      }
    });

    client.on('close', () => {
      if (this.manualDisconnect) {
        this.setConnectionState('Disconnected');
      } else if (this.connectionState === 'Connected') {
        this.setConnectionState('Disconnected');
      }
    });

    client.on('error', (err) => {
      this.handlers.onError?.(err);
    });

    client.on('message', (topic, messageBuffer) => {
      const payload = messageBuffer.toString('utf-8').trim();
      this.handlers.onMessage?.(topic, payload);
    });
  }

  public publishControl(command: ControlCommand): boolean {
    if (!this.client || !this.client.connected) {
      return false;
    }

    this.client.publish(MQTT_TOPICS.control, command, { qos: 1, retain: false }, (err) => {
      if (err) {
        this.handlers.onError?.(err);
      }
    });
    return true;
  }

  public disconnect(): void {
    if (!this.client) return;
    this.manualDisconnect = true;
    this.client.end(true);
    this.client = null;
    this.setConnectionState('Disconnected');
  }
}
