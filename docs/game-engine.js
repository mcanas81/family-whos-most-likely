import crypto from 'node:crypto';
import { buildDeck, normalizeQuestion, QUESTION_PACKS } from './questions.mjs';

// [2027-01-01] Marca de versión para confirmar en la web que se está ejecutando la nueva versión
export const ENGINE_VERSION = 'v2';

// [2027-01-01] Tags permitidos para preguntas personalizadas (alineados con computeFinalSummary)
export const ALLOWED_QUESTION_TAGS = ['angel', 'funny', 'chaos', 'classic'];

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
  '🎉', '🦊', '🐼', '🦁', '🐙', '🦉',
  '🦄', '🐸', '🐯', '🦩', '🐢', '🐝',
  '🐶', '🐱', '🐨', '🐻', '🐵', '🐧',
  '🦋', '🐲', '😎', '🤠', '🧙', '🥳',
  '🚀', '🎸', '🍕', '🌮', '👑', '⚡',
];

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

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sanitizeText(raw, maxLength) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

// [2027-01-01] Valida el tag recibido y usa 'classic' por defecto si no es válido
function normalizeCustomTag(rawTag) {
  return typeof rawTag === 'string' && ALLOWED_QUESTION_TAGS.includes(rawTag)
    ? rawTag
    : 'classic';
}

// [2027-01-01] Convierte una pregunta personalizada ({ text, tag } o string legado) en el formato del mazo
function formatCustomQuestion(item) {
  if (item && typeof item === 'object' && typeof item.text === 'string') {
    const base = normalizeQuestion(item.text);
    return {
      text: base.text,
      tag: normalizeCustomTag(item.tag ?? base.tag),
    };
  }
  return normalizeQuestion(item);
}

