import type { CandidateRecommendation, Language } from '../types/tactical';

export type CourtDirection = 'left' | 'center' | 'right';
export type VoiceStatus = 'ready' | 'fallback-visual' | 'unsupported';

export interface CueDispatchResult {
  spoken: boolean;
  usedFallback: boolean;
  rateLimited: boolean;
  text: string;
  status: VoiceStatus;
}

type DirectionCallouts = Record<CourtDirection, string>;
type LanguageCalloutMap = Record<number, DirectionCallouts>;

const COOLDOWN_MS = 1800;

const TARGET_LANG_TAGS: Record<Language, string> = {
  en: 'en-US',
  id: 'id-ID',
  ms: 'ms-MY',
  th: 'th-TH',
};

const CONFIRMATION_CUE: Record<Language, string> = {
  en: 'Voice ready',
  id: 'Suara aktif',
  ms: 'Suara sedia',
  th: 'เสียงพร้อม',
};

/**
 * Static, closed-set 10x3x4 tactical callout dictionary (2-4 words per cue).
 * Prevents any dynamic template evaluation or XSS injection (T-11-01).
 */
const CALLOUT_DICTIONARY: Record<Language, LanguageCalloutMap> = {
  en: {
    0: { left: 'Smash left', center: 'Smash body', right: 'Smash right' },
    1: { left: 'Cross drop', center: 'Soft drop', right: 'Cross drop' },
    2: { left: 'Clear left', center: 'Deep clear', right: 'Clear right' },
    3: { left: 'Drive left', center: 'Flat drive', right: 'Drive right' },
    4: { left: 'Net left', center: 'Tight net', right: 'Net right' },
    5: { left: 'Lob left', center: 'Deep lob', right: 'Lob right' },
    6: { left: 'Push left', center: 'Quick push', right: 'Push right' },
    7: { left: 'Block left', center: 'High lift', right: 'Block right' },
    8: { left: 'Short serve T', center: 'Short serve', right: 'Short serve wide' },
    9: { left: 'Flick serve left', center: 'High serve', right: 'Flick serve right' },
  },
  id: {
    0: { left: 'Smes kiri', center: 'Smes badan', right: 'Smes kanan' },
    1: { left: 'Drop silang', center: 'Drop pelan', right: 'Drop silang' },
    2: { left: 'Lob serang kiri', center: 'Clear dalam', right: 'Lob serang kanan' },
    3: { left: 'Drive kiri', center: 'Drive datar', right: 'Drive kanan' },
    4: { left: 'Net kiri', center: 'Net tipis', right: 'Net kanan' },
    5: { left: 'Angkat kiri', center: 'Angkat dalam', right: 'Angkat kanan' },
    6: { left: 'Dorong kiri', center: 'Dorong cepat', right: 'Dorong kanan' },
    7: { left: 'Blok kiri', center: 'Angkat tinggi', right: 'Blok kanan' },
    8: { left: 'Servis pendek T', center: 'Servis pendek', right: 'Servis pendek lebar' },
    9: { left: 'Servis tinggi kiri', center: 'Servis tinggi', right: 'Servis tinggi kanan' },
  },
  ms: {
    0: { left: 'Smesy kiri', center: 'Smesy badan', right: 'Smesy kanan' },
    1: { left: 'Drop silang', center: 'Drop lembut', right: 'Drop silang' },
    2: { left: 'Clear kiri', center: 'Clear dalam', right: 'Clear kanan' },
    3: { left: 'Drive kiri', center: 'Drive rata', right: 'Drive kanan' },
    4: { left: 'Jaring kiri', center: 'Jaring ketat', right: 'Jaring kanan' },
    5: { left: 'Angkat kiri', center: 'Angkat dalam', right: 'Angkat kanan' },
    6: { left: 'Tolak kiri', center: 'Tolak pantas', right: 'Tolak kanan' },
    7: { left: 'Sekat kiri', center: 'Angkat tinggi', right: 'Sekat kanan' },
    8: { left: 'Servis pendek T', center: 'Servis pendek', right: 'Servis pendek luas' },
    9: { left: 'Servis tinggi kiri', center: 'Servis tinggi', right: 'Servis tinggi kanan' },
  },
  th: {
    0: { left: 'ตบซ้าย', center: 'ตบเข้าตัว', right: 'ตบขวา' },
    1: { left: 'หยอดซ้าย', center: 'หยอดหน้าเน็ต', right: 'หยอดขวา' },
    2: { left: 'โยนซ้าย', center: 'โยนลึก', right: 'โยนขวา' },
    3: { left: 'ดาดซ้าย', center: 'ดาดเร็ว', right: 'ดาดขวา' },
    4: { left: 'หยอดหน้าซ้าย', center: 'หยอดชิดเน็ต', right: 'หยอดหน้าขวา' },
    5: { left: 'งัดซ้าย', center: 'งัดลึก', right: 'งัดขวา' },
    6: { left: 'ผลักซ้าย', center: 'ผลักเร็ว', right: 'ผลักขวา' },
    7: { left: 'รับซ้าย', center: 'ยกสูง', right: 'รับขวา' },
    8: { left: 'เสิร์ฟสั้นซ้าย', center: 'เสิร์ฟสั้น', right: 'เสิร์ฟสั้นขวา' },
    9: { left: 'เสิร์ฟสูงซ้าย', center: 'เสิร์ฟสูง', right: 'เสิร์ฟสูงขวา' },
  },
};

