import type { LanguageCode } from '../types';
import { getDict } from '../i18n';

// Comprehensive multilingual alias map covering all 6 scripts + transliterations + alternate spellings
export const CITY_ALIASES: Record<string, string[]> = {
  Tirupati: [
    'tirupati', 'tirupathi', 'thirupathi', 'tirupathy', 'tirumala', 'tpt', 'trp',
    'తిరుపతి', 'తిరుపతికి', 'తిరుపతిలో', 'తిరుమల',
    'तिरुपति', 'तिरुपती', 'तिरुपतिसे', 'तिरुमला',
    'திருப்பதி', 'திருமலை',
    'ತಿರುಪತಿ', 'ತಿರುಮಲ',
    'തിരുപ്പതി', 'തിരുമല',
  ],
  Kadapa: [
    'kadapa', 'cuddapah', 'kdp', 'kadappa', 'kadp',
    'కడప', 'కడపకు', 'కడపలో', 'కడపనుండి',
    'कडपा', 'कड़पा', 'कडप्पा',
    'கடப்பா', 'கடபா',
    'ಕಡಪ', 'ಕಡಪ್ಪ',
    'കടപ്പ',
  ],
  Bengaluru: [
    'bengaluru', 'bangalore', 'banglore', 'bengalore', 'blr', 'bng',
    'బెంగళూరు', 'బెంగళూర్', 'బెంగుళూరు', 'బెంగళూరుకు',
    'बेंगलुरु', 'बंगलौर', 'बैंगलोर', 'बेंगलूरु',
    'பெங்களூரு', 'பெங்களூர்',
    'ಬೆಂಗಳೂರು', 'ಬೆಂಗಳೂರ್',
    'ബെംഗളൂരു', 'ബാംഗ്ലൂർ', 'ബാംഗ്ലൂര്‍',
  ],
  Hyderabad: [
    'hyderabad', 'hyd', 'secunderabad', 'haiderabad', 'hydrabad',
    'హైదరాబాద్', 'హైదరాబాదు', 'హైదరాబాద్‌కు', 'సికింద్రాబాద్',
    'हैदराबाद', 'सिकंदराबाद',
    'ஹைதராபாத்',
    'ಹೈದರಾಬಾದ್',
    'ഹൈദരാബാദ്',
  ],
  Chennai: [
    'chennai', 'chenai', 'madras', 'maa', 'chn', 'koyambedu',
    'చెన్నై', 'చెన్నయ్', 'చెన్నైకి', 'చెన్నైకు',
    'चेन्नई', 'चेन्ने', 'मद्रास',
    'சென்னை',
    'ಚೆನ್ನೈ',
    'ചെന്നൈ',
  ],
  Vijayawada: [
    'vijayawada', 'bezawada', 'vja', 'vijaywada',
    'విజయవాడ', 'బెజవాడ', 'విజయవాడకు',
    'विजयवाड़ा', 'विजयवाडा',
    'விஜயவாடா',
    'ವಿಜಯವಾಡ',
    'വിജയവാഡ',
  ],
  Visakhapatnam: [
    'visakhapatnam', 'vizag', 'vishakhapatnam', 'vtz',
    'విశాఖపట్నం', 'వైజాగ్',
    'विशाखापट्टनम', 'वाइजैग',
    'விசாகப்பட்டினம்',
    'ವಿಶಾಖಪಟ್ಟಣಂ',
    'വിശാഖപട്ടണം',
  ],
  Mysuru: [
    'mysuru', 'mysore', 'myq',
    'మైసూరు', 'మైసూర్',
    'मैसूरु', 'मैसूर',
    'மைசூரு', 'மைசூர்',
    'ಮೈಸೂರು',
    'മൈസൂരു',
  ],
  Kochi: [
    'kochi', 'cochin', 'ernakulam', 'cok',
    'కొచ్చి', 'ఎర్నాకులం',
    'कोच्चि', 'कोचीन',
    'கொச்சி',
    'ಕೊಚ್ಚಿ',
    'കൊച്ചി', 'എറണാകുളം',
  ],
  Coimbatore: [
    'coimbatore', 'kovai', 'cbe',
    'కోయంబత్తూరు',
    'कोयंबटूर',
    'கோயம்புத்தூர்', 'கோவை',
    'ಕೊಯಮತ್ತೂರು',
    'കോയമ്പത്തൂർ',
  ],
  Madurai: [
    'madurai', 'mdu',
    'మదురై',
    'मदुरै',
    'மதுரை',
    'ಮದುರೈ',
    'മധുര',
  ],
  Pune: [
    'pune', 'poona', 'pnq',
    'పుణె', 'పూణె',
    'पुणे', 'पूना',
    'புனே',
    'ಪುಣೆ',
    'പൂനെ',
  ],
  Mumbai: [
    'mumbai', 'bombay', 'bom',
    'ముంబై', 'ముంబయి',
    'मुंबई', 'बम्बई',
    'மும்பை',
    'ಮುಂಬೈ',
    'മുംബൈ',
  ],
  Kurnool: [
    'kurnool', 'karnool', 'కర్నూలు', 'కర్నూల్', 'कर्नूल', 'கர்னூல்', 'ಕರ್ನೂಲು', 'കർണൂൽ',
  ],
  Nellore: [
    'nellore', 'nellur', 'నెల్లూరు', 'నెల్లూర్', 'नेल्लोर', 'நெல்லூர்', 'ನೆಲ್ಲೂರು', 'നെല്ലൂർ',
  ],
  Anantapur: [
    'anantapur', 'anantapuram', 'atp', 'అనంతపురం', 'अनंतपुर', 'அனந்தபூர்', 'ಅನಂತಪುರ', 'അനന്തപുരം',
  ],
  Chittoor: [
    'chittoor', 'chittor', 'చిత్తూరు', 'चित्तूर', 'சித்தூர்', 'ಚಿತ್ತೂರು', 'ചിറ്റൂർ',
  ],
  Guntur: [
    'guntur', 'guntoor', 'గుంటూరు', 'गुंटूर', 'குண்டூர்', 'ಗುಂಟೂರು', 'ഗുണ്ടൂർ',
  ],
};

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export interface ParsedRouteResult {
  from?: string;
  to?: string;
  missing: 'none' | 'from' | 'to' | 'both';
  matchedWords: string[];
}

