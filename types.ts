
export enum VoiceModel {
  KORE = 'Kore',
  PUCK = 'Puck',
  CHARON = 'Charon',
  FENRIR = 'Fenrir',
  ZEPHYR = 'Zephyr'
}

export interface VoicePreset {
  id: string;
  name: string;
  description: string;
  gender: 'male' | 'female';
  style: string;
  baseVoice: VoiceModel;
  promptPrefix: string;
}

export interface TTSState {
  text: string;
  presetId: string;
  isLoading: boolean;
  error: string | null;
  audioBuffer: AudioBuffer | null;
}
