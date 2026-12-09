window.createMeadowAudio = function createMeadowAudio(button) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !button) return;
  const scriptUrl = new URL('meadow-audio-data.js', document.baseURI);
  const buffers = new Map();
  const lastVisits = new Map();
  const baseMusicGain = 0.29;
  const callGain = {Chicken: 0.25, Duck: 0.22, Goose: 0.21, Quail: 0.24, Parrot: 0.20, Myna: 0.25};
  let context, musicBus, birdBus, music, playingCall;
  let enabled = false;
  let visible = false;
  let currentStop = null;
  let cueTimeout = 0;
  let stopTimeout = 0;
  let ready;

  function loadTracks() {
    if (window.MEADOW_AUDIO_DATA) return Promise.resolve(window.MEADOW_AUDIO_DATA);
    const embedded = document.getElementById('meadow-audio-embedded');
    if (embedded) return Promise.resolve(JSON.parse(embedded.textContent));
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = scriptUrl;
      script.onload = () => resolve(window.MEADOW_AUDIO_DATA);
      script.onerror = () => {
        script.remove();
        reject(new Error('Meadow sound could not load.'));
      };
      document.head.append(script);
    });
  }

  function canPlay() {
    return enabled && visible && !document.hidden && context?.state === 'running';
  }

  function syncMusic() {
    if (!context) return;
    clearTimeout(stopTimeout);
    const audible = canPlay();
    const time = context.currentTime;
    musicBus.gain.setTargetAtTime(audible ? baseMusicGain : 0, time, 0.12);
    birdBus.gain.setTargetAtTime(audible ? 1 : 0, time, 0.06);
    if (audible && !music && buffers.has('music')) {
      music = context.createBufferSource();
      music.buffer = buffers.get('music');
      music.loop = true;
      music.connect(musicBus);
      music.start();
    }
    if (!audible) {
      clearTimeout(cueTimeout);
      stopTimeout = setTimeout(() => {
        if (canPlay()) return;
        music?.stop();
        music?.disconnect();
        music = null;
        stopCall();
      }, 430);
    }
  }

  function stopCall() {
    if (!playingCall) return;
    const {source, volume} = playingCall;
    playingCall = null;
    const time = context.currentTime;
    volume.gain.setTargetAtTime(0, time, 0.055);
    source.stop(time + 0.23);
  }

  function scheduleCall() {
    clearTimeout(cueTimeout);
    if (!currentStop || !canPlay()) return;
    const {id, group, side} = currentStop;
    if (performance.now() - (lastVisits.get(id) ?? -Infinity) < 6500) return;
    const recording = buffers.get(group);
    if (!recording) return;
    cueTimeout = setTimeout(() => {
      if (!canPlay() || currentStop?.id !== id) return;
      stopCall();
      lastVisits.set(id, performance.now());
      const source = context.createBufferSource();
      const volume = context.createGain();
      source.buffer = recording;
      source.connect(volume);
      const pan = context.createStereoPanner?.();
      if (pan) {
        pan.pan.value = side * 0.37;
        volume.connect(pan).connect(birdBus);
      } else {
        volume.connect(birdBus);
      }
      volume.gain.value = callGain[group] ?? 0.22;
      const time = context.currentTime;
      musicBus.gain.setTargetAtTime(baseMusicGain * 0.74, time, 0.09);
      playingCall = {source, volume};
      source.onended = () => {
        source.disconnect();
        volume.disconnect();
        pan?.disconnect();
        if (playingCall?.source === source) playingCall = null;
        if (!playingCall && canPlay()) {
          musicBus.gain.setTargetAtTime(baseMusicGain, context.currentTime, 0.18);
        }
      };
      source.start(time);
    }, 310);
  }

  function openAudio() {
    if (!context) {
      context = new Audio();
      musicBus = context.createGain();
      birdBus = context.createGain();
      musicBus.gain.value = birdBus.gain.value = 0;
      musicBus.connect(context.destination);
      birdBus.connect(context.destination);
    }
    ready ??= loadTracks().then(tracks => Promise.allSettled(Object.entries(tracks).map(async ([name, encoded]) => {
      const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
      buffers.set(name, await context.decodeAudioData(bytes.buffer));
    }))).catch(error => {
      ready = undefined;
      throw error;
    });
    return Promise.all([context.resume(), ready]);
  }

  function reportState() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Mute meadow sound' : 'Turn on meadow sound';
  }

  button.hidden = false;
  button.addEventListener('click', async () => {
    if (enabled) {
      enabled = false;
      reportState();
      syncMusic();
      return;
    }
    try {
      enabled = true;
      reportState();
      await openAudio();
      syncMusic();
      scheduleCall();
    } catch {
      enabled = false;
      reportState();
    }
  });
  document.addEventListener('visibilitychange', () => {
    syncMusic();
    scheduleCall();
  });
  return {
    setVisible(value) {
      if (value === visible) return;
      visible = value;
      syncMusic();
      scheduleCall();
    },
    setStop(stop) {
      currentStop = stop;
      stopCall();
      scheduleCall();
    },
  };
};
