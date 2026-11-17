import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCalloutPhrase,
  VoiceCoach,
  zoneToDirection,
} from './voiceCoach';
import type { Language } from '../types/tactical';

class MockSpeechSynthesisUtterance {
  text: string;
  lang = '';
  rate = 1;
  voice: SpeechSynthesisVoice | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

function makeVoice(
  lang: string,
  localService = true,
  name = `Voice-${lang}`
): SpeechSynthesisVoice {
  return {
    lang,
    localService,
    name,
    voiceURI: name,
    default: false,
  } as SpeechSynthesisVoice;
}

describe('voiceCoach', () => {
  const originalSpeechSynthesis = window.speechSynthesis;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;
  const originalVibrate = navigator.vibrate;
  const originalOnLine = Object.getOwnPropertyDescriptor(
    Navigator.prototype,
    'onLine'
  );

  let mockCancel: ReturnType<typeof vi.fn>;
  let mockSpeak: ReturnType<typeof vi.fn>;
  let mockGetVoices: ReturnType<typeof vi.fn>;
  let mockVibrate: ReturnType<typeof vi.fn>;
  let listeners: Record<string, Array<() => void>>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-17T06:00:00Z'));

    listeners = {};
    mockCancel = vi.fn();
    mockSpeak = vi.fn();
    mockGetVoices = vi.fn(() => [
      makeVoice('en-US', true),
      makeVoice('id_ID', true),
      makeVoice('ms_MY', true),
      makeVoice('th-TH', true),
    ]);
    mockVibrate = vi.fn(() => true);

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: {
        cancel: mockCancel,
        speak: mockSpeak,
        getVoices: mockGetVoices,
        addEventListener: vi.fn((event: string, cb: () => void) => {
          listeners[event] = listeners[event] ?? [];
          listeners[event].push(cb);
        }),
        removeEventListener: vi.fn((event: string, cb: () => void) => {
          listeners[event] = (listeners[event] ?? []).filter((fn) => fn !== cb);
        }),
      },
    });

