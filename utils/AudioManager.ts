import { Audio } from 'expo-av';
import { setAudioState, getAudioState, AudioState } from './AudioCache';

let currentSound: Audio.Sound | null = null;
let currentAudioUrl: string | null = null;
let currentPlaybackRate: number = 1.0;
let currentOnPlaybackUpdate: ((status: any) => void) | null = null;

export async function playAudio(uri: string, onPlaybackUpdate: (status: any) => void, playbackRate: number = 1.0) {
  // Stop and unload any previous sound
  if (currentSound) {
    try { await currentSound.stopAsync(); } catch {}
    try { await currentSound.unloadAsync(); } catch {}
    currentSound = null;
    currentOnPlaybackUpdate = null;
    currentAudioUrl = null;
  }
  const { sound } = await Audio.Sound.createAsync({ uri }, {}, onPlaybackUpdate);
  currentSound = sound;
  currentOnPlaybackUpdate = onPlaybackUpdate;
  currentAudioUrl = uri;
  currentPlaybackRate = playbackRate;
  await sound.setRateAsync(playbackRate, true);
  await sound.playAsync();
  // Save initial state to cache
  setAudioState(uri, {
    audioUrl: uri,
    position: 0,
    speed: playbackRate,
    isPlaying: true,
  });
  return sound;
}

export async function pauseAudio() {
  if (currentSound && currentAudioUrl) {
    await currentSound.pauseAsync().catch(() => {});
    const status = await currentSound.getStatusAsync();
    if ('isLoaded' in status && status.isLoaded) {
      setAudioState(currentAudioUrl, {
        audioUrl: currentAudioUrl,
        position: status.positionMillis,
        speed: currentPlaybackRate,
        isPlaying: false,
      });
    }
  }
}

export async function resumeAudio() {
  if (currentSound && currentAudioUrl) {
    await currentSound.playAsync().catch(() => {});
    const status = await currentSound.getStatusAsync();
    if ('isLoaded' in status && status.isLoaded) {
      setAudioState(currentAudioUrl, {
        audioUrl: currentAudioUrl,
        position: status.positionMillis,
        speed: currentPlaybackRate,
        isPlaying: true,
      });
    }
  }
}

export async function stopAudio() {
  if (currentSound && currentAudioUrl) {
    try { await currentSound.stopAsync(); } catch {}
    try { await currentSound.unloadAsync(); } catch {}
    setAudioState(currentAudioUrl, {
      audioUrl: currentAudioUrl,
      position: 0,
      speed: currentPlaybackRate,
      isPlaying: false,
    });
    currentSound = null;
    currentOnPlaybackUpdate = null;
    currentAudioUrl = null;
  }
}

export function getCurrentSound() {
  return currentSound;
}

export function getCurrentOnPlaybackUpdate() {
  return currentOnPlaybackUpdate;
  
}

export function getCurrentAudioUrl() {
  return currentAudioUrl;
}
