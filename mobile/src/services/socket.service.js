import { io } from 'socket.io-client';

// ⚠️ IMPORTANTE: Trocar pelo seu IP local
const SOCKET_URL = 'http://192.168.15.12:3000'; // Ex: http://192.168.1.100:3000

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
  }

  connect(userId) {
    if (this.socket?.connected) return;

    this.socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true
    });

    this.socket.on('connect', () => {
      console.log('✅ Socket conectado (Mobile)');
      this.socket.emit('authenticate', userId);
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Socket desconectado (Mobile)');
    });

    // Eventos de sincronização
    this.socket.on('device_updated', (data) => {
      this.emit('device_updated', data);
    });

    this.socket.on('mode_activated', (data) => {
      this.emit('mode_activated', data);
    });

    this.socket.on('pattern_detected', (data) => {
      this.emit('pattern_detected', data);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => callback(data));
    }
  }
}

export default new SocketService();