    globalThis.SpeechSynthesisUtterance =
      MockSpeechSynthesisUtterance as unknown as typeof SpeechSynthesisUtterance;

    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      writable: true,
      value: mockVibrate,
    });

    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: originalSpeechSynthesis,
    });
    globalThis.SpeechSynthesisUtterance = originalUtterance;
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      writable: true,
      value: originalVibrate,
    });
    if (originalOnLine) {
      Object.defineProperty(Navigator.prototype, 'onLine', originalOnLine);
    }
  });

  it('maps all 10 stroke codes and 3 directions into 2-4 word callouts across EN, ID, MS, TH', () => {
    expect(zoneToDirection(1)).toBe('left');
    expect(zoneToDirection(5)).toBe('center');
    expect(zoneToDirection(9)).toBe('right');
    expect(zoneToDirection(10)).toBe('center');
    expect(zoneToDirection(0)).toBe('center');

    const languages: Language[] = ['en', 'id', 'ms', 'th'];
    for (const lang of languages) {
      for (let stroke = 0; stroke <= 9; stroke += 1) {
        for (const zone of [1, 5, 9]) {
          const phrase = getCalloutPhrase(stroke, zone, lang);
          expect(phrase.length).toBeGreaterThan(0);
          if (lang !== 'th') {
            const words = phrase.trim().split(/\s+/);
            expect(words.length).toBeGreaterThanOrEqual(2);
            expect(words.length).toBeLessThanOrEqual(4);
          }
        }
      }
    }

    expect(getCalloutPhrase(1, 1, 'en')).toBe('Cross drop');
    expect(getCalloutPhrase(1, 3, 'id')).toBe('Drop silang');
    expect(getCalloutPhrase(99, 10, 'en').length).toBeGreaterThan(0);
  });

  it('normalizes underscore BCP-47 tags (id_ID, ms_MY) and updates status on voiceschanged', () => {
    mockGetVoices.mockReturnValueOnce([]);
    const coach = new VoiceCoach();
    expect(coach.getStatus('id')).toBe('fallback-visual');

    const statusListener = vi.fn();
    const unsubscribe = coach.subscribeStatus('id', statusListener);

    mockGetVoices.mockReturnValue([makeVoice('id_ID', true)]);
    for (const cb of listeners['voiceschanged'] ?? []) {
      cb();
    }

    expect(statusListener).toHaveBeenCalledWith('ready');
    expect(coach.getStatus('id')).toBe('ready');
    expect(coach.resolveVoice('id').voice?.lang).toBe('id_ID');
    unsubscribe();
  });

  it('unlocks iOS audio synchronously and flushes stale speech queue via cancel()', () => {
    const coach = new VoiceCoach();
    const unlockResult = coach.unlockVoice('en');

    expect(unlockResult.spoken).toBe(true);
    expect(unlockResult.usedFallback).toBe(false);
    expect(mockCancel).toHaveBeenCalledTimes(1);
    expect(mockSpeak).toHaveBeenCalledTimes(1);

    const recResult = coach.speakRecommendation(
      { stroke_code: 0, landing_zone: 3 },
      'en'
    );
    expect(recResult.spoken).toBe(true);
    expect(mockCancel).toHaveBeenCalledTimes(2);
    expect(mockSpeak).toHaveBeenCalledTimes(2);
    expect(mockCancel.mock.invocationCallOrder[1]).toBeLessThan(
      mockSpeak.mock.invocationCallOrder[1]
    );
  });

  it('enforces 1.8s rate-limit cooldown on speakRecommendation while testVoice bypasses cooldown', () => {
    const coach = new VoiceCoach();

    const first = coach.speakRecommendation(
      { stroke_code: 0, landing_zone: 1 },
      'en'
    );
    expect(first.spoken).toBe(true);
    expect(first.rateLimited).toBe(false);

    vi.advanceTimersByTime(900);
    const second = coach.speakRecommendation(
      { stroke_code: 1, landing_zone: 9 },
      'en'
    );
    expect(second.spoken).toBe(false);
    expect(second.rateLimited).toBe(true);
    expect(mockSpeak).toHaveBeenCalledTimes(1);

    // testVoice bypasses cooldown
    const manual = coach.testVoice('en');
    expect(manual.spoken).toBe(true);
    expect(mockSpeak).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(900);
    const third = coach.speakRecommendation(
      { stroke_code: 2, landing_zone: 5 },
      'en'
    );
    expect(third.spoken).toBe(true);
    expect(third.rateLimited).toBe(false);
    expect(mockSpeak).toHaveBeenCalledTimes(3);
  });

  it('falls back to visual + navigator.vibrate(40) when speechSynthesis is missing or offline voice is unavailable', () => {
    // Case 1: Offline with only cloud (localService === false) voice
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => false,
    });
    mockGetVoices.mockReturnValue([makeVoice('id-ID', false)]);

    const offlineCoach = new VoiceCoach();
    const offlineResult = offlineCoach.speakRecommendation(
      { stroke_code: 1, landing_zone: 1 },
      'id'
    );
    expect(offlineResult.spoken).toBe(false);
    expect(offlineResult.usedFallback).toBe(true);
    expect(offlineResult.status).toBe('fallback-visual');
    expect(mockVibrate).toHaveBeenCalledWith(40);
    expect(mockSpeak).not.toHaveBeenCalled();

    // Case 2: window.speechSynthesis completely absent
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    const unsupportedCoach = new VoiceCoach();
    const unsupportedResult = unsupportedCoach.testVoice('en');
    expect(unsupportedResult.spoken).toBe(false);
    expect(unsupportedResult.usedFallback).toBe(true);
    expect(unsupportedResult.status).toBe('unsupported');
    expect(mockVibrate).toHaveBeenCalledTimes(2);
  });
});