export function parseRouteFromSpeech(rawText: string): ParsedRouteResult {
  const cleaned = rawText
    .toLowerCase()
    .replace(/[.,!?;:"'()\[\]{}।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return { missing: 'both', matchedWords: [] };

  // Find direct substring matches (supports Indic scripts with suffixes like తిరుపతినుండి / బెంగళూరుకు)
  const found: { city: string; index: number; token: string }[] = [];

  for (const [canonical, aliases] of Object.entries(CITY_ALIASES)) {
    let bestIdx = -1;
    let bestAlias = '';
    for (const alias of aliases) {
      const a = alias.toLowerCase();
      // For short Latin codes (<=3 chars), require word boundary to avoid false positives like 'tpt' in words
      if (/^[a-z]{1,3}$/.test(a)) {
        const re = new RegExp(`(?:^|\\s)${a}(?:$|\\s)`);
        const match = re.exec(cleaned);
        if (match) {
          const idx = match.index + (match[0].startsWith(' ') ? 1 : 0);
          if (bestIdx === -1 || idx < bestIdx) {
            bestIdx = idx;
            bestAlias = a;
          }
        }
      } else {
        const idx = cleaned.indexOf(a);
        if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) {
          bestIdx = idx;
          bestAlias = a;
        }
      }
    }
    if (bestIdx !== -1) {
      found.push({ city: canonical, index: bestIdx, token: bestAlias });
    }
  }

  // Fuzzy fallback for Latin speech-to-text typos (e.g. "thirupathi", "kadappa", "bangaloor")
  if (found.length < 2) {
    const tokens = cleaned.split(' ');
    const matchedCities = new Set(found.map((f) => f.city));
    const stopWords = new Set([
      'from', 'bus', 'want', 'book', 'need', 'ticket', 'tickets', 'please', 'travel', 'going',
      'nunchi', 'nundi', 'kavali', 'bussu', 'chahiye', 'chahie', 'se', 'ko', 'tak', 'the',
    ]);
    for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
      const word = tokens[tIdx];
      if (!/^[a-z]{5,}$/.test(word) || stopWords.has(word)) continue;
      let bestCity = '';
      let bestDist = 3;
      for (const [canonical, aliases] of Object.entries(CITY_ALIASES)) {
        if (matchedCities.has(canonical)) continue;
        for (const alias of aliases) {
          if (!/^[a-z]{5,}$/.test(alias)) continue;
          const dist = levenshtein(word, alias);
          if (dist < bestDist) {
            bestDist = dist;
            bestCity = canonical;
          }
        }
      }
      if (bestCity) {
        matchedCities.add(bestCity);
        found.push({ city: bestCity, index: cleaned.indexOf(word), token: word });
      }
    }
  }

  found.sort((a, b) => a.index - b.index);

  if (found.length >= 2) {
    let first = found[0];
    let second = found[1];

    // Check explicit English reversed phrasing: "to Bengaluru from Tirupati"
    const toMatch = /\bto\s+/.exec(cleaned);
    const fromMatch = /\bfrom\s+/.exec(cleaned);
    if (toMatch && fromMatch && toMatch.index < fromMatch.index) {
      [first, second] = [second, first];
    }

    // Check Telugu/Hindi/Tamil/Kannada/Malayalam "FROM" marker immediately after the second city
    const afterFirst = cleaned.slice(first.index + first.token.length, first.index + first.token.length + 14);
    const afterSecond = cleaned.slice(second.index + second.token.length, second.index + second.token.length + 14);
    const fromPostpositions = /(నుండి|నుంచి|nunchi|nundi|\bse\b|से|இருந்து|ಇಂದ|നിന്ന്)/;
    if (fromPostpositions.test(afterSecond) && !fromPostpositions.test(afterFirst)) {
      [first, second] = [second, first];
    }

    return {
      from: first.city,
      to: second.city,
      missing: 'none',
      matchedWords: [first.token, second.token],
    };
  }

  if (found.length === 1) {
    const only = found[0];
    const before = cleaned.slice(Math.max(0, only.index - 10), only.index);
    const after = cleaned.slice(only.index + only.token.length, only.index + only.token.length + 12);
    const isDest = /(\bto\b|\bki\b|\bku\b|\bko\b|\btak\b|కు|కి|को|तक|க்கு|ಗೆ|ലേക്ക്)/.test(before + ' ' + after);
    return isDest
      ? { to: only.city, missing: 'from', matchedWords: [only.token] }
      : { from: only.city, missing: 'to', matchedWords: [only.token] };
  }

  return { missing: 'both', matchedWords: [] };
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export type VoiceErrorCode =
  | 'unsupported'
  | 'permission-denied'
  | 'no-mic'
  | 'no-speech'
  | 'network'
  | 'timeout'
  | 'aborted'
  | 'unknown';

export interface VoiceErrorInfo {
  code: VoiceErrorCode;
  message: string;
}

interface RecognitionEventResult {
  isFinal?: boolean;
  0: { transcript: string };
}

interface RecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<RecognitionEventResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function listenForSpeech(
  lang: LanguageCode,
  callbacks: {
    onStart?: () => void;
    onInterim?: (text: string) => void;
    onFinal: (text: string) => void;
    onError: (err: VoiceErrorInfo) => void;
    onEnd: () => void;
  }
): () => void {
  const w = window as unknown as {
    SpeechRecognition?: new () => RecognitionInstance;
    webkitSpeechRecognition?: new () => RecognitionInstance;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;

  if (!Ctor) {
    callbacks.onError({
      code: 'unsupported',
      message: getDict(lang).home.voiceNotSupported + ' Try Chrome, Edge, or Safari over HTTPS, or type your route manually below.',
    });
    callbacks.onEnd();
    return () => {};
  }

  let settled = false;
  let finalText = '';
  let lastInterim = '';
  const recognition = new Ctor();
  recognition.lang = getDict(lang).speechLocale;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 3;

  const timer = window.setTimeout(() => {
    if (!settled) {
      settled = true;
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
      if (lastInterim.trim()) {
        callbacks.onFinal(lastInterim.trim());
      } else {
        callbacks.onError({
          code: 'timeout',
          message: 'Listening timed out with no speech detected. Tap Retry and speak clearly into your microphone.',
        });
      }
    }
  }, 12000);

  recognition.onstart = () => {
    callbacks.onStart?.();
  };

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex || 0; i < event.results.length; i++) {
      const res = event.results[i];
      const chunk = res?.[0]?.transcript || '';
      if (res.isFinal) {
        finalText += (finalText ? ' ' : '') + chunk.trim();
      } else {
        interim += chunk;
      }
    }
    if (interim.trim()) {
      lastInterim = interim.trim();
      callbacks.onInterim?.(lastInterim);
    }
    if (finalText.trim()) {
      settled = true;
      window.clearTimeout(timer);
      callbacks.onFinal(finalText.trim());
    }
  };

  recognition.onerror = (event) => {
    settled = true;
    window.clearTimeout(timer);
    const code = event.error || 'unknown';
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      callbacks.onError({
        code: 'permission-denied',
        message: 'Microphone access was blocked by your browser or embedded preview frame. Allow microphone permission in your browser address bar, or open the app URL in a standalone HTTPS tab to test live voice capture.',
      });
    } else if (code === 'audio-capture') {
      callbacks.onError({
        code: 'no-mic',
        message: 'No working microphone was found on this device. Connect a mic or type your route below.',
      });
    } else if (code === 'no-speech') {
      callbacks.onError({
        code: 'no-speech',
        message: 'No speech was heard. Tap Retry and say a route such as "Tirupati to Bengaluru".',
      });
    } else if (code === 'network') {
      callbacks.onError({
        code: 'network',
        message: 'Speech recognition requires an active internet connection for your browser speech service.',
      });
    } else if (code === 'aborted') {
      callbacks.onError({
        code: 'aborted',
        message: 'Listening stopped before a route was captured.',
      });
    } else {
      callbacks.onError({
        code: 'unknown',
        message: `Voice recognition error (${code}). Please retry or type your route manually.`,
      });
    }
  };

  recognition.onend = () => {
    window.clearTimeout(timer);
    if (!settled && lastInterim.trim()) {
      settled = true;
      callbacks.onFinal(lastInterim.trim());
    }
    callbacks.onEnd();
  };

  try {
    // Request explicit mic permission when supported so user gets clear permission prompt/error
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          stream.getTracks().forEach((t) => t.stop());
          try {
            recognition.start();
          } catch {
            settled = true;
            window.clearTimeout(timer);
            callbacks.onError({
              code: 'unknown',
              message: 'Could not start speech recognition. Please retry or type your route.',
            });
            callbacks.onEnd();
          }
        })
        .catch(() => {
          settled = true;
          window.clearTimeout(timer);
          callbacks.onError({
            code: 'permission-denied',
            message: 'Microphone permission was denied or blocked inside this preview frame. Allow microphone access in browser settings or open the app in its own HTTPS tab.',
          });
          callbacks.onEnd();
        });
    } else {
      recognition.start();
    }
  } catch {
    settled = true;
    window.clearTimeout(timer);
    callbacks.onError({
      code: 'unknown',
      message: 'Could not access browser speech recognition. You can type your route below.',
    });
    callbacks.onEnd();
  }

  return () => {
    window.clearTimeout(timer);
    try {
      recognition.stop();
    } catch {
      // Ignore already stopped
    }
  };
}

export function speakText(text: string, lang: LanguageCode): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const locale = getDict(lang).speechLocale;
    utter.lang = locale;
    utter.rate = 0.94;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(lang));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful no-op if browser blocks autoplay TTS
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
