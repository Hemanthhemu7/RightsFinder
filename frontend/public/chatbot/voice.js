/**
 * Web Speech API Voice Assistant helper for the RightsFinder Chatbot Widget.
 * - Speech-to-Text: SpeechRecognition / webkitSpeechRecognition
 * - Text-to-Speech: window.speechSynthesis
 * Zero external dependencies. Fails gracefully in unsupported browsers.
 */

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported() {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

/**
 * Strip Markdown syntax so spoken responses sound clean and natural.
 */
export function stripMarkdownForSpeech(rawText) {
  return String(rawText || '')
    .replace(/```[\s\S]*?```/g, ' code block omitted ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Creates a reusable speech recognition controller.
 */
export function createSpeechRecognizer({
  lang = 'en-IN',
  onStart,
  onResult,
  onError,
  onEnd,
} = {}) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) return null;

  const recognition = new SpeechRec();
  recognition.lang = lang;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    if (onStart) onStart();
  };

  recognition.onresult = (event) => {
    let finalText = '';
    let interimText = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) {
        finalText += transcript;
      } else {
        interimText += transcript;
      }
    }
    if (onResult) {
      onResult({ finalText: finalText.trim(), interimText: interimText.trim() });
    }
  };

  recognition.onerror = (event) => {
    if (onError) onError(event?.error || 'speech-error');
  };

  recognition.onend = () => {
    if (onEnd) onEnd();
  };

  return {
    start() {
      recognition.start();
    },
    stop() {
      recognition.stop();
    },
    abort() {
      recognition.abort();
    },
  };
}

/**
 * Speaks text using the browser's Speech Synthesis API.
 */
export function speakText(rawText, { lang = 'en-IN', rate = 1.0, onStart, onEnd, onError } = {}) {
  if (!isSpeechSynthesisSupported()) {
    if (onError) onError('Speech synthesis is not supported in this browser.');
    return false;
  }

  window.speechSynthesis.cancel();
  const cleanText = stripMarkdownForSpeech(rawText);
  if (!cleanText) return false;

  const utterance = new window.SpeechSynthesisUtterance(cleanText);
  utterance.lang = lang;
  utterance.rate = rate;

  utterance.onstart = () => {
    if (onStart) onStart();
  };
  utterance.onend = () => {
    if (onEnd) onEnd();
  };
  utterance.onerror = () => {
    if (onError) onError('Could not play audio.');
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}
