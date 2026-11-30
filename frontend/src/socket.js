import { io } from 'socket.io-client';
import { getToken, API_URL } from './api';

// One Socket.IO connection per browser session, authenticated with the JWT.
export function connectSocket() {
  return io(API_URL || undefined, { auth: { token: getToken() } });
}
