/**
 * RightsFinder Chatbot Widget — Modern, responsive, accessible drop-in widget.
 * Strictly scoped under .cb- CSS classes. Zero external dependencies.
 */

import { sendChatMessage } from './api.js';
import { renderMarkdown } from './markdown.js';
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from './voice.js';

const ICONS = {
  chat: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  scale: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>',
  arrowRight: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  retry: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
  micOff: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
  volumeOn: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  volumeOff: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>',
  stopSquare: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  speakerSmall: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
};

const DEFAULT_CONFIG = {
  endpoint: '/api/chat',
  useMockFallback: true,
  title: 'RightsFinder Assistant',
  subtitle: 'Online • Part III Grounded',
  notice: 'This is for awareness, not legal advice. Consult a lawyer.',
  greetingTitle: 'Hi! Need help finding a Constitutional Right?',
  greetingSubtitle:
    'Describe your situation in plain English or pick a quick question below.',
  placeholder: 'Ask about your rights...',
  initialTheme: 'light', // 'light' | 'dark' | 'auto'
  initialBadgeCount: 1,
  voiceLang: 'en-IN',
  autoSpeak: true,
  quickReplies: [
    'Police arrested my friend without telling him why',
    'A school refused admission to a 10-year-old child',
    'Explain Article 19 freedom of speech',
  ],
};

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export class ChatbotWidget {
  constructor(userConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...userConfig };
    this.isOpen = false;
    this.isSending = false;
    this.messages = [];
    this.unreadCount = this.config.initialBadgeCount || 0;
    this.theme = this.config.initialTheme || 'light';
    this.lastFailedMessage = null;
    this.autoSpeak = Boolean(this.config.autoSpeak) && isSpeechSynthesisSupported();
    this.isListening = false;
    this.speakingIndex = null;
    this.speechBaseText = '';
    this.sttSupported = isSpeechRecognitionSupported();
    this.ttsSupported = isSpeechSynthesisSupported();
    this.recognizer = null;

    this._buildDom();
    this._setupVoice();
    this._bindEvents();
    this._renderMessages();
    this._updateBadge();
  }

  _buildDom() {
    this.root = document.createElement('div');
    this.root.className = 'cb-root';
    this.root.setAttribute('data-cb-theme', this.theme);

    this.root.innerHTML = `
      <section
        class="cb-panel"
        id="cb-panel"
        role="dialog"
        aria-modal="false"
        aria-labelledby="cb-title"
        aria-hidden="true"
      >
        <header class="cb-header">
          <div class="cb-header-info">
            <div class="cb-avatar" aria-hidden="true">
              ${ICONS.scale}
              <span class="cb-status-dot"></span>
            </div>
            <div class="cb-header-text">
              <h2 class="cb-title" id="cb-title">${this.config.title}</h2>
              <p class="cb-subtitle">
                <span class="cb-subtitle-dot" aria-hidden="true"></span>
                <span>${this.config.subtitle}</span>
              </p>
            </div>
          </div>

          <div class="cb-header-actions">
            <button
              type="button"
              class="cb-icon-btn ${this.autoSpeak ? 'cb-is-active' : ''}"
              data-cb-action="voice-toggle"
              aria-label="${this.autoSpeak ? 'Mute voice replies' : 'Enable voice replies'}"
              aria-pressed="${this.autoSpeak ? 'true' : 'false'}"
              title="${this.ttsSupported ? (this.autoSpeak ? 'Voice replies ON (click to mute)' : 'Voice replies OFF (click to enable)') : 'Speech synthesis not supported in this browser'}"
              ${this.ttsSupported ? '' : 'disabled'}
            >
              ${this.autoSpeak ? ICONS.volumeOn : ICONS.volumeOff}
            </button>
            <button
              type="button"
              class="cb-icon-btn"
              data-cb-action="theme"
              aria-label="Toggle dark mode"
              title="Toggle theme"
            >
              ${this.theme === 'dark' ? ICONS.sun : ICONS.moon}
            </button>
            <button
              type="button"
              class="cb-icon-btn"
              data-cb-action="clear"
              aria-label="Clear chat history"
              title="Clear chat"
            >
              ${ICONS.trash}
            </button>
            <button
              type="button"
              class="cb-icon-btn"
              data-cb-action="close"
              aria-label="Close chat panel"
              title="Close (Esc)"
            >
              ${ICONS.close}
            </button>
          </div>
        </header>

        ${this.config.notice ? `<div class="cb-notice" role="note">${this.config.notice}</div>` : ''}

        <div
          class="cb-messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label="Chat messages"
        ></div>

        <form class="cb-composer" novalidate>
          <label class="cb-sr-only" for="cb-input">Type your message</label>
          <textarea
            id="cb-input"
            class="cb-input"
            rows="1"
            maxlength="1500"
            placeholder="${this.config.placeholder}"
            aria-label="Message input"
          ></textarea>
          <button
            type="button"
            class="cb-mic-btn"
            data-cb-action="mic"
            aria-label="Start voice input"
            aria-pressed="false"
            title="${this.sttSupported ? 'Speak your message (Web Speech API)' : 'Speech recognition not supported in this browser'}"
            ${this.sttSupported ? '' : 'disabled'}
          >
            ${ICONS.mic}
          </button>
          <button
            type="submit"
            class="cb-send-btn"
            aria-label="Send message"
            disabled
          >
            ${ICONS.send}
          </button>
        </form>
        <p class="cb-voice-status" role="status" aria-live="polite" hidden></p>
        <p class="cb-hint" aria-hidden="true">Enter to send • Shift+Enter for new line</p>
      </section>

      <button
        type="button"
        class="cb-launcher"
        aria-label="Open chat assistant"
        aria-expanded="false"
        aria-controls="cb-panel"
      >
        <span class="cb-launcher-icon cb-launcher-icon--chat">${ICONS.chat}</span>
        <span class="cb-launcher-icon cb-launcher-icon--close">${ICONS.close}</span>
        <span class="cb-badge" aria-label="1 unread message">1</span>
      </button>
    `;

    document.body.appendChild(this.root);

    this.panel = this.root.querySelector('.cb-panel');
    this.launcher = this.root.querySelector('.cb-launcher');
    this.badge = this.root.querySelector('.cb-badge');
    this.messagesEl = this.root.querySelector('.cb-messages');
    this.form = this.root.querySelector('.cb-composer');
    this.input = this.root.querySelector('.cb-input');
    this.sendBtn = this.root.querySelector('.cb-send-btn');
    this.micBtn = this.root.querySelector('[data-cb-action="mic"]');
    this.voiceToggleBtn = this.root.querySelector('[data-cb-action="voice-toggle"]');
    this.voiceStatusEl = this.root.querySelector('.cb-voice-status');
    this.themeBtn = this.root.querySelector('[data-cb-action="theme"]');
    this.clearBtn = this.root.querySelector('[data-cb-action="clear"]');
    this.closeBtn = this.root.querySelector('[data-cb-action="close"]');
  }

  _setupVoice() {
    if (!this.sttSupported) return;
    this.recognizer = createSpeechRecognizer({
      lang: this.config.voiceLang,
      onStart: () => {
        this.isListening = true;
        this.speechBaseText = this.input.value.trim();
        this.micBtn.classList.add('cb-is-listening');
        this.micBtn.innerHTML = ICONS.micOff;
        this.micBtn.setAttribute('aria-pressed', 'true');
        this.micBtn.setAttribute('aria-label', 'Stop voice input');
        this._setVoiceStatus('Listening... speak now');
      },
      onResult: ({ finalText, interimText }) => {
        const spoken = `${finalText} ${interimText}`.trim();
        if (!spoken) return;
        this.input.value = this.speechBaseText
          ? `${this.speechBaseText} ${spoken}`
          : spoken;
        if (finalText) {
          this.speechBaseText = this.speechBaseText
            ? `${this.speechBaseText} ${finalText}`
            : finalText;
        }
        this._autoResizeInput();
        this._syncSendButton();
      },
      onError: (code) => {
        const friendly =
          code === 'not-allowed'
            ? 'Microphone access denied. Allow mic permission in your browser.'
            : code === 'no-speech'
              ? 'No speech detected. Try speaking again.'
              : 'Voice input stopped. Please try again.';
        this._setVoiceStatus(friendly, 3200);
      },
      onEnd: () => {
        this.isListening = false;
        this.micBtn.classList.remove('cb-is-listening');
        this.micBtn.innerHTML = ICONS.mic;
        this.micBtn.setAttribute('aria-pressed', 'false');
        this.micBtn.setAttribute('aria-label', 'Start voice input');
        if (this.voiceStatusEl.textContent === 'Listening... speak now') {
          this._setVoiceStatus('');
        }
        this.input.focus();
      },
    });
  }

  _setVoiceStatus(text, autoHideMs = 0) {
    if (this._voiceStatusTimer) {
      window.clearTimeout(this._voiceStatusTimer);
      this._voiceStatusTimer = null;
    }
    if (!text) {
      this.voiceStatusEl.textContent = '';
      this.voiceStatusEl.hidden = true;
      return;
    }
    this.voiceStatusEl.textContent = text;
    this.voiceStatusEl.hidden = false;
    if (autoHideMs > 0) {
      this._voiceStatusTimer = window.setTimeout(() => {
        this._setVoiceStatus('');
      }, autoHideMs);
    }
  }

  toggleListening() {
    if (!this.recognizer) return;
    if (this.isListening) {
      this.recognizer.stop();
    } else {
      // Stop bot speech while user talks so mic doesn't capture TTS
      this._stopAllSpeech();
      try {
        this.recognizer.start();
      } catch {
        this.recognizer.stop();
      }
    }
  }

  toggleAutoSpeak() {
    if (!this.ttsSupported) return;
    this.autoSpeak = !this.autoSpeak;
    this.voiceToggleBtn.classList.toggle('cb-is-active', this.autoSpeak);
    this.voiceToggleBtn.innerHTML = this.autoSpeak ? ICONS.volumeOn : ICONS.volumeOff;
    this.voiceToggleBtn.setAttribute('aria-pressed', String(this.autoSpeak));
    this.voiceToggleBtn.setAttribute(
      'aria-label',
      this.autoSpeak ? 'Mute voice replies' : 'Enable voice replies'
    );
    this.voiceToggleBtn.setAttribute(
      'title',
      this.autoSpeak
        ? 'Voice replies ON (click to mute)'
        : 'Voice replies OFF (click to enable)'
    );
    if (!this.autoSpeak) {
      this._stopAllSpeech();
    }
  }

  _speakMessage(text, msgIndex) {
    if (!this.ttsSupported) return;
    if (this.speakingIndex === msgIndex) {
      this._stopAllSpeech();
      return;
    }
    this.speakingIndex = msgIndex;
    this._renderMessages();
    speakText(text, {
      lang: this.config.voiceLang,
      onEnd: () => {
        this.speakingIndex = null;
        this._renderMessages();
      },
      onError: () => {
        this.speakingIndex = null;
        this._renderMessages();
      },
    });
  }

  _stopAllSpeech() {
    stopSpeaking();
    if (this.speakingIndex !== null) {
      this.speakingIndex = null;
      this._renderMessages();
    }
  }

  _bindEvents() {
    this.launcher.addEventListener('click', () => this.toggle());
    this.closeBtn.addEventListener('click', () => this.close());
    this.clearBtn.addEventListener('click', () => this.clearChat());
    this.themeBtn.addEventListener('click', () => this.toggleTheme());
    this.micBtn.addEventListener('click', () => this.toggleListening());
    this.voiceToggleBtn.addEventListener('click', () => this.toggleAutoSpeak());

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this._handleSubmit();
    });

    this.input.addEventListener('input', () => {
      this._autoResizeInput();
      this._syncSendButton();
    });

    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this._handleSubmit();
      }
    });

    this._onKeyDown = (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    };
    document.addEventListener('keydown', this._onKeyDown);
  }

  _autoResizeInput() {
    this.input.style.height = 'auto';
    const nextHeight = Math.min(this.input.scrollHeight, 120);
    this.input.style.height = `${Math.max(nextHeight, 40)}px`;
  }

  _syncSendButton() {
    this.sendBtn.disabled = this.isSending || !this.input.value.trim();
  }

  _updateBadge() {
    if (this.unreadCount > 0 && !this.isOpen) {
      this.badge.textContent = String(this.unreadCount > 9 ? '9+' : this.unreadCount);
      this.badge.setAttribute('aria-label', `${this.unreadCount} unread messages`);
      this.badge.hidden = false;
    } else {
      this.badge.hidden = true;
    }
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.unreadCount = 0;
    this.root.classList.add('cb-is-open');
    this.panel.setAttribute('aria-hidden', 'false');
    this.launcher.setAttribute('aria-expanded', 'true');
    this.launcher.setAttribute('aria-label', 'Close chat assistant');
    this._updateBadge();
    window.setTimeout(() => this.input.focus(), 140);
  }

  close() {
    if (!this.isOpen) return;
    if (this.isListening && this.recognizer) {
      this.recognizer.stop();
    }
    this._stopAllSpeech();
    this.isOpen = false;
    this.root.classList.remove('cb-is-open');
    this.panel.setAttribute('aria-hidden', 'true');
    this.launcher.setAttribute('aria-expanded', 'false');
    this.launcher.setAttribute('aria-label', 'Open chat assistant');
    this._updateBadge();
    this.launcher.focus();
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    this.root.setAttribute('data-cb-theme', this.theme);
    this.themeBtn.innerHTML = this.theme === 'dark' ? ICONS.sun : ICONS.moon;
    this.themeBtn.setAttribute(
      'aria-label',
      this.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
  }

  clearChat() {
    if (this.isListening && this.recognizer) {
      this.recognizer.stop();
    }
    this._stopAllSpeech();
    this.messages = [];
    this.lastFailedMessage = null;
    this._renderMessages();
    this.input.focus();
  }

  _handleSubmit(overrideText) {
    const text = (overrideText !== undefined ? overrideText : this.input.value).trim();
    if (!text || this.isSending) return;

    if (overrideText === undefined) {
      this.input.value = '';
      this._autoResizeInput();
    }

    // Remove previous error bubble on retry
    if (this.messages.length && this.messages[this.messages.length - 1].role === 'error') {
      this.messages.pop();
    }

    if (!overrideText || overrideText !== this.lastFailedMessage) {
      this.messages.push({
        role: 'user',
        content: text,
        timestamp: new Date(),
      });
    }

    this.lastFailedMessage = null;
    this.isSending = true;
    this._syncSendButton();
    this._renderMessages();

    sendChatMessage(text, {
      endpoint: this.config.endpoint,
      useMockFallback: this.config.useMockFallback,
      headers: this.config.headers || {},
    })
      .then(({ reply }) => {
        const msgIndex = this.messages.length;
        this.messages.push({
          role: 'assistant',
          content: reply,
          timestamp: new Date(),
        });
        if (!this.isOpen) {
          this.unreadCount += 1;
          this._updateBadge();
        } else if (this.autoSpeak) {
          this._speakMessage(reply, msgIndex);
        }
      })
      .catch((err) => {
        this.lastFailedMessage = text;
        this.messages.push({
          role: 'error',
          content: err?.message || 'Could not reach the assistant. Please try again.',
          timestamp: new Date(),
        });
      })
      .finally(() => {
        this.isSending = false;
        this._syncSendButton();
        this._renderMessages();
      });
  }

  _scrollToBottom() {
    window.requestAnimationFrame(() => {
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    });
  }

  _renderMessages() {
    this.messagesEl.innerHTML = '';

    if (this.messages.length === 0 && !this.isSending) {
      const empty = document.createElement('div');
      empty.className = 'cb-empty';
      empty.innerHTML = `
        <div class="cb-empty-icon" aria-hidden="true">${ICONS.scale}</div>
        <h3 class="cb-empty-title">${this.config.greetingTitle}</h3>
        <p class="cb-empty-desc">${this.config.greetingSubtitle}</p>
        <div class="cb-chips"></div>
      `;

      const chipsEl = empty.querySelector('.cb-chips');
      this.config.quickReplies.slice(0, 3).forEach((promptText) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'cb-chip';
        chip.innerHTML = `<span>${promptText}</span>${ICONS.arrowRight}`;
        chip.addEventListener('click', () => {
          this._handleSubmit(promptText);
        });
        chipsEl.appendChild(chip);
      });

      this.messagesEl.appendChild(empty);
      return;
    }

    this.messages.forEach((msg, idx) => {
      const row = document.createElement('div');
      row.className = `cb-msg cb-msg--${msg.role}`;

      const bubble = document.createElement('div');
      bubble.className = 'cb-bubble';

      if (msg.role === 'assistant') {
        bubble.innerHTML = renderMarkdown(msg.content);
      } else if (msg.role === 'error') {
        const textP = document.createElement('p');
        textP.textContent = msg.content;
        bubble.appendChild(textP);

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'cb-retry-btn';
        retryBtn.innerHTML = `${ICONS.retry}<span>Retry</span>`;
        retryBtn.addEventListener('click', () => {
          if (this.lastFailedMessage) {
            this._handleSubmit(this.lastFailedMessage);
          }
        });
        bubble.appendChild(retryBtn);
      } else {
        bubble.textContent = msg.content;
      }

      const meta = document.createElement('div');
      meta.className = 'cb-meta';
      const who =
        msg.role === 'user' ? 'You' : msg.role === 'error' ? 'Error' : 'Assistant';
      const metaLabel = document.createElement('span');
      metaLabel.textContent = `${who} • ${formatTime(msg.timestamp)}`;
      meta.appendChild(metaLabel);

      if (msg.role === 'assistant' && this.ttsSupported) {
        const isSpeakingThis = this.speakingIndex === idx;
        const speakBtn = document.createElement('button');
        speakBtn.type = 'button';
        speakBtn.className = `cb-speak-btn ${isSpeakingThis ? 'cb-is-speaking' : ''}`;
        speakBtn.setAttribute(
          'aria-label',
          isSpeakingThis ? 'Stop reading response' : 'Read response aloud'
        );
        speakBtn.innerHTML = isSpeakingThis
          ? `${ICONS.stopSquare}<span>Stop</span>`
          : `${ICONS.speakerSmall}<span>Listen</span>`;
        speakBtn.addEventListener('click', () => this._speakMessage(msg.content, idx));
        meta.appendChild(speakBtn);
      }

      row.appendChild(bubble);
      row.appendChild(meta);
      this.messagesEl.appendChild(row);
    });

    if (this.isSending) {
      const typing = document.createElement('div');
      typing.className = 'cb-typing';
      typing.setAttribute('aria-label', 'Assistant is typing');
      typing.innerHTML = `
        <span class="cb-typing-dot"></span>
        <span class="cb-typing-dot"></span>
        <span class="cb-typing-dot"></span>
      `;
      this.messagesEl.appendChild(typing);
    }

    this._scrollToBottom();
  }

  destroy() {
    if (this.isListening && this.recognizer) {
      this.recognizer.abort();
    }
    stopSpeaking();
    document.removeEventListener('keydown', this._onKeyDown);
    this.root.remove();
  }
}

// Auto-initialize using optional window.RIGHTSFINDER_CHAT_CONFIG
if (typeof window !== 'undefined') {
  const init = () => {
    if (!window.rightsFinderChatInstance) {
      window.rightsFinderChatInstance = new ChatbotWidget(
        window.RIGHTSFINDER_CHAT_CONFIG || {}
      );
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
