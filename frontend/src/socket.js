import { io } from 'socket.io-client';
import { getToken } from './api';

// One Socket.IO connection per browser session, authenticated with the JWT.
export function connectSocket() {
  return io({ auth: { token: getToken() } });
}
