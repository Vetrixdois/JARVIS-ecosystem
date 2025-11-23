import { useEffect } from 'react';
import socketService from '../services/socket.service';

export function useRealtime(event, callback) {
  useEffect(() => {
    socketService.on(event, callback);
    
    return () => {
      socketService.off(event, callback);
    };
  }, [event, callback]);
}