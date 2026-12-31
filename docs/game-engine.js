import { buildDeck, QUESTION_PACKS } from './questions.js';

const AVATAR_COLORS = [
  '#f97316',
  '#ec4899',
  '#8b5cf6',
  '#06b6d4',
  '#10b981',
  '#eab308',
  '#f43f5e',
  '#3b82f6',
  '#14b8a6',
  '#a855f7',
];

export const AVATAR_EMOJIS = [
  '🎉', '🦊', '🐼', '🦁', '🐙', '🦉', '🦄', '🐸', '🐯', '🦩', '🐢', '🐝',
];

export const MAX_PLAYERS = 24;
export const MAX_NAME_LENGTH = 24;
export const MAX_QUESTION_LENGTH = 160;
export const MAX_CUSTOM_QUESTIONS = 50;

export class GameError extends Error {
  /**
   * @param {string} message
   * @param {number} [status=400]
   */
  constructor(message, status = 400) {
    super(message);
    this.name = 'GameError';
    this.status = status;
  }
}

/**
 * Generates a cryptographically random URL-safe opaque token using Web Crypto.
 * @returns {string}
 */
function generateToken() {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) {
    out += b.toString(16).padStart(2, '0');
  }
  return out;
}

/**
 * Generates a UUID using Web Crypto (with fallback for older mobile browsers over HTTP).
 * @returns {string}
 */
