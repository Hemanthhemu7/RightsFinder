/**
 * Configurable POST /api/chat client expecting `{ reply: string }`
 * with a clean mock fallback for standalone testing.
 */

const DISCLAIMER = 'This is for awareness, not legal advice. Consult a lawyer.';

function generateMockReply(message) {
  const lower = message.toLowerCase();

  if (/\b(arrest|police|detain|custody|magistrate|lawyer)\b/.test(lower)) {
    return (
      '**Article 22 — Protection against arrest and detention**\n' +
      '- Right to be informed of the grounds for arrest as soon as may be.\n' +
      '- Right to consult and be defended by a legal practitioner of choice.\n' +
      '- Must be produced before the nearest magistrate within **24 hours** (excluding journey time).\n\n' +
      `_${DISCLAIMER}_`
    );
  }

  if (/\b(school|education|admission|10-year|child.*study)\b/.test(lower)) {
    return (
      '**Article 21A — Right to Education**\n' +
      'The State shall provide **free and compulsory education** to all children aged **6 to 14 years** in such manner as the State may, by law, determine.\n\n' +
      `_${DISCLAIMER}_`
    );
  }

  if (/\b(protest|speech|speak|union|rally|move freely)\b/.test(lower)) {
    return (
      '**Article 19 — Protection of certain freedoms**\n' +
      'Citizens have the right to freedom of speech and expression, to assemble **peaceably and without arms**, to form associations/unions, and to move freely across India, subject to reasonable restrictions listed in the Constitution.\n\n' +
      `_${DISCLAIMER}_`
    );
  }

  if (/\b(code|python|javascript|recipe|biryani|movie|cricket|score)\b/.test(lower)) {
    return (
      'I can only help with questions about **Part III Fundamental Rights (Articles 12–35)** of the Indian Constitution.\n\n' +
      'Try asking about arrest safeguards, equality, freedom of speech, right to education, or child labour protections.\n\n' +
      `_${DISCLAIMER}_`
    );
  }

  return (
    'Thanks for your message (mock fallback mode). Describe a real-life situation involving **Indian Fundamental Rights (Articles 12–35)**—such as arrest, discrimination, education, forced labour, or freedom of speech—to see the relevant Constitutional text.\n\n' +
    `_${DISCLAIMER}_`
  );
}

/**
 * Sends a chat message to the configured endpoint.
 * Expects JSON response: `{ reply: string }`.
 */
export async function sendChatMessage(message, options = {}) {
  const {
    endpoint = '/api/chat',
    timeoutMs = 12000,
    useMockFallback = true,
    headers = {},
  } = options;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({ message }),
      signal: controller.signal,
    });

    window.clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Chat API responded with status ${response.status}`);
    }

    const data = await response.json();
    if (!data || typeof data.reply !== 'string') {
      throw new Error('Invalid response payload: expected { reply: string }');
    }

    return { reply: data.reply, source: 'api' };
  } catch (err) {
    window.clearTimeout(timer);
    if (useMockFallback) {
      // Simulate brief network latency so typing indicator is visibly tested
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      return { reply: generateMockReply(message), source: 'mock' };
    }
    throw err;
  }
}
