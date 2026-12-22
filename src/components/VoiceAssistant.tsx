import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, RotateCcw, X, Check, AlertTriangle, ArrowRight } from 'lucide-react';
import { CITIES, cityLabel } from '../data/catalog';
import { getDict } from '../i18n';
import type { LanguageCode } from '../types';
import {
  isSpeechRecognitionSupported,
  listenForSpeech,
  parseRouteFromSpeech,
  speakText,
  type VoiceErrorInfo,
} from '../utils/voice';

interface VoiceAssistantProps {
  open: boolean;
  lang: LanguageCode;
  currentFrom: string;
  currentTo: string;
  onClose: () => void;
  onConfirmRoute: (from: string, to: string, autoSearch?: boolean) => void;
}

const EXAMPLES: Record<LanguageCode, string[]> = {
  en: ['Book a bus from Tirupati to Bengaluru', 'Bus from Kadapa to Chennai', 'Bengaluru to Hyderabad'],
  te: ['తిరుపతి నుండి బెంగళూరుకు బస్సు కావాలి', 'తిరుపతి నుండి కడపకు బస్సు కావాలి', 'Tirupati nunchi Bengaluru ki bus kavali'],
  hi: ['तिरुपति से बेंगलुरु बस चाहिए', 'तिरुपति से चेन्नई बस चाहिए', 'Kadapa se Chennai bus'],
  ta: ['திருப்பதியிலிருந்து பெங்களூரு செல்ல வேண்டும்', 'Tirupati to Chennai'],
  kn: ['ತಿರುಪತಿಯಿಂದ ಬೆಂಗಳೂರಿಗೆ ಬಸ್ ಬೇಕು', 'Bengaluru to Mysuru'],
  ml: ['തിരുപ്പതിയിൽ നിന്ന് ബെംഗളൂരുവിലേക്ക് ബസ് വേണം', 'Bengaluru to Kochi'],
};