function generateId() {
  if (typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Constant-time string comparison for opaque session tokens.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Normalizes user-supplied text by collapsing whitespace and stripping control chars.
 * @param {unknown} raw
 * @param {number} maxLength
 * @returns {string}
 */
export function sanitizeText(raw, maxLength) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Generates a friendly 4-character room code (no ambiguous O/0/I/1).
 * @returns {string}
 */
export function generateRoomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  let code = '';
  for (const b of bytes) {
    code += alphabet[b % alphabet.length];
  }
  return code;
}

/**
 * Pure browser-native game state machine (runs on the Host's phone/device).
 */
export class GameEngine {
  /**
   * @param {{ rng?: () => number }} [options]
   */
  constructor(options = {}) {
    this.rng = options.rng ?? Math.random;
    /** @type {'lobby' | 'voting' | 'results'} */
    this.phase = 'lobby';
    /** @type {'en' | 'es'} */
    this.language = 'en';
    this.showVoters = true;
    /** @type {string[]} */
    this.customQuestions = [];
    /** @type {string[]} */
    this.deck = [];
    this.deckCursor = 0;
    this.roundNumber = 0;
    /** @type {string | null} */
    this.currentQuestion = null;
    /** @type {string | null} */
    this.hostId = null;
    this.players = new Map();
    this.votes = new Map();
    this.history = [];
    this.colorIndex = 0;
    this.emojiIndex = 0;
  }

  /**
   * Joins a new player and issues an opaque token.
   * @param {unknown} rawName
   * @param {unknown} [rawEmoji]
   */
  joinPlayer(rawName, rawEmoji) {
    const name = sanitizeText(rawName, MAX_NAME_LENGTH);
    if (!name) {
      throw new GameError('Please enter a name to join.');
    }
    if (this.players.size >= MAX_PLAYERS) {
      throw new GameError(`This room is full (max ${MAX_PLAYERS} players).`, 409);
    }

    const lower = name.toLowerCase();
    for (const existing of this.players.values()) {
      if (existing.name.toLowerCase() === lower) {
        throw new GameError(`"${name}" is already taken. Try adding a nickname or initial.`, 409);
      }
    }

    const id = generateId();
    const token = generateToken();
    const color = AVATAR_COLORS[this.colorIndex % AVATAR_COLORS.length];
    this.colorIndex += 1;

    const chosenEmoji = typeof rawEmoji === 'string' && AVATAR_EMOJIS.includes(rawEmoji)
      ? rawEmoji
      : AVATAR_EMOJIS[this.emojiIndex % AVATAR_EMOJIS.length];
    this.emojiIndex += 1;

    const player = {
      id,
      name,
      token,
      color,
      emoji: chosenEmoji,
      connected: true,
      joinedAt: Date.now(),
    };

    this.players.set(id, player);
    if (!this.hostId) {
      this.hostId = id;
    }

    return { playerId: id, token, player };
  }

  getPlayerByToken(token) {
    if (typeof token !== 'string' || token.length < 10) return null;
    for (const player of this.players.values()) {
      if (safeEqual(player.token, token)) {
        return player;
      }
    }
    return null;
  }

  requirePlayer(token) {
    const player = this.getPlayerByToken(token);
    if (!player) {
      throw new GameError('Session not found. Please join again.', 401);
    }
    return player;
  }

  requireHost(token) {
    const player = this.requirePlayer(token);
    if (player.id !== this.hostId) {
      throw new GameError('Only the host can do that.', 403);
    }
    return player;
  }

  setConnected(playerId, connected) {
    const player = this.players.get(playerId);
    if (!player) return false;
    if (player.connected === connected) return false;
    player.connected = connected;
    return true;
  }

  updateSettings(token, settings) {
    this.requireHost(token);
    if (settings.language !== undefined) {
      if (settings.language !== 'en' && settings.language !== 'es') {
        throw new GameError('Unsupported language.');
      }
      if (this.language !== settings.language) {
        this.language = settings.language;
        this.deck = [];
        this.deckCursor = 0;
      }
    }
    if (settings.showVoters !== undefined) {
      if (typeof settings.showVoters !== 'boolean') {
        throw new GameError('showVoters must be a boolean.');
      }
      this.showVoters = settings.showVoters;
    }
  }

  addCustomQuestion(token, rawQuestion) {
    this.requireHost(token);
    if (this.customQuestions.length >= MAX_CUSTOM_QUESTIONS) {
      throw new GameError(`Maximum of ${MAX_CUSTOM_QUESTIONS} custom questions reached.`);
    }
    const question = sanitizeText(rawQuestion, MAX_QUESTION_LENGTH);
    if (question.length < 5) {
      throw new GameError('Question must be at least 5 characters long.');
    }
    this.customQuestions.push(question);
    if (this.deck.length > 0) {
      this.deck.splice(this.deckCursor, 0, question);
    }
  }

  removeCustomQuestion(token, index) {
    this.requireHost(token);
    if (!Number.isInteger(index) || index < 0 || index >= this.customQuestions.length) {
      throw new GameError('Invalid question index.');
    }
    const [removed] = this.customQuestions.splice(index, 1);
    const deckIdx = this.deck.indexOf(removed, this.deckCursor);
    if (deckIdx !== -1) {
      this.deck.splice(deckIdx, 1);
    }
  }

  removePlayer(token, targetId) {
    const requester = this.requirePlayer(token);
    if (requester.id !== targetId && requester.id !== this.hostId) {
      throw new GameError('Only the host can remove other players.', 403);
    }
    if (!this.players.has(targetId)) {
      throw new GameError('Player not found.', 404);
    }

    this.players.delete(targetId);
    this.votes.delete(targetId);
    for (const [voterId, votedForId] of this.votes.entries()) {
      if (votedForId === targetId) {
        this.votes.delete(voterId);
      }
    }

    if (this.hostId === targetId) {
      this.hostId = this.players.keys().next().value ?? null;
    }

    if (this.players.size === 0) {
      this.resetGameState();
    } else if (this.players.size < 2 && this.phase !== 'lobby') {
      this.phase = 'lobby';
      this.currentQuestion = null;
      this.votes.clear();
    }
  }

  drawQuestion() {
    if (this.deck.length === 0 || this.deckCursor >= this.deck.length) {
      this.deck = buildDeck(this.language, this.customQuestions, this.rng);
      this.deckCursor = 0;
    }
    const question = this.deck[this.deckCursor];
    this.deckCursor += 1;
    return question;
  }

  startNextRound(token, optionalCustomQuestion) {
    this.requireHost(token);
    if (this.players.size < 2) {
      throw new GameError('At least 2 players are needed to start the game.');
    }
    const override = sanitizeText(optionalCustomQuestion, MAX_QUESTION_LENGTH);
    this.currentQuestion = override || this.drawQuestion();
    this.phase = 'voting';
    this.roundNumber += 1;
    this.votes.clear();
  }

  castVote(token, targetId) {
    const voter = this.requirePlayer(token);
    if (this.phase !== 'voting') {
      throw new GameError('Voting is not open right now.', 409);
    }
    if (typeof targetId !== 'string' || !this.players.has(targetId)) {
      throw new GameError('Selected player is not in the game.', 400);
    }
    this.votes.set(voter.id, targetId);
    return { allVoted: this.haveAllActivePlayersVoted() };
  }

  haveAllActivePlayersVoted() {
    const activePlayers = [...this.players.values()].filter((p) => p.connected);
    const required = activePlayers.length >= 2 ? activePlayers : [...this.players.values()];
    if (required.length === 0) return false;
    return required.every((p) => this.votes.has(p.id));
  }

  revealResults(token) {
    if (token !== null) {
      this.requireHost(token);
    }
    if (this.phase !== 'voting') {
      throw new GameError('There is no active round to reveal.', 409);
    }
    this.phase = 'results';
    const tally = this.computeResults();
    if (this.currentQuestion) {
      this.history.unshift({
        round: this.roundNumber,
        question: this.currentQuestion,
        winners: tally.winners,
      });
      if (this.history.length > 15) {
        this.history.length = 15;
      }
    }
  }

  returnToLobby(token) {
    this.requireHost(token);
    this.phase = 'lobby';
    this.currentQuestion = null;
    this.votes.clear();
  }

  resetGameState() {
    this.phase = 'lobby';
    this.currentQuestion = null;
    this.roundNumber = 0;
    this.votes.clear();
    this.deck = [];
    this.deckCursor = 0;
    this.history = [];
    this.hostId = null;
  }

  computeResults() {
    const bucket = new Map();
    for (const player of this.players.values()) {
      bucket.set(player.id, {
        playerId: player.id,
        name: player.name,
        color: player.color,
        emoji: player.emoji,
        votes: 0,
        voters: [],
      });
    }
    for (const [voterId, targetId] of this.votes.entries()) {
      const target = bucket.get(targetId);
      const voter = this.players.get(voterId);
      if (!target || !voter) continue;
      target.votes += 1;
      target.voters.push({
        id: voter.id,
        name: voter.name,
        color: voter.color,
        emoji: voter.emoji,
      });
    }

    const ranking = [...bucket.values()].sort(
      (a, b) => b.votes - a.votes || a.name.localeCompare(b.name),
    );
    const maxVotes = ranking[0]?.votes ?? 0;
    const winners = maxVotes > 0
      ? ranking.filter((item) => item.votes === maxVotes).map((item) => item.playerId)
      : [];

    return {
      totalVotes: this.votes.size,
      maxVotes,
      winners,
      ranking: this.showVoters
        ? ranking
        : ranking.map(({ voters, ...rest }) => rest),
    };
  }

  getSnapshot(viewerId = null, extra = {}) {
    const players = [...this.players.values()].map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      emoji: p.emoji,
      connected: p.connected,
      isHost: p.id === this.hostId,
      hasVoted: this.phase === 'voting' ? this.votes.has(p.id) : false,
    }));

    const viewerVote = viewerId && this.phase !== 'lobby'
      ? (this.votes.get(viewerId) ?? null)
      : null;

    return {
      phase: this.phase,
      language: this.language,
      showVoters: this.showVoters,
      roundNumber: this.roundNumber,
      currentQuestion: this.currentQuestion,
      hostId: this.hostId,
      totalPlayers: this.players.size,
      connectedPlayers: players.filter((p) => p.connected).length,
      votesCount: this.votes.size,
      autoRevealing: Boolean(extra.autoRevealing),
      availableEmojis: AVATAR_EMOJIS,
      deckSize: (QUESTION_PACKS[this.language]?.length ?? 0) + this.customQuestions.length,
      customQuestions: [...this.customQuestions],
      players,
      myId: viewerId,
      myVote: viewerVote,
      results: this.phase === 'results' ? this.computeResults() : null,
      history: this.history.slice(0, 5),
    };
  }
}
