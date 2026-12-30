import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { getUserAuthToken } from '../../api';
import { onTabMessage, postToTabs } from '../../utils/crossTab';
import { SESSION_EXPIRED_EVENT } from '../../utils/session';
import { speakAlone } from '../../utils/speakAlone';
import { createRegistrationVoice } from '../admin/registrationVoice';
import { ALERT_EVENT, askForAlerts, PHRASES, takeAlert } from './alerts.js';
import { voiceOn } from './voiceChoice.js';

// The partner's own connection for spoken alerts, one for each tab. It stays when the page changes, and ends when the
// person logs out, the session ends or the dashboard is left. Any problem here only means no alert.
const FORBIDDEN_MS = 60000, MAX_WAIT_MS = 30000;
const transports = String(import.meta.env.VITE_SOCKET_TRANSPORTS || '').split(',').map((t) => t.trim()).filter(Boolean);
const clicked = () => navigator.userActivation?.hasBeenActive ?? true; // before the first click the browser blocks speech

let socket = null, account = '', users = 0, leaveTimer = 0, retryTimer = 0, tries = 0, offTabs = null, voice = null;

function hear(alert) {
  try {
    if (takeAlert(alert, 'partner') && voiceOn()) voice.handleEvent(alert, PHRASES[alert.type]);
  } catch { /* the page goes on */ }
}
const onExpired = (e) => { if (e.detail?.role === 'partner') closePartnerAlerts(); };

// Socket.IO connects again by itself after a lost connection, but not when the server said no. Then this does.
function again(ms) {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => socket?.connect(), ms);
}
async function refused(mine, message) {
  if (mine !== socket || mine.active) return;
  if (message === 'forbidden') return again(FORBIDDEN_MS); // the login is over, or its token is too old until the next request
  const wait = Math.min(MAX_WAIT_MS, 1000 * 2 ** tries);
  tries += 1;
  if (message === 'Invalid namespace') {
    const answer = await askForAlerts(import.meta.env.VITE_API_URL); // the server was started again
    if (mine !== socket) return;
    if (answer?.status === 404) return closePartnerAlerts(); // switched off
  }
  again(wait);
}

function open(id) {
  if (socket && account === id) return;
  closePartnerAlerts();
  account = id;
  voice ||= createRegistrationVoice({
    speak: (text, options) => voiceOn() && clicked() && speakAlone(text, { ...options, still: voiceOn }),
    post: postToTabs,
    isVisible: () => document.visibilityState === 'visible',
    isActivated: clicked,
  });
  offTabs = onTabMessage((message) => voice.handleTabMessage(message));
  const mine = io(`${import.meta.env.VITE_SOCKET_URL || window.location.origin}/partner-alerts`, {
    path: '/socket.io/', transports: transports.length ? transports : ['polling', 'websocket'], withCredentials: true, forceNew: true, reconnectionDelayMax: MAX_WAIT_MS,
    auth: (cb) => cb({ token: getUserAuthToken('partner'), account: id }),
  });
  socket = mine;
  mine.on('connect', () => { tries = 0; });
  mine.on(ALERT_EVENT, hear);
  mine.on('connect_error', (e) => refused(mine, e?.message));
  mine.on('disconnect', (why) => { if (why === 'io server disconnect') again(5000); });
  window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
}

export function closePartnerAlerts() {
  clearTimeout(retryTimer);
  offTabs?.();
  window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  const old = socket;
  socket = null; account = ''; offTabs = null; tries = 0;
  old?.off();
  old?.disconnect();
}

// `id` is the partner's account, and nothing while the alerts are switched off.
export function usePartnerAlerts(id) {
  useEffect(() => {
    if (!id) return undefined;
    users += 1;
    clearTimeout(leaveTimer);
    open(id);
    return () => { users -= 1; if (users <= 0) leaveTimer = setTimeout(() => users <= 0 && closePartnerAlerts(), 3000); };
  }, [id]);
}