export function VoiceAssistant({
  open,
  lang,
  currentFrom,
  currentTo,
  onClose,
  onConfirmRoute,
}: VoiceAssistantProps) {
  const t = getDict(lang);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<VoiceErrorInfo | null>(null);
  const [detectedFrom, setDetectedFrom] = useState<string>(currentFrom);
  const [detectedTo, setDetectedTo] = useState<string>(currentTo);
  const [missingPart, setMissingPart] = useState<'none' | 'from' | 'to' | 'both'>('both');
  const stopRef = useRef<(() => void) | null>(null);
  const supported = isSpeechRecognitionSupported();

  const applyParse = (text: string, announce = false) => {
    const parsed = parseRouteFromSpeech(text);
    if (parsed.from) setDetectedFrom(parsed.from);
    if (parsed.to) setDetectedTo(parsed.to);
    setMissingPart(parsed.missing);
    if (announce && parsed.missing === 'none' && parsed.from && parsed.to) {
      speakText(`${cityLabel(parsed.from, lang)} to ${cityLabel(parsed.to, lang)}`, lang);
    }
  };

  const stopListening = () => {
    if (stopRef.current) {
      stopRef.current();
      stopRef.current = null;
    }
    setListening(false);
  };

  const startListening = () => {
    setError(null);
    setInterim('');
    setListening(true);
    const stop = listenForSpeech(lang, {
      onStart: () => setListening(true),
      onInterim: (live) => {
        setInterim(live);
        setTranscript(live);
        applyParse(live);
      },
      onFinal: (finalStr) => {
        setInterim('');
        setTranscript(finalStr);
        applyParse(finalStr, true);
      },
      onError: (err) => {
        setError(err);
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
      },
    });
    stopRef.current = stop;
  };

  useEffect(() => {
    if (!open) {
      stopListening();
      return;
    }
    setDetectedFrom(currentFrom);
    setDetectedTo(currentTo);
    setError(null);
    // Start cleanly when user clicks Speak Route
    if (supported) {
      startListening();
    } else {
      setError({
        code: 'unsupported',
        message: 'Live browser speech recognition is unavailable here. Use Chrome, Edge, or Safari over HTTPS, or type your route manually below.',
      });
    }
    return () => {
      stopListening();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lang]);

  if (!open) return null;

  const canConfirm = Boolean(detectedFrom && detectedTo && detectedFrom !== detectedTo);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#081122]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="BusGo Voice Route Assistant"
    >
      <div className="w-full sm:max-w-lg bg-[#fbf7ef] dark:bg-[#0f1a30] border border-[#dcd2bf] dark:border-[#223252] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#dcd2bf] dark:border-[#223252] bg-[#f3ede0] dark:bg-[#0a1426]">
          <div>
            <h2 className="font-display font-bold text-lg text-[#0e1c36] dark:text-white">
              {t.home.voiceSearch}
            </h2>
            <p className="text-xs text-[#5b687f] dark:text-slate-400">
              {t.nativeName} ({t.speechLocale}) · Real browser microphone recognition
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="h-9 w-9 rounded-full border border-[#dcd2bf] dark:border-[#223252] inline-flex items-center justify-center hover:bg-[#e9e1d1] dark:hover:bg-[#162440]"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Live Mic Control + Honest Waveform (only animates during real active recognition) */}
          <div className="flex flex-col items-center justify-center py-4 rounded-2xl bg-[#efe7d8] dark:bg-[#0b1528] border border-[#dcd2bf] dark:border-[#223252] gap-3">
            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              className={`h-16 w-16 rounded-full inline-flex items-center justify-center text-white shadow-lg transition-transform active:scale-95 ${
                listening
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#1b5ff5] hover:bg-[#144ad0]'
              }`}
              aria-label={listening ? 'Stop listening' : 'Start listening'}
            >
              {listening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>

            <div className="flex items-end gap-1 h-6" aria-hidden="true">
              {[0, 0.15, 0.3, 0.45, 0.2, 0.35, 0.1].map((delay, idx) => (
                <span
                  key={idx}
                  className={`w-1.5 rounded-full transition-all ${
                    listening
                      ? 'h-6 bg-[#1b5ff5] dark:bg-blue-400 voice-wave-bar'
                      : 'h-1.5 bg-[#cbbda3] dark:bg-slate-600'
                  }`}
                  style={listening ? { animationDelay: `${delay}s` } : undefined}
                />
              ))}
            </div>

            <div className="text-sm font-semibold text-[#0e1c36] dark:text-white">
              {listening
                ? `${t.home.voiceListening} (${t.speechLocale})`
                : error
                ? 'Tap mic or Retry to listen again'
                : 'Tap mic to speak your route'}
            </div>

            <div className="flex items-center gap-2">
              {listening ? (
                <button
                  type="button"
                  onClick={stopListening}
                  className="h-8 px-3.5 rounded-lg border border-red-300 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  Stop Listening
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startListening}
                  className="h-8 px-3.5 rounded-lg border border-[#cbbda3] dark:border-[#2a3f66] text-xs font-semibold text-[#0e1c36] dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-[#e5dac6] dark:hover:bg-[#162440]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          </div>

          {/* Actionable Error Diagnostic */}
          {error && (
            <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
              <div className="space-y-1">
                <div className="font-semibold">Voice status: {error.code}</div>
                <p>{error.message}</p>
              </div>
            </div>
          )}

          {/* Editable Recognized Transcript */}
          <div>
            <label htmlFor="voice-transcript-input" className="block text-xs font-semibold text-[#46546d] dark:text-slate-300 mb-1.5">
              Recognized speech (editable before confirming)
            </label>
            <input
              id="voice-transcript-input"
              type="text"
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                applyParse(e.target.value);
              }}
              placeholder={interim || t.home.voicePlaceholder}
              className="w-full h-11 px-3.5 rounded-xl border border-[#cbbda3] dark:border-[#2a3f66] bg-[#fffdf9] dark:bg-[#081122] text-sm text-[#0e1c36] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b5ff5]"
            />
          </div>

          {/* Helpful Missing-City Prompt */}
          {transcript.trim() && missingPart !== 'none' && (
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
              {missingPart === 'to' && `Identified departure: ${cityLabel(detectedFrom, lang)}. Please say or select your destination city.`}
              {missingPart === 'from' && `Identified destination: ${cityLabel(detectedTo, lang)}. Please say or select your departure city.`}
              {missingPart === 'both' && 'No matching cities detected yet. Edit the text above or select From and To below.'}
            </p>
          )}

          {/* Parsed Route Preview + Editable Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end p-3.5 rounded-xl bg-[#e6ecf3] dark:bg-[#12203a] border border-[#cfd8e3] dark:border-[#223252]">
            <div>
              <label className="block text-[11px] font-semibold text-[#46546d] dark:text-slate-300 mb-1">
                {t.home.from}
              </label>
              <select
                value={detectedFrom}
                onChange={(e) => setDetectedFrom(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-[#cbbda3] dark:border-[#2a3f66] bg-[#fbf7ef] dark:bg-[#081122] text-sm text-[#0e1c36] dark:text-white"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>{cityLabel(c, lang)} ({c})</option>
                ))}
              </select>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1b5ff5] dark:text-blue-400 mx-auto hidden sm:block mb-3" />
            <div>
              <label className="block text-[11px] font-semibold text-[#46546d] dark:text-slate-300 mb-1">
                {t.home.to}
              </label>
              <select
                value={detectedTo}
                onChange={(e) => setDetectedTo(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-[#cbbda3] dark:border-[#2a3f66] bg-[#fbf7ef] dark:bg-[#081122] text-sm text-[#0e1c36] dark:text-white"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>{cityLabel(c, lang)} ({c})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Example Phrases (clickable for manual testing without faking mic capture) */}
          <div>
            <div className="text-[11px] font-semibold text-[#5b687f] dark:text-slate-400 mb-1.5">
              Example phrases (tap to test parser, or speak into mic above):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES[lang].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setTranscript(ex);
                    applyParse(ex);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg border border-[#dcd2bf] dark:border-[#2a3f66] bg-[#f3ede0] dark:bg-[#13203b] text-[#273652] dark:text-slate-300 hover:border-[#1b5ff5] transition-colors"
                >
                  “{ex}”
                </button>
              ))}
            </div>
          </div>

          {/* Confirm Route Actions */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              disabled={!canConfirm}
              onClick={() => {
                stopListening();
                onConfirmRoute(detectedFrom, detectedTo, false);
                onClose();
              }}
              className="flex-1 h-11 rounded-xl border border-[#1b5ff5] text-[#1b5ff5] dark:text-blue-400 text-sm font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/30 disabled:opacity-50"
            >
              Fill Form
            </button>
            <button
              type="button"
              disabled={!canConfirm}
              onClick={() => {
                stopListening();
                onConfirmRoute(detectedFrom, detectedTo, true);
                onClose();
              }}
              className="flex-1 h-11 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>Confirm & Search</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
