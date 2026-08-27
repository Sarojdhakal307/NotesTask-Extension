const ALERT_DURATION_MS = 10_000;

let activeAudio: HTMLAudioElement | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;

function stopAlert(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
}

chrome.runtime.onMessage.addListener((message: { type?: string; volume?: number }) => {
  if (message.type !== 'play-alert-sound') return;
  stopAlert();
  const audio = new Audio(chrome.runtime.getURL('sounds/alert.wav'));
  audio.loop = true;
  audio.volume = typeof message.volume === 'number' ? message.volume : 1;
  activeAudio = audio;
  void audio.play().catch((error) => console.error('SarojNotes could not play alert sound:', error));
  stopTimer = setTimeout(stopAlert, ALERT_DURATION_MS);
});
