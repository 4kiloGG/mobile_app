// AudioCache.ts - MMKV utility for audio playback state

import AsyncStorage from '@react-native-async-storage/async-storage';

export type AudioState = {
  audioUrl: string;
  position: number;
  speed: number;
  isPlaying: boolean;
};

const AUDIO_STATE_PREFIX = 'audio_state_';


export async function setAudioState(audioUrl: string, state: AudioState): Promise<void> {
  await AsyncStorage.setItem(AUDIO_STATE_PREFIX + audioUrl, JSON.stringify(state));
}

export async function getAudioState(audioUrl: string): Promise<AudioState | null> {
  const raw = await AsyncStorage.getItem(AUDIO_STATE_PREFIX + audioUrl);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}