export function zoneToDirection(landingZone: number): CourtDirection {
  if (!Number.isFinite(landingZone) || landingZone < 1 || landingZone > 9) {
    return 'center';
  }
  const col = (Math.trunc(landingZone) - 1) % 3;
  if (col === 0) return 'left';
  if (col === 2) return 'right';
  return 'center';
}

export function getCalloutPhrase(
  strokeCode: number,
  landingZone: number,
  language: Language
): string {
  const dict = CALLOUT_DICTIONARY[language] ?? CALLOUT_DICTIONARY.en;
  const direction = zoneToDirection(landingZone);
  const strokeEntry = dict[strokeCode] ?? dict[2];
  return strokeEntry[direction];
}

function normalizeLangTag(tag: string): string {
  return tag.trim().replace(/_/g, '-').toLowerCase();
}

export class VoiceCoach {
  private lastSpokenAt: number | null = null;
  private unlocked = false;
  private listeners = new Map<() => void, Language>();
  private voicesBound = false;

  private ensureVoicesListener(): void {
    if (this.voicesBound || typeof window === 'undefined') {
      return;
    }
    const synth = window.speechSynthesis;
    if (synth && typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', this.handleVoicesChanged);
      this.voicesBound = true;
    }
  }

  private handleVoicesChanged = (): void => {
    for (const [listener, lang] of this.listeners.entries()) {
      listenerWithStatus(listener, this.getStatus(lang));
    }
  };

  resolveVoice(language: Language): {
    voice: SpeechSynthesisVoice | null;
    status: VoiceStatus;
  } {
    if (
      typeof window === 'undefined' ||
      !window.speechSynthesis ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return { voice: null, status: 'unsupported' };
    }

    this.ensureVoicesListener();

    const voices =
      typeof window.speechSynthesis.getVoices === 'function'
        ? window.speechSynthesis.getVoices()
        : [];
    const targetNorm = normalizeLangTag(TARGET_LANG_TAGS[language]);
    const isOffline =
      typeof navigator !== 'undefined' && navigator.onLine === false;

    const candidates = isOffline
      ? voices.filter((v) => v.localService !== false)
      : voices;

    const exactMatch = candidates.find(
      (v) => normalizeLangTag(v.lang) === targetNorm
    );
    if (exactMatch) {
      return { voice: exactMatch, status: 'ready' };
    }

    const subtagMatch = candidates.find(
      (v) => normalizeLangTag(v.lang).split('-')[0] === language
    );
    if (subtagMatch) {
      return { voice: subtagMatch, status: 'ready' };
    }

    return { voice: null, status: 'fallback-visual' };
  }

  getStatus(language: Language): VoiceStatus {
    return this.resolveVoice(language).status;
  }

  subscribeStatus(
    language: Language,
    listener: (status: VoiceStatus) => void
  ): () => void {
    this.ensureVoicesListener();
    const wrapped = listener as unknown as () => void;
    this.listeners.set(wrapped, language);
    return () => {
      this.listeners.delete(wrapped);
    };
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  unlockVoice(language: Language): CueDispatchResult {
    this.unlocked = true;
    return this.speakText(CONFIRMATION_CUE[language] ?? CONFIRMATION_CUE.en, language);
  }

  testVoice(language: Language): CueDispatchResult {
    return this.unlockVoice(language);
  }

  speakRecommendation(
    candidate: Pick<CandidateRecommendation, 'stroke_code' | 'landing_zone'>,
    language: Language
  ): CueDispatchResult {
    const text = getCalloutPhrase(
      candidate.stroke_code,
      candidate.landing_zone,
      language
    );
    const now = Date.now();
    if (this.lastSpokenAt !== null && now - this.lastSpokenAt < COOLDOWN_MS) {
      return {
        spoken: false,
        usedFallback: false,
        rateLimited: true,
        text,
        status: this.getStatus(language),
      };
    }

    this.lastSpokenAt = now;
    return this.speakText(text, language);
  }

  private speakText(text: string, language: Language): CueDispatchResult {
    const { voice, status } = this.resolveVoice(language);
    if (status === 'ready' && typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = TARGET_LANG_TAGS[language];
        utterance.rate = 1.05;
        if (voice) {
          utterance.voice = voice;
        }
        window.speechSynthesis.speak(utterance);
        return {
          spoken: true,
          usedFallback: false,
          rateLimited: false,
          text,
          status: 'ready',
        };
      } catch {
        // Fall through to visual/haptic fallback if browser throws during speech dispatch
      }
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(40);
    }

    return {
      spoken: false,
      usedFallback: true,
      rateLimited: false,
      text,
      status: status === 'ready' ? 'fallback-visual' : status,
    };
  }
}

function listenerWithStatus(listener: () => void, status: VoiceStatus): void {
  (listener as unknown as (s: VoiceStatus) => void)(status);
}

export const voiceCoach = new VoiceCoach();
