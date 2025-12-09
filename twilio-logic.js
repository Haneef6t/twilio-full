import { Device } from '@twilio/voice-sdk';

const callBtn = document.getElementById('callBtn');
const toInput = document.getElementById('toNumber');
const result = document.getElementById('result');

const voiceCallBtn = document.getElementById('voiceCallBtn');
const hangupBtn = document.getElementById('hangupBtn');
const voiceTo = document.getElementById('voiceTo');
const voiceStatus = document.getElementById('voiceStatus');

const backendUrl = import.meta.env.VITE_BACKEND_URL;

let device;
let activeCall;

function setStatus(text) {
  voiceStatus.textContent = text;
}

async function initVoice() {
  try {
    setStatus('Requesting token...');
    const res = await fetch(`${backendUrl}/token`);
    const data = await res.json();

    if (!data.token) {
      throw new Error(data.error || 'No token returned from server.');
    }

    device = new Device(data.token, {
      logLevel: 1, // 0-ERROR, 1-WARN, 2-INFO, 3-DEBUG, 4-TRACE
    });

    device.on('error', (error) => {
      console.error('Twilio.Device Error: ', error);
      setStatus(`Error: ${error.message}`);
    });

    // The 'ready' event is deprecated in 2.x.
    // If the Device constructor succeeds, it's ready.
    setStatus('Ready. Click "Call from browser".');

  } catch (err) {
    console.error(err);
    setStatus(err.message || String(err));
  }
}

async function callFromBrowser() {
  if (!device) return setStatus('Device not ready.');

  const to = voiceTo.value.trim();
  setStatus('Dialing...');

  const connectOptions = {};
  if (to) {
    connectOptions.params = { To: to };
  }

  try {
    activeCall = await device.connect(connectOptions);
    activeCall.on('accept', () => setStatus('Call in progress.'));
    activeCall.on('disconnect', () => setStatus('Call ended.'));
    activeCall.on('cancel', () => setStatus('Call canceled.'));
  } catch (error) {
    console.error('Error connecting call:', error);
    setStatus(`Error: ${error.message}`);
  }
}

function hangup() {
  if (device) {
    device.disconnectAll();
    setStatus('Hangup requested.');
  }
}

async function makeCall() {
  result.textContent = 'Requesting call...';
  try {
    const payload = toInput.value
      ? { to: toInput.value.trim() }
      : undefined;

    const res = await fetch(`${backendUrl}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload ? JSON.stringify(payload) : null,
    });
    const data = await res.json();
    result.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    result.textContent = err.message || String(err);
  }
}

export function setupTwilio() {
    voiceCallBtn.addEventListener('click', callFromBrowser);
    hangupBtn.addEventListener('click', hangup);
    callBtn.addEventListener('click', makeCall);

    initVoice();
}
