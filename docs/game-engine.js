import { buildDeck, normalizeQuestion, QUESTION_PACKS } from './questions.js?v=1.2';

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
  '🎉', '🦊', '🐼', '🦁', '🐙', '🦉',
  '🦄', '🐸', '🐯', '🦩', '🐢', '🐝',
  '🐶', '🐱', '🐨', '🐻', '🐵', '🐧',
  '🦋', '🐲', '😎', '🤠', '🧙', '🥳',
  '🚀', '🎸', '🍕', '🌮', '👑', '⚡',
];

export const GAME_VERSION = '1.2';
export const ENGINE_VERSION = GAME_VERSION;
export const ALLOWED_QUESTION_TAGS = ['angel', 'funny', 'chaos', 'classic'];
export const MAX_PLAYERS = 24;
export const MAX_NAME_LENGTH = 24;
export const MAX_QUESTION_LENGTH = 160;
export const MAX_CUSTOM_QUESTIONS = 50;
export const ALLOWED_ROUND_OPTIONS = [0, 5, 10, 15, 20];
export const DEFAULT_MAX_ROUNDS = 10;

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

function generateToken() {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) {
    out += b.toString(16).padStart(2, '0');
  }
  return out;
}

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

export function sanitizeText(raw, maxLength) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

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

function normalizeCustomTag(rawTag) {
  return typeof rawTag === 'string' && ALLOWED_QUESTION_TAGS.includes(rawTag) ? rawTag : 'classic';
}
function formatCustomQuestion(item) {
  if (item && typeof item === 'object' && typeof item.text === 'string') {
    const base = normalizeQuestion(item.text);
    return { text: base.text, tag: normalizeCustomTag(item.tag ?? base.tag) };
  }
  return normalizeQuestion(item);
}

/**
 * Pure browser-native game state machine with round limits and final awards ladder.
 */