/**
 * Pure Node.js game state machine with round limits and final awards ladder.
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
    this.maxRounds = DEFAULT_MAX_ROUNDS;
    // [2027-01-01] Guarda objetos { text, tag } para conservar el tag elegido por el host
    /** @type {Array<{ text: string, tag: 'angel' | 'funny' | 'chaos' | 'classic' }>} */
    this.customQuestions = [];
    // [2027-01-01] Cola separada con las preguntas personalizadas reservadas para el tramo final de la partida
    /** @type {Array<{ text: string, tag: 'angel' | 'funny' | 'chaos' | 'classic' }>} */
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
    this.voteTimes = new Map();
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
      // [2027-01-01] Si cambia el número de rondas durante una partida activa, recalculamos cuántos huecos finales quedan
      if (this.phase === 'voting' || this.phase === 'results') {
        this.syncQueuedCustomQuestions();
      }
    }
  }

  // [2027-01-01] Recalcula qué preguntas personalizadas siguen pendientes de salir al final según maxRounds y rondas ya jugadas
  syncQueuedCustomQuestions() {
    if (this.customQuestions.length === 0) {
      this.queuedCustomQuestions = [];
      return;
    }
    const maxAllowed = this.maxRounds > 0
      ? Math.min(this.customQuestions.length, this.maxRounds)
      : this.customQuestions.length;

    const customTexts = new Set(this.customQuestions.map((q) => q.text));
    const alreadyPlayedCount = this.completedRounds.filter((r) =>
      customTexts.has(r.question),
    ).length;

    const remainingSlots = Math.max(0, maxAllowed - alreadyPlayedCount);
    this.queuedCustomQuestions = this.customQuestions
      .slice(-remainingSlots)
      .map((q) => formatCustomQuestion(q));
  }

  // [2027-01-01] Añadido parámetro opcional rawTag ('angel' | 'funny' | 'chaos' | 'classic')
  addCustomQuestion(token, rawQuestion, rawTag = 'classic') {
    this.requireHost(token);
    if (this.customQuestions.length >= MAX_CUSTOM_QUESTIONS) {
      throw new GameError(`Maximum of ${MAX_CUSTOM_QUESTIONS} custom questions reached.`);
    }
    const question = sanitizeText(rawQuestion, MAX_QUESTION_LENGTH);
    if (question.length < 5) {
      throw new GameError('Question must be at least 5 characters long.');
    }
    const tag = normalizeCustomTag(rawTag);
    this.customQuestions.push({ text: question, tag });

    // [2027-01-01] No se inserta en `this.deck`; si hay partida en curso, se sincroniza la cola final
    if (this.phase === 'voting' || this.phase === 'results') {
      this.syncQueuedCustomQuestions();
    }
  }

  removeCustomQuestion(token, index) {
    this.requireHost(token);
    if (!Number.isInteger(index) || index < 0 || index >= this.customQuestions.length) {
      throw new GameError('Invalid question index.');
    }
    const [removed] = this.customQuestions.splice(index, 1);

    // [2027-01-01] Eliminamos también la pregunta borrada de la cola final pendiente si estaba ahí
    const queuedIdx = this.queuedCustomQuestions.findIndex((item) => item.text === removed.text);
    if (queuedIdx !== -1) {
      this.queuedCustomQuestions.splice(queuedIdx, 1);
    }

    const deckIdx = this.deck.findIndex(
      (item, i) => i >= this.deckCursor && item.text === removed.text,
    );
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

  // [2027-01-01] Prepara la cola de preguntas personalizadas al arrancar partida, limitándola a maxRounds si hace falta
  prepareCustomQueueForGame() {
    if (this.customQuestions.length === 0) {
      this.queuedCustomQuestions = [];
      return;
    }
    const limit = this.maxRounds > 0
      ? Math.min(this.customQuestions.length, this.maxRounds)
      : this.customQuestions.length;

    this.queuedCustomQuestions = this.customQuestions
      .slice(-limit)
      .map((q) => formatCustomQuestion(q));
  }

  // [2027-01-01] Si estamos en el tramo final reservado a las personalizadas, las saca de la cola;
  // en las rondas anteriores, draftea preguntas normales desde un mazo sin personalizadas
  drawQuestion(upcomingRoundNumber) {
    const remainingCustom = this.queuedCustomQuestions.length;

    if (remainingCustom > 0 && this.maxRounds > 0) {
      const customStartRound = this.maxRounds - remainingCustom + 1;
      if (upcomingRoundNumber >= customStartRound) {
        return this.queuedCustomQuestions.shift();
      }
    }

    if (this.deck.length === 0 || this.deckCursor >= this.deck.length) {
      this.deck = buildDeck(this.language, [], this.rng);
      this.deckCursor = 0;
    }
    const question = this.deck[this.deckCursor];
    this.deckCursor += 1;
    return question;
  }

  // [2027-01-01] También permite pasar opcionalmente optionalCustomTag si se usa el override directo
  startNextRound(token, optionalCustomQuestion, optionalCustomTag = 'classic') {
    this.requireHost(token);
    if (this.players.size < 2) {
      throw new GameError('At least 2 players are needed to start the game.');
    }

    if (this.phase === 'lobby' || this.phase === 'final') {
      this.roundNumber = 0;
      this.completedRounds = [];
      this.history = [];
      this.prepareCustomQueueForGame();
    }

    const nextRound = this.roundNumber + 1;
    const override = sanitizeText(optionalCustomQuestion, MAX_QUESTION_LENGTH);
    if (override) {
      this.currentQuestion = override;
      this.currentQuestionTag = normalizeCustomTag(optionalCustomTag);
    } else {
      const drawn = this.drawQuestion(nextRound);
      this.currentQuestion = drawn.text;
      this.currentQuestionTag = drawn.tag;
    }

    this.phase = 'voting';
    this.roundNumber = nextRound;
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
    // [2027-01-01] Limpiamos la cola temporal al volver al lobby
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
    // [2027-01-01] Limpiamos la cola temporal al reiniciar el estado completo
    this.queuedCustomQuestions = [];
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
      // [2027-01-01] Expone 'v2' en el snapshot para confirmar que la web carga esta versión
      engineVersion: ENGINE_VERSION,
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
      // [2027-01-01] Expone los tags permitidos por si el frontend quiere pintar un selector
      availableQuestionTags: ALLOWED_QUESTION_TAGS,
      deckSize: (QUESTION_PACKS[this.language]?.length ?? 0) + this.customQuestions.length,
      // [2027-01-01] Devuelve objetos { text, tag } con una copia defensiva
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
