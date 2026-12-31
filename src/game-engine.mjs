import crypto from 'node:crypto';
import { buildDeck, QUESTION_PACKS } from './questions.mjs';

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

const AVATAR_EMOJIS = [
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
 * Constant-time string comparison for opaque session tokens.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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
 * Pure game state machine for the family "Who is most likely to..." party game.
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
    /** @type {Map<string, { id: string, name: string, token: string, color: string, emoji: string, connected: boolean, joinedAt: number }>} */
    this.players = new Map();
    /** @type {Map<string, string>} voterId -> targetId */
    this.votes = new Map();
    /** @type {Array<{ round: number, question: string, winners: string[] }>} */
    this.history = [];
    this.colorIndex = 0;
    this.emojiIndex = 0;
  }

  /**
   * Joins a new player to the game and issues an opaque session token.
   * @param {unknown} rawName
   * @param {unknown} [rawEmoji]
   * @returns {{ playerId: string, token: string, player: object }}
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

    const id = crypto.randomUUID();
    const token = crypto.randomBytes(24).toString('base64url');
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

  /**
   * Authenticates a session token and returns the player object or null.
   * @param {unknown} token
   */
  getPlayerByToken(token) {
    if (typeof token !== 'string' || token.length < 10) return null;
    for (const player of this.players.values()) {
      if (safeEqual(player.token, token)) {
        return player;
      }
    }
    return null;
  }

  /**
   * Requires a valid authenticated player.
   * @param {unknown} token
   */
  requirePlayer(token) {
    const player = this.getPlayerByToken(token);
    if (!player) {
      throw new GameError('Session not found. Please join again.', 401);
    }
    return player;
  }

  /**
   * Requires the authenticated player to be the current Host.
   * @param {unknown} token
   */
  requireHost(token) {
    const player = this.requirePlayer(token);
    if (player.id !== this.hostId) {
      throw new GameError('Only the host can do that.', 403);
    }
    return player;
  }

  /**
   * Updates the online connection indicator for a player.
   * @param {string} playerId
   * @param {boolean} connected
   */
  setConnected(playerId, connected) {
    const player = this.players.get(playerId);
    if (!player) return false;
    if (player.connected === connected) return false;
    player.connected = connected;
    return true;
  }

  /**
   * Updates lobby settings (language and voter visibility).
   * @param {string} token
   * @param {{ language?: unknown, showVoters?: unknown }} settings
   */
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

  /**
   * Adds a custom question from the host.
   * @param {string} token
   * @param {unknown} rawQuestion
   */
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
    // Insert right at the next draw slot so families see their custom question right away
    if (this.deck.length > 0) {
      this.deck.splice(this.deckCursor, 0, question);
    }
  }

  /**
   * Removes a custom question by index.
   * @param {string} token
   * @param {unknown} index
   */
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

  /**
   * Removes a player (host can kick anyone except self; players can leave themselves).
   * @param {string} token
   * @param {string} targetId
   */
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
      const nextHost = this.players.keys().next().value ?? null;
      this.hostId = nextHost;
    }

    if (this.players.size === 0) {
      this.resetGameState();
    } else if (this.players.size < 2 && this.phase !== 'lobby') {
      this.phase = 'lobby';
      this.currentQuestion = null;
      this.votes.clear();
    }
  }

  /**
   * Draws the next question from the shuffled deck, reshuffling when exhausted.
   * @returns {string}
   */
  drawQuestion() {
    if (this.deck.length === 0 || this.deckCursor >= this.deck.length) {
      this.deck = buildDeck(this.language, this.customQuestions, this.rng);
      this.deckCursor = 0;
    }
    const question = this.deck[this.deckCursor];
    this.deckCursor += 1;
    return question;
  }

  /**
   * Starts the game from the lobby or advances to the next question.
   * @param {string} token
   * @param {unknown} [optionalCustomQuestion]
   */
  startNextRound(token, optionalCustomQuestion) {
    this.requireHost(token);
    if (this.players.size < 2) {
      throw new GameError('At least 2 players are needed to start the game.');
    }

    const override = sanitizeText(optionalCustomQuestion, MAX_QUESTION_LENGTH);
    if (override) {
      this.currentQuestion = override;
    } else {
      this.currentQuestion = this.drawQuestion();
    }

    this.phase = 'voting';
    this.roundNumber += 1;
    this.votes.clear();
  }

  /**
   * Records or updates a player's vote for the active round.
   * @param {string} token
   * @param {unknown} targetId
   * @returns {{ allVoted: boolean }}
   */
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

  /**
   * Checks whether every currently connected player (or every player if none marked) has voted.
   * @returns {boolean}
   */
  haveAllActivePlayersVoted() {
    const activePlayers = [...this.players.values()].filter((p) => p.connected);
    const required = activePlayers.length >= 2 ? activePlayers : [...this.players.values()];
    if (required.length === 0) return false;
    return required.every((p) => this.votes.has(p.id));
  }

  /**
   * Reveals voting results for the current round.
   * @param {string | null} token  Null allowed for internal auto-reveal.
   */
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

  /**
   * Returns everyone to the lobby without kicking players out.
   * @param {string} token
   */
  returnToLobby(token) {
    this.requireHost(token);
    this.phase = 'lobby';
    this.currentQuestion = null;
    this.votes.clear();
  }

  /**
   * Resets all round state (used when room becomes empty).
   */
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

  /**
   * Computes sorted vote tallies and winner IDs for the current round.
   */
  computeResults() {
    /** @type {Map<string, { playerId: string, name: string, color: string, emoji: string, votes: number, voters: Array<{ id: string, name: string, color: string, emoji: string }> }>} */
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
   * Builds a sanitized snapshot tailored to a specific viewer (never leaks tokens or secret votes).
   * @param {string | null} viewerId
   * @param {{ autoRevealing?: boolean }} [extra]
   */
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