export class GameEngine {
  /**
   * @param {{ rng?: () => number, now?: () => number }} [options]
   */
  constructor(options = {}) {
    this.rng = options.rng ?? Math.random;
    this.now = options.now ?? (() => Date.now());
    /** @type {'lobby' | 'voting' | 'results' | 'final'} */
    this.phase = 'lobby';
    /** @type {'en' | 'es'} */
    this.language = 'es';
    this.showVoters = true;
    /** 0 = endless, otherwise number of rounds before Final Ladder Board */
    this.maxRounds = DEFAULT_MAX_ROUNDS;
    /** @type {Array<{text:string,tag:string}>} */
    this.customQuestions = [];
    this.queuedCustomQuestions = [];
    /** @type {Array<{ text: string, tag: 'angel' | 'funny' | 'chaos' | 'classic' }>} */
    this.deck = [];
    this.deckCursor = 0;
    this.roundNumber = 0;
    /** @type {string | null} */
    this.currentQuestion = null;
    /** @type {'angel' | 'funny' | 'chaos' | 'classic'} */
    this.currentQuestionTag = 'classic';
    /** @type {number | null} */
    this.roundStartedAt = null;
    /** @type {string | null} */
    this.hostId = null;
    this.players = new Map();
    this.votes = new Map();
    /** @type {Map<string, number>} voterId -> first-vote elapsed ms */
    this.voteTimes = new Map();
    /** @type {Array<{ round: number, question: string, tag: string, winners: string[], votes: Array<[string, string]>, voteTimes: Array<[string, number]> }>} */
    this.completedRounds = [];
    this.history = [];
    this.colorIndex = 0;
    this.emojiIndex = 0;
  }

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
      joinedAt: this.now(),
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
    if (settings.maxRounds !== undefined) {
      const value = Number(settings.maxRounds);
      if (!Number.isInteger(value) || value < 0 || value > 50) {
        throw new GameError('Rounds must be between 0 (endless) and 50.');
      }
      this.maxRounds = value;
      if (this.phase === 'voting' || this.phase === 'results') this.syncQueuedCustomQuestions();
    }
  }

  syncQueuedCustomQuestions() {
    const played = new Set(this.completedRounds.map((r) => r.question));
    const pending = this.customQuestions.filter((q) => !played.has(q.text) && q.text !== this.currentQuestion);
    if (this.maxRounds <= 0) { this.queuedCustomQuestions = pending.map(formatCustomQuestion); return; }
    const roundsLeft = Math.max(0, this.maxRounds - this.roundNumber);
    this.queuedCustomQuestions = pending.slice(-roundsLeft).map(formatCustomQuestion);
  }
  prepareCustomQueueForGame() {
    const limit = this.maxRounds > 0 ? Math.min(this.customQuestions.length, this.maxRounds) : this.customQuestions.length;
    this.queuedCustomQuestions = this.customQuestions.slice(-limit).map(formatCustomQuestion);
  }
  addCustomQuestion(token, rawQuestion, rawTag = 'classic') {
    this.requireHost(token);
    if (this.customQuestions.length >= MAX_CUSTOM_QUESTIONS) throw new GameError(`Maximum of ${MAX_CUSTOM_QUESTIONS} custom questions reached.`);
    const question = sanitizeText(rawQuestion, MAX_QUESTION_LENGTH);
    if (question.length < 5) throw new GameError('Question must be at least 5 characters long.');
    this.customQuestions.push({ text: question, tag: normalizeCustomTag(rawTag) });
    if (this.phase === 'voting' || this.phase === 'results') this.syncQueuedCustomQuestions();
  }
  removeCustomQuestion(token, index) {
    this.requireHost(token);
    if (!Number.isInteger(index) || index < 0 || index >= this.customQuestions.length) throw new GameError('Invalid question index.');
    const [removed] = this.customQuestions.splice(index, 1);
    this.queuedCustomQuestions = this.queuedCustomQuestions.filter((q) => q.text !== removed.text);
    const deckIdx = this.deck.findIndex((item, i) => i >= this.deckCursor && item.text === removed.text);
    if (deckIdx !== -1) this.deck.splice(deckIdx, 1);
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
    this.voteTimes.delete(targetId);
    for (const [voterId, votedForId] of this.votes.entries()) {
      if (votedForId === targetId) {
        this.votes.delete(voterId);
        this.voteTimes.delete(voterId);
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
      this.voteTimes.clear();
    }
  }

  drawQuestion(upcomingRoundNumber) {
    if (this.queuedCustomQuestions.length > 0 &&
        (this.maxRounds <= 0 || upcomingRoundNumber > this.maxRounds - this.queuedCustomQuestions.length)) {
      return this.queuedCustomQuestions.shift();
    }
    if (this.deck.length === 0 || this.deckCursor >= this.deck.length) {
      this.deck = buildDeck(this.language, [], this.rng);
      this.deckCursor = 0;
    }
    const question = this.deck[this.deckCursor];
    this.deckCursor += 1;
    return question;
  }

  startNextRound(token, optionalCustomQuestion, optionalCustomTag = 'classic') {
    this.requireHost(token);
    if (this.players.size < 2) {
      throw new GameError('At least 2 players are needed to start the game.');
    }

    // Starting fresh from lobby or final screen resets match stats.
    if (this.phase === 'lobby' || this.phase === 'final') {
      this.roundNumber = 0;
      this.completedRounds = [];
      this.history = [];
      this.prepareCustomQueueForGame();
    }

    const override = sanitizeText(optionalCustomQuestion, MAX_QUESTION_LENGTH);
    if (override) {
      this.currentQuestion = override;
      this.currentQuestionTag = normalizeCustomTag(optionalCustomTag);
    } else {
      const drawn = this.drawQuestion(this.roundNumber + 1);
      this.currentQuestion = drawn.text;
      this.currentQuestionTag = drawn.tag;
    }

    this.phase = 'voting';
    this.roundNumber += 1;
    this.roundStartedAt = this.now();
    this.votes.clear();
    this.voteTimes.clear();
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
    // Keep the first decision time so changing votes does not distort speed stats.
    if (!this.voteTimes.has(voter.id) && this.roundStartedAt !== null) {
      this.voteTimes.set(voter.id, Math.max(0, this.now() - this.roundStartedAt));
    }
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
      this.completedRounds.push({
        round: this.roundNumber,
        question: this.currentQuestion,
        tag: this.currentQuestionTag,
        winners: [...tally.winners],
        votes: [...this.votes.entries()],
        voteTimes: [...this.voteTimes.entries()],
      });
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

  finishGame(token) {
    this.requireHost(token);
    if (this.phase === 'voting') {
      this.revealResults(null);
    }
    this.phase = 'final';
  }

  returnToLobby(token) {
    this.requireHost(token);
    this.phase = 'lobby';
    this.currentQuestion = null;
    this.votes.clear();
    this.voteTimes.clear();
    this.roundNumber = 0;
    this.completedRounds = [];
    this.history = [];
    this.queuedCustomQuestions = [];
  }

  resetGameState() {
    this.phase = 'lobby';
    this.currentQuestion = null;
    this.currentQuestionTag = 'classic';
    this.roundStartedAt = null;
    this.roundNumber = 0;
    this.votes.clear();
    this.voteTimes.clear();
    this.completedRounds = [];
    this.deck = [];
    this.deckCursor = 0;
    this.history = [];
    this.queuedCustomQuestions = [];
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

  /**
   * Computes final match leaderboard and authentic category-based family awards.
   */
  computeFinalSummary() {
    const statsMap = new Map();
    for (const p of this.players.values()) {
      statsMap.set(p.id, {
        playerId: p.id,
        name: p.name,
        color: p.color,
        emoji: p.emoji,
        totalVotesReceived: 0,
        roundsWon: 0,
        angelVotes: 0,
        funnyVotes: 0,
        chaosVotes: 0,
        selfVotes: 0,
        consensusHits: 0,
        votesCast: 0,
        totalVoteTimeMs: 0,
        timedVotesCount: 0,
        avgVoteSeconds: null,
        wonQuestions: [],
      });
    }

    for (const round of this.completedRounds) {
      const winnerSet = new Set(round.winners);
      for (const winnerId of round.winners) {
        const ws = statsMap.get(winnerId);
        if (ws) {
          ws.roundsWon += 1;
          ws.wonQuestions.push(round.question);
        }
      }

      for (const [voterId, targetId] of round.votes) {
        const target = statsMap.get(targetId);
        if (target) {
          target.totalVotesReceived += 1;
          if (round.tag === 'angel') target.angelVotes += 1;
          else if (round.tag === 'funny') target.funnyVotes += 1;
          else if (round.tag === 'chaos') target.chaosVotes += 1;
        }

        const voter = statsMap.get(voterId);
        if (voter) {
          voter.votesCast += 1;
          if (voterId === targetId) voter.selfVotes += 1;
          if (winnerSet.has(targetId)) voter.consensusHits += 1;
        }
      }

      for (const [voterId, elapsedMs] of round.voteTimes) {
        const voter = statsMap.get(voterId);
        if (voter && typeof elapsedMs === 'number' && Number.isFinite(elapsedMs)) {
          voter.totalVoteTimeMs += elapsedMs;
          voter.timedVotesCount += 1;
        }
      }
    }

    const entries = [...statsMap.values()].map((s) => ({
      ...s,
      avgVoteSeconds:
        s.timedVotesCount > 0
          ? Math.round((s.totalVoteTimeMs / s.timedVotesCount / 1000) * 10) / 10
          : null,
      wonQuestions: s.wonQuestions.slice(0, 4),
    }));

    const leaderboard = [...entries].sort(
      (a, b) =>
        b.totalVotesReceived - a.totalVotesReceived ||
        b.roundsWon - a.roundsWon ||
        a.name.localeCompare(b.name),
    );

    const pickMax = (key) => {
      const max = Math.max(0, ...entries.map((e) => e[key]));
      if (max <= 0) return null;
      return {
        value: max,
        winners: entries.filter((e) => e[key] === max).map((e) => ({
          playerId: e.playerId,
          name: e.name,
          emoji: e.emoji,
          color: e.color,
        })),
      };
    };

    const pickMin = (key) => {
      const valid = entries.filter((e) => typeof e[key] === 'number' && Number.isFinite(e[key]));
      if (valid.length === 0) return null;
      const min = Math.min(...valid.map((e) => e[key]));
      return {
        value: min,
        winners: valid.filter((e) => e[key] === min).map((e) => ({
          playerId: e.playerId,
          name: e.name,
          emoji: e.emoji,
          color: e.color,
        })),
      };
    };

    const hasAnyVotes = entries.some((e) => e.totalVotesReceived > 0);
    const leastBlamed = hasAnyVotes ? pickMin('totalVotesReceived') : null;

    return {
      roundsPlayed: this.completedRounds.length,
      leaderboard,
      awards: {
        mostVoted: pickMax('totalVotesReceived'),
        fastestVoter: pickMin('avgVoteSeconds'),
        bestPerson: pickMax('angelVotes'),
        funniest: pickMax('funnyVotes'),
        badBoy: pickMax('chaosVotes'),
        selfConfessed: pickMax('selfVotes'),
        sharpestMind: pickMax('consensusHits'),
        leastBlamed,
      },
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

    const viewerVote = viewerId && (this.phase === 'voting' || this.phase === 'results')
      ? (this.votes.get(viewerId) ?? null)
      : null;

    const isFinalRound =
      this.maxRounds > 0 && this.roundNumber >= this.maxRounds;

    return {
      gameVersion: GAME_VERSION,
      engineVersion: ENGINE_VERSION,
      availableQuestionTags: [...ALLOWED_QUESTION_TAGS],
      phase: this.phase,
      language: this.language,
      showVoters: this.showVoters,
      maxRounds: this.maxRounds,
      isFinalRound,
      roundNumber: this.roundNumber,
      roundsPlayed: this.completedRounds.length,
      currentQuestion: this.currentQuestion,
      currentQuestionTag: this.currentQuestionTag,
      hostId: this.hostId,
      totalPlayers: this.players.size,
      connectedPlayers: players.filter((p) => p.connected).length,
      votesCount: this.votes.size,
      autoRevealing: Boolean(extra.autoRevealing),
      availableEmojis: AVATAR_EMOJIS,
      deckSize: (QUESTION_PACKS[this.language]?.length ?? 0) + this.customQuestions.length,
      customQuestions: this.customQuestions.map((q) => ({ ...q })),
      players,
      myId: viewerId,
      myVote: viewerVote,
      results: this.phase === 'results' ? this.computeResults() : null,
      finalSummary: this.phase === 'final' ? this.computeFinalSummary() : null,
      history: this.history.slice(0, 5),
    };
  }
}
