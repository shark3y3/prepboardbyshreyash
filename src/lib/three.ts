import type { ThreeDEffectsPreference } from '../types';

export interface DeviceCapabilities {
  webgl: boolean;
  lowEnd: boolean;
  saveData: boolean;
  touch: boolean;
}

export function detectDeviceCapabilities(
  input: {
    webgl?: boolean;
    hardwareConcurrency?: number;
    deviceMemory?: number;
    saveData?: boolean;
    maxTouchPoints?: number;
  } = {},
): DeviceCapabilities {
  const webgl =
    input.webgl ??
    (() => {
      try {
        const canvas = document.createElement('canvas');
        return Boolean(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
      } catch {
        return false;
      }
    })();
  const hardwareConcurrency = input.hardwareConcurrency ?? navigator.hardwareConcurrency ?? 8;
  const deviceMemory = input.deviceMemory ?? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return {
    webgl,
    lowEnd: hardwareConcurrency <= 4 || deviceMemory <= 4,
    saveData:
      input.saveData ??
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ??
      false,
    touch: (input.maxTouchPoints ?? navigator.maxTouchPoints ?? 0) > 0,
  };
}

export function selectThreeMode(
  preference: ThreeDEffectsPreference,
  capabilities: DeviceCapabilities,
): 'full' | 'reduced' | 'fallback' {
  if (preference === 'off' || !capabilities.webgl || capabilities.saveData) return 'fallback';
  if (preference === 'reduced' || capabilities.lowEnd || capabilities.touch) return 'reduced';
  return 'full';
}

export function topicBlockHeight(solved: number, total: number): number {
  if (total <= 0 || solved <= 0) return 0.12;
  return Math.max(0.12, Math.min(3, (solved / total) * 3));
}

export type TopicColourLevel = 'not-started' | 'weak' | 'building' | 'strong';

export function topicColourToken(level: TopicColourLevel): string {
  return {
    'not-started': 'var(--border)',
    weak: 'var(--hard)',
    building: 'var(--medium)',
    strong: 'var(--easy)',
  }[level];
}
