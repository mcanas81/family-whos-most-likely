import {
  ALLOWED_ROUND_OPTIONS,
  AVATAR_EMOJIS,
  DEFAULT_MAX_ROUNDS,
  GameEngine,
  GameError,
  generateRoomCode,
} from './game-engine.js?v=1.2';
import { HOST_CONFIG } from './host-config.js?v=1.2';

const PEER_PREFIX = 'famgame-wl-';
const SESSION_KEY = 'family_game_p2p_session_v1';
const AUTO_REVEAL_DELAY_MS = 1200;
const HEARTBEAT_MS = 5000;
const MAX_ROOM_ATTEMPTS = 5;

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const I18N = {
  es: {
    brandTitle: '¿Quién es más probable?',
    subtitleIdle: 'Juego familiar gratis • Sin servidor',
    subtitleHosting: 'Anfitrión en vivo • Mantén la pantalla abierta',
    subtitleConnected: 'Conectado a la sala',
    subtitleConnecting: 'Conectando…',
    subtitleReconnecting: 'Reconectando…',
    leave: 'Salir',
    entryHeading: 'Juega con tu familia',
    entrySubheading:
      'Sin servidor, sin cuentas y 100% gratis. Más de 120 preguntas mezcladas en cada partida. Un móvil crea la sala y el resto solo entra con un nombre.',
    tabJoin: 'Unirse a sala',
    tabHost: 'Crear partida',
    roomCodeLabel: 'Código de sala',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'ej. Mamá, Tío Leo, Manuel',
    avatarLabel: 'Elige un avatar (opcional)',
    entryRoundsLabel: 'Número de rondas',
    entryLangLabel: 'Idioma de las preguntas',
    hostPasscodeLabel: 'Código de anfitrión',
    hostPasscodePlaceholder: 'Introduce el código para crear sala',
    errHostPasscodeRequired: 'Introduce el código de anfitrión para crear una partida.',
    errHostPasscodeInvalid: 'Código de anfitrión incorrecto.',
    errCryptoUnavailable: 'No se pudo verificar el código en este navegador.',
    creatorPrefix: 'Creado por ',
    roundsOption: (n) => (n === 0 ? '∞ Sin límite' : `${n}`),
    roundsSummary: (n) => (n === 0 ? 'Modo sin límite' : `${n} rondas`),
    joinBtn: 'Entrar al juego',
    hostBtn: 'Crear sala familiar',
    p2pNote: 'Consejo: al crear la sala, mantén esta pantalla abierta para que todos sigan conectados.',
    lobbyHeading: 'Sala de espera',
    lobbyCount: (n) => `${n} jugador${n === 1 ? '' : 'es'} en la sala`,
    roomCodeDisplayLabel: 'Código de sala',
    share: 'Compartir',
    copyLink: 'Copiar enlace',
    copied: '¡Enlace copiado!',
    wakeLockActive: 'Pantalla mantenida activa: deja esta pestaña abierta mientras diriges la partida.',
    wakeLockFallback: 'Mantén la pantalla encendida mientras haces de anfitrión.',
    lobbyRoundsLabel: 'Número de rondas',
    langLabel: 'Idioma de las preguntas',
    votesVisibilityLabel: 'Resultados',
    showVoters: 'Mostrar quién votó',
    anonymousVotes: 'Votos anónimos',
    customQSummary: (n) => `Añadir preguntas personalizadas (${n})`,
    customQPlaceholder: '¿Quién se come siempre el último trozo?',
    add: 'Añadir',
    startGame: 'Empezar juego',
    needTwoPlayers: 'Se necesitan al menos 2 jugadores para empezar.',
    deckReady: (n, r) =>
      `${n} preguntas mezcladas • ${r === 0 ? 'Sin límite de rondas' : `${r} rondas`}`,
    guestWait: 'Esperando a que el anfitrión empiece el juego…',
    roundProgress: (r, max) => (max > 0 ? `Ronda ${r} / ${max}` : `Ronda ${r}`),
    resultsRound: (r, max) =>
      max > 0 ? `Resultados • Ronda ${r} / ${max}` : `Resultados • Ronda ${r}`,
    votedCount: (v, t) => `${v} / ${t} han votado`,
    votePrompt: '¡Pulsa en la persona que mejor encaje!',
    voteLocked: '¡Voto guardado! Puedes cambiarlo hasta que salgan los resultados.',
    autoRevealing: '¡Todos han votado! Revelando resultados…',
    selectedTag: 'Tu voto',
    revealNow: 'Revelar resultados ahora',
    backToLobby: 'Volver a la sala',
    nextQuestion: 'Siguiente pregunta',
    seeFinalResults: '🏆 Ver clasificación final',
    finishEarly: 'Terminar y ver premios',
    resultsGuestWait: 'Esperando a que el anfitrión continúe…',
    noVotesYet: 'No hubo votos en esta ronda.',
    winnerSingle: (name) => `👑 Ganador/a: ${name}`,
    winnerTie: (names) => `👑 Empate: ${names}`,
    votesLabel: (n) => `${n} voto${n === 1 ? '' : 's'}`,
    totalVotes: (n) => `${n} voto${n === 1 ? '' : 's'} en total`,
    hostRole: 'Anfitrión',
    youRole: 'Tú',
    offlineRole: 'Desconectado',
    errRoomCode: 'Escribe el código de 4 letras.',
    errName: 'Por favor, escribe un nombre.',
    errRoomNotFound: 'Sala no encontrada. Comprueba el código o que el anfitrión tenga la pantalla abierta.',
    errHostClosed: 'El anfitrión se ha desconectado o cerró la sala.',
    finalRoundsPill: (n) => `${n} ronda${n === 1 ? '' : 's'} completada${n === 1 ? '' : 's'}`,
    finalHeading: 'Clasificación final',
    finalSubheading: 'Así quedó la familia tras las votaciones.',
    awardsHeading: 'Premios de la familia',
    ladderHeading: 'Tabla completa',
    playAgain: 'Jugar otra vez',
    finalGuestWait: 'Esperando a que el anfitrión empiece otra partida…',
    ladderMeta: (wins, avg, self) => {
      const parts = [`${wins} corona${wins === 1 ? '' : 's'}`];
      if (avg !== null) parts.push(`${avg.toFixed(1)} s/voto`);
      if (self > 0) parts.push(`${self} autovoto${self === 1 ? '' : 's'}`);
      return parts.join(' • ');
    },
    awards: {
      mostVoted: { icon: '👑', title: 'El más votado', fmt: (v) => `${v} voto${v === 1 ? '' : 's'} en total` },
      fastestVoter: { icon: '⚡', title: 'El más rápido votando', fmt: (v) => `${v.toFixed(1)} s de media` },
      bestPerson: { icon: '😇', title: 'La mejor persona', fmt: (v) => `${v} voto${v === 1 ? '' : 's'} tiernos` },
      funniest: { icon: '😂', title: 'El más gracioso', fmt: (v) => `${v} voto${v === 1 ? '' : 's'} de risa` },
      badBoy: { icon: '😈', title: 'El más travieso (Bad boy)', fmt: (v) => `${v} voto${v === 1 ? '' : 's'} rebeldes` },
      selfConfessed: { icon: '🪞', title: 'Sinceridad total', fmt: (v) => `${v} vez/veces votándose a sí mismo` },
      sharpestMind: { icon: '🎯', title: 'El más acertado', fmt: (v) => `Acertó el ganador ${v} vez/veces` },
      leastBlamed: { icon: '🕊️', title: 'El más inocente', fmt: (v) => `Solo ${v} voto${v === 1 ? '' : 's'}` },
    },
  },
  en: {
    brandTitle: 'Who Is Most Likely?',
    subtitleIdle: 'Free family party game • No server',
    subtitleHosting: 'Hosting live • Keep screen open',
    subtitleConnected: 'Connected to room',
    subtitleConnecting: 'Connecting…',
    subtitleReconnecting: 'Reconnecting…',
    leave: 'Leave',
    entryHeading: 'Play with your family',
    entrySubheading:
      'No server, no accounts, 100% free. Over 105 shuffled questions every game. One phone creates a room and everyone else joins with a name.',
    tabJoin: 'Join Room',
    tabHost: 'Host New Game',
    roomCodeLabel: 'Room code',
    nameLabel: 'Your name',
    namePlaceholder: 'e.g. Mom, Uncle Leo, Manuel',
    avatarLabel: 'Pick an avatar (optional)',
    entryRoundsLabel: 'Number of rounds',
    entryLangLabel: 'Questions language',
    hostPasscodeLabel: 'Host passcode',
    hostPasscodePlaceholder: 'Enter passcode to create a room',
    errHostPasscodeRequired: 'Please enter the host passcode to create a game.',
    errHostPasscodeInvalid: 'Incorrect host passcode.',
    errCryptoUnavailable: 'Passcode verification is unavailable in this browser.',
    creatorPrefix: 'Created by ',
    roundsOption: (n) => (n === 0 ? '∞ Endless' : `${n}`),
    roundsSummary: (n) => (n === 0 ? 'Endless mode' : `${n} rounds`),
    joinBtn: 'Join Game',
    hostBtn: 'Create Family Room',
    p2pNote: 'Tip: When hosting, keep your phone screen open so family members stay connected.',
    lobbyHeading: 'Lobby',
    lobbyCount: (n) => `${n} player${n === 1 ? '' : 's'} in the room`,
    roomCodeDisplayLabel: 'Room code',
    share: 'Share',
    copyLink: 'Copy Link',
    copied: 'Invite link copied!',
    wakeLockActive: 'Screen wake lock active — keep this tab open while hosting.',
    wakeLockFallback: 'Keep this screen unlocked while hosting so players stay connected.',
    lobbyRoundsLabel: 'Number of rounds',
    langLabel: 'Questions language',
    votesVisibilityLabel: 'Results display',
    showVoters: 'Show who voted',
    anonymousVotes: 'Anonymous votes',
    customQSummary: (n) => `Add custom family questions (${n})`,
    customQPlaceholder: 'Who always steals the last slice?',
    add: 'Add',
    startGame: 'Start Game',
    needTwoPlayers: 'Need at least 2 players to start.',
    deckReady: (n, r) =>
      `${n} shuffled questions • ${r === 0 ? 'Endless rounds' : `${r} rounds`}`,
    guestWait: 'Waiting for the host to start the game…',
    roundProgress: (r, max) => (max > 0 ? `Round ${r} / ${max}` : `Round ${r}`),
    resultsRound: (r, max) =>
      max > 0 ? `Results • Round ${r} / ${max}` : `Results • Round ${r}`,
    votedCount: (v, t) => `${v} / ${t} voted`,
    votePrompt: 'Tap the player who fits this best!',
    voteLocked: 'Vote saved! You can still change it until results appear.',
    autoRevealing: 'All votes are in! Revealing results…',
    selectedTag: 'Your pick',
    revealNow: 'Reveal Results Now',
    backToLobby: 'Back to Lobby',
    nextQuestion: 'Next Question',
    seeFinalResults: '🏆 See Final Results',
    finishEarly: 'Finish & Show Awards',
    resultsGuestWait: 'Waiting for the host to continue…',
    noVotesYet: 'No votes were cast this round.',
    winnerSingle: (name) => `👑 Winner: ${name}!`,
    winnerTie: (names) => `👑 Tie: ${names}!`,
    votesLabel: (n) => `${n} vote${n === 1 ? '' : 's'}`,
    totalVotes: (n) => `${n} total vote${n === 1 ? '' : 's'}`,
    hostRole: 'Host',
    youRole: 'You',
    offlineRole: 'Offline',
    errRoomCode: 'Enter the 4-letter room code.',
    errName: 'Please enter a name.',
    errRoomNotFound: 'Room not found. Check the code or make sure the Host screen is open.',
    errHostClosed: 'The host disconnected or closed the room.',
    finalRoundsPill: (n) => `${n} round${n === 1 ? '' : 's'} played`,
    finalHeading: 'Final Ladder Board',
    finalSubheading: 'Here is how the family ranked across the game.',
    awardsHeading: 'Family Awards',
    ladderHeading: 'Full Standings',
    playAgain: 'Play Again',
    finalGuestWait: 'Waiting for the host to start another game…',
    ladderMeta: (wins, avg, self) => {
      const parts = [`${wins} crown${wins === 1 ? '' : 's'}`];
      if (avg !== null) parts.push(`${avg.toFixed(1)} s/vote`);
      if (self > 0) parts.push(`${self} self-vote${self === 1 ? '' : 's'}`);
      return parts.join(' • ');
    },
    awards: {
      mostVoted: { icon: '👑', title: 'Most Voted Overall', fmt: (v) => `${v} total vote${v === 1 ? '' : 's'}` },
      fastestVoter: { icon: '⚡', title: 'Fastest Voter', fmt: (v) => `${v.toFixed(1)} s avg` },
      bestPerson: { icon: '😇', title: 'Best Person', fmt: (v) => `${v} wholesome vote${v === 1 ? '' : 's'}` },
      funniest: { icon: '😂', title: 'Funniest', fmt: (v) => `${v} comedy vote${v === 1 ? '' : 's'}` },
      badBoy: { icon: '😈', title: 'Bad Boy / Rebel', fmt: (v) => `${v} mischievous vote${v === 1 ? '' : 's'}` },
      selfConfessed: { icon: '🪞', title: 'Self-Confessed Legend', fmt: (v) => `Voted for themselves ${v}×` },
      sharpestMind: { icon: '🎯', title: 'Sharpest Instinct', fmt: (v) => `Picked the winner ${v}×` },
      leastBlamed: { icon: '🕊️', title: 'The Innocent Angel', fmt: (v) => `Only ${v} vote${v === 1 ? '' : 's'}` },
    },
  },
};

const els = {
  brandTitle: document.getElementById('brand-title'),
  statusSubtitle: document.getElementById('status-subtitle'),
  playerPill: document.getElementById('player-pill'),
  leaveBtn: document.getElementById('leave-btn'),
  toast: document.getElementById('toast'),
  viewEntry: document.getElementById('view-entry'),
  viewLobby: document.getElementById('view-lobby'),
  viewVoting: document.getElementById('view-voting'),
  viewResults: document.getElementById('view-results'),
  viewFinal: document.getElementById('view-final'),
  entryHeading: document.getElementById('entry-heading'),
  entrySubheading: document.getElementById('entry-subheading'),
  tabJoin: document.getElementById('tab-join'),
  tabHost: document.getElementById('tab-host'),
  entryForm: document.getElementById('entry-form'),
  roomCodeGroup: document.getElementById('room-code-group'),
  roomCodeLabel: document.getElementById('room-code-label'),
  roomCodeInput: document.getElementById('room-code-input'),
  nameLabel: document.getElementById('name-label'),
  nameInput: document.getElementById('name-input'),
  avatarLabel: document.getElementById('avatar-label'),
  emojiPicker: document.getElementById('emoji-picker'),
  entryHostOptions: document.getElementById('entry-host-options'),
  hostPasscodeGroup: document.getElementById('host-passcode-group'),
  hostPasscodeLabel: document.getElementById('host-passcode-label'),
  hostPasscodeInput: document.getElementById('host-passcode-input'),
  creatorCredit: document.getElementById('creator-credit'),
  entryRoundsLabel: document.getElementById('entry-rounds-label'),
  entryRoundsPicker: document.getElementById('entry-rounds-picker'),
  entryLangLabel: document.getElementById('entry-lang-label'),
  entryLangEs: document.getElementById('entry-lang-es'),
  entryLangEn: document.getElementById('entry-lang-en'),
  entrySubmitBtn: document.getElementById('entry-submit-btn'),
  p2pNote: document.getElementById('p2p-note'),
  lobbyHeading: document.getElementById('lobby-heading'),
  lobbyCount: document.getElementById('lobby-count'),
  hostBadge: document.getElementById('host-badge'),
  roomCodeDisplayLabel: document.getElementById('room-code-display-label'),
  roomCodeDisplay: document.getElementById('room-code-display'),
  shareLinkBtn: document.getElementById('share-link-btn'),
  copyUrlBtn: document.getElementById('copy-url-btn'),
  inviteUrl: document.getElementById('invite-url'),
  hostWakeLockNote: document.getElementById('host-wakelock-note'),
  lobbyPlayers: document.getElementById('lobby-players'),
  hostPanel: document.getElementById('host-panel'),
  lobbyRoundsLabel: document.getElementById('lobby-rounds-label'),
  lobbyRoundsPicker: document.getElementById('lobby-rounds-picker'),
  langLabel: document.getElementById('lang-label'),
  langEs: document.getElementById('lang-es'),
  langEn: document.getElementById('lang-en'),
  votesVisibilityLabel: document.getElementById('votes-visibility-label'),
  toggleVotersBtn: document.getElementById('toggle-voters-btn'),
  customQSummary: document.getElementById('custom-q-summary'),
  customQForm: document.getElementById('custom-q-form'),
  customQInput: document.getElementById('custom-q-input'),
  customQTag: document.getElementById('custom-q-tag'),
  addQBtn: document.getElementById('add-q-btn'),
  customQList: document.getElementById('custom-q-list'),
  startBtn: document.getElementById('start-btn'),
  startHint: document.getElementById('start-hint'),
  guestWaitPanel: document.getElementById('guest-wait-panel'),
  guestWaitText: document.getElementById('guest-wait-text'),
  guestRoundsInfo: document.getElementById('guest-rounds-info'),
  roundPill: document.getElementById('round-pill'),
  voteProgressPill: document.getElementById('vote-progress-pill'),
  questionText: document.getElementById('question-text'),
  voteInstruction: document.getElementById('vote-instruction'),
  voteGrid: document.getElementById('vote-grid'),
  voterStatusStrip: document.getElementById('voter-status-strip'),
  votingHostControls: document.getElementById('voting-host-controls'),
  revealBtn: document.getElementById('reveal-btn'),
  votingLobbyBtn: document.getElementById('voting-lobby-btn'),
  resultsRoundPill: document.getElementById('results-round-pill'),
  resultsTotalPill: document.getElementById('results-total-pill'),
  resultsQuestion: document.getElementById('results-question'),
  winnerBanner: document.getElementById('winner-banner'),
  resultsList: document.getElementById('results-list'),
  resultsHostControls: document.getElementById('results-host-controls'),
  nextBtn: document.getElementById('next-btn'),
  finishEarlyBtn: document.getElementById('finish-early-btn'),
  resultsLobbyBtn: document.getElementById('results-lobby-btn'),
  resultsGuestWait: document.getElementById('results-guest-wait'),
  finalRoundsPill: document.getElementById('final-rounds-pill'),
  finalHeading: document.getElementById('final-heading'),
  finalSubheading: document.getElementById('final-subheading'),
  podium: document.getElementById('podium'),
  awardsHeading: document.getElementById('awards-heading'),
  awardsGrid: document.getElementById('awards-grid'),
  ladderHeading: document.getElementById('ladder-heading'),
  ladderList: document.getElementById('ladder-list'),
  finalHostControls: document.getElementById('final-host-controls'),
  playAgainBtn: document.getElementById('play-again-btn'),
  finalLobbyBtn: document.getElementById('final-lobby-btn'),
  finalGuestWait: document.getElementById('final-guest-wait'),
  confettiCanvas: document.getElementById('confetti-canvas'),
};

let entryMode = 'join';
let preferredLanguage = 'es';
let preferredRounds = DEFAULT_MAX_ROUNDS;
let selectedEmoji = AVATAR_EMOJIS[0];

let role = 'none';
let roomCode = '';
let myToken = '';
let myId = '';
let currentState = null;

let peer = null;
let hostEngine = null;
const hostConnsByPlayer = new Map();
const hostPlayerByConn = new Map();
let guestConn = null;

let autoRevealTimer = null;
let heartbeatTimer = null;
let toastTimer = null;
let wakeLockSentinel = null;
let wakeLockSupported = false;
let lastConfettiRound = 0;
let finalConfettiShown = false;

function getStrings(langOverride) {
  const lang = langOverride || currentState?.language || preferredLanguage;
  return I18N[lang === 'en' ? 'en' : 'es'];
}

function showToast(message, type = 'error') {
  if (toastTimer) clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.remove('hidden', 'info');
  if (type === 'info') els.toast.classList.add('info');
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 4200);
}

function normalizeRoomCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

function peerIdForCode(code) {
  return `${PEER_PREFIX}${code.toLowerCase()}`;
}

function buildInviteUrl(code) {
  const url = new URL(window.location.href);
  url.search = `?room=${encodeURIComponent(code)}`;
  url.hash = '';
  return url.toString();
}

function saveSession(data) {
  try {
    if (data) sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function showOnly(targetView) {
  for (const el of [els.viewEntry, els.viewLobby, els.viewVoting, els.viewResults, els.viewFinal]) {
    el.classList.toggle('hidden', el !== targetView);
  }
}

function renderRoundPicker(container, activeValue, t, onSelect) {
  container.replaceChildren();
  for (const count of ALLOWED_ROUND_OPTIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `round-pill-btn${count === activeValue ? ' active' : ''}`;
    btn.textContent = t.roundsOption(count);
    btn.addEventListener('click', () => onSelect(count));
    container.appendChild(btn);
  }
}

function renderEmojiPicker() {
  if (els.emojiPicker.childElementCount === AVATAR_EMOJIS.length) {
    for (const btn of els.emojiPicker.children) {
      const active = btn.dataset.emoji === selectedEmoji;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-checked', String(active));
    }
    return;
  }
  els.emojiPicker.replaceChildren();
  for (const emoji of AVATAR_EMOJIS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `emoji-choice${emoji === selectedEmoji ? ' selected' : ''}`;
    btn.dataset.emoji = emoji;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(emoji === selectedEmoji));
    btn.textContent = emoji;
    btn.addEventListener('click', () => {
      selectedEmoji = emoji;
      renderEmojiPicker();
    });
    els.emojiPicker.appendChild(btn);
  }
}

function renderEntry() {
  const t = getStrings(preferredLanguage);
  document.documentElement.lang = preferredLanguage;
  showOnly(els.viewEntry);
  els.brandTitle.textContent = t.brandTitle;
  els.playerPill.classList.add('hidden');
  els.leaveBtn.classList.add('hidden');
  els.statusSubtitle.textContent = t.subtitleIdle;

  els.entryHeading.textContent = t.entryHeading;
  els.entrySubheading.textContent = t.entrySubheading;
  els.tabJoin.textContent = t.tabJoin;
  els.tabHost.textContent = t.tabHost;
  els.tabJoin.classList.toggle('active', entryMode === 'join');
  els.tabHost.classList.toggle('active', entryMode === 'host');
  els.tabJoin.setAttribute('aria-selected', String(entryMode === 'join'));
  els.tabHost.setAttribute('aria-selected', String(entryMode === 'host'));

  els.roomCodeGroup.classList.toggle('hidden', entryMode !== 'join');
  els.entryHostOptions.classList.toggle('hidden', entryMode !== 'host');
  els.hostPasscodeGroup.classList.toggle('hidden', !HOST_CONFIG.enabled);
  els.hostPasscodeLabel.textContent = t.hostPasscodeLabel;
  els.hostPasscodeInput.placeholder = t.hostPasscodePlaceholder;
  els.roomCodeLabel.textContent = t.roomCodeLabel;
  els.nameLabel.textContent = t.nameLabel;
  els.nameInput.placeholder = t.namePlaceholder;
  els.avatarLabel.textContent = t.avatarLabel;
  els.entryRoundsLabel.textContent = t.entryRoundsLabel;
  els.entryLangLabel.textContent = t.entryLangLabel;
  els.entryLangEs.classList.toggle('active', preferredLanguage === 'es');
  els.entryLangEn.classList.toggle('active', preferredLanguage === 'en');
  els.entrySubmitBtn.textContent = entryMode === 'host' ? t.hostBtn : t.joinBtn;
  els.p2pNote.textContent = t.p2pNote;
  const creatorStrong = document.createElement('strong');
  creatorStrong.textContent = 'Manuel Cañas';
  els.creatorCredit.replaceChildren(t.creatorPrefix, creatorStrong);

  renderRoundPicker(els.entryRoundsPicker, preferredRounds, t, (count) => {
    preferredRounds = count;
    renderEntry();
  });
  renderEmojiPicker();
}

function renderHeader(state, t) {
  document.documentElement.lang = state.language;
  els.brandTitle.textContent = t.brandTitle;
  els.statusSubtitle.textContent = role === 'host' ? t.subtitleHosting : t.subtitleConnected;
  const me = state.players.find((p) => p.id === state.myId);
  if (me) {
    els.playerPill.textContent = `${me.emoji} ${me.name}`;
    els.playerPill.classList.remove('hidden');
    els.leaveBtn.textContent = t.leave;
    els.leaveBtn.classList.remove('hidden');
  } else {
    els.playerPill.classList.add('hidden');
    els.leaveBtn.classList.add('hidden');
  }
}

function renderLobby(state, t, isHost) {
  showOnly(els.viewLobby);
  finalConfettiShown = false;
  lastConfettiRound = 0;

  els.lobbyHeading.textContent = t.lobbyHeading;
  els.lobbyCount.textContent = t.lobbyCount(state.totalPlayers);
  els.hostBadge.classList.toggle('hidden', !isHost);

  els.roomCodeDisplayLabel.textContent = t.roomCodeDisplayLabel;
  els.roomCodeDisplay.textContent = roomCode;
  els.inviteUrl.textContent = buildInviteUrl(roomCode);
  els.copyUrlBtn.textContent = t.copyLink;
  els.shareLinkBtn.textContent = t.share;
  els.shareLinkBtn.classList.toggle('hidden', typeof navigator.share !== 'function');

  if (isHost) {
    els.hostWakeLockNote.textContent = wakeLockSupported ? t.wakeLockActive : t.wakeLockFallback;
    els.hostWakeLockNote.classList.remove('hidden');
  } else {
    els.hostWakeLockNote.classList.add('hidden');
  }

  els.lobbyPlayers.replaceChildren();
  for (const player of state.players) {
    const li = document.createElement('li');
    li.className = `player-card${player.connected ? '' : ' offline'}`;

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.style.backgroundColor = player.color;
    avatar.textContent = player.emoji;

    const dot = document.createElement('span');
    dot.className = 'presence-dot';
    avatar.appendChild(dot);

    const meta = document.createElement('div');
    meta.className = 'player-meta';

    const name = document.createElement('div');
    name.className = 'player-name';
    name.textContent = player.name;
    meta.appendChild(name);

    const roles = [];
    if (player.isHost) roles.push(t.hostRole);
    if (player.id === state.myId) roles.push(t.youRole);
    if (!player.connected) roles.push(t.offlineRole);
    if (roles.length > 0) {
      const roleEl = document.createElement('div');
      roleEl.className = 'player-role';
      roleEl.textContent = roles.join(' • ');
      meta.appendChild(roleEl);
    }

    li.append(avatar, meta);

    if (isHost && player.id !== state.myId) {
      const kick = document.createElement('button');
      kick.type = 'button';
      kick.className = 'kick-btn';
      kick.title = `Remove ${player.name}`;
      kick.setAttribute('aria-label', `Remove ${player.name}`);
      kick.textContent = '×';
      kick.addEventListener('click', () => hostRemovePlayer(player.id));
      li.appendChild(kick);
    }

    els.lobbyPlayers.appendChild(li);
  }

  els.hostPanel.classList.toggle('hidden', !isHost);
  els.guestWaitPanel.classList.toggle('hidden', isHost);
  els.guestWaitText.textContent = t.guestWait;
  els.guestRoundsInfo.textContent = t.roundsSummary(state.maxRounds);

  if (isHost) {
    els.lobbyRoundsLabel.textContent = t.lobbyRoundsLabel;
    renderRoundPicker(els.lobbyRoundsPicker, state.maxRounds, t, (count) => {
      hostUpdateSettings({ maxRounds: count });
    });

    els.langLabel.textContent = t.langLabel;
    els.langEs.classList.toggle('active', state.language === 'es');
    els.langEn.classList.toggle('active', state.language === 'en');

    els.votesVisibilityLabel.textContent = t.votesVisibilityLabel;
    els.toggleVotersBtn.textContent = state.showVoters ? t.showVoters : t.anonymousVotes;

    els.customQSummary.textContent = t.customQSummary(state.customQuestions.length);
    els.customQInput.placeholder = t.customQPlaceholder;
    els.addQBtn.textContent = t.add;

    els.customQList.replaceChildren();
    state.customQuestions.forEach((question, idx) => {
      const item = document.createElement('li');
      item.className = 'custom-q-item';
      const span = document.createElement('span');
      span.textContent = typeof question === 'string' ? question : `${question.text} [${question.tag}]`;
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'kick-btn';
      removeBtn.setAttribute('aria-label', 'Delete custom question');
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => hostDeleteQuestion(idx));
      item.append(span, removeBtn);
      els.customQList.appendChild(item);
    });

    const canStart = state.totalPlayers >= 2;
    els.startBtn.textContent = t.startGame;
    els.startBtn.disabled = !canStart;
    els.startHint.textContent = canStart
      ? t.deckReady(state.deckSize, state.maxRounds)
      : t.needTwoPlayers;
  }
}

function renderVoting(state, t, isHost) {
  showOnly(els.viewVoting);
  finalConfettiShown = false;

  els.roundPill.textContent = t.roundProgress(state.roundNumber, state.maxRounds);
  els.voteProgressPill.textContent = t.votedCount(state.votesCount, state.totalPlayers);
  els.questionText.textContent = state.currentQuestion || '';

  if (state.autoRevealing) {
    els.voteInstruction.textContent = t.autoRevealing;
  } else if (state.myVote) {
    els.voteInstruction.textContent = t.voteLocked;
  } else {
    els.voteInstruction.textContent = t.votePrompt;
  }

  els.voteGrid.replaceChildren();
  for (const player of state.players) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isSelected = state.myVote === player.id;
    btn.className = `vote-card${isSelected ? ' selected' : ''}`;
    btn.setAttribute('aria-pressed', String(isSelected));

    const avatar = document.createElement('div');
    avatar.className = 'vote-avatar';
    avatar.style.backgroundColor = player.color;
    avatar.textContent = player.emoji;

    const name = document.createElement('div');
    name.className = 'vote-name';
    name.textContent = player.name;

    btn.append(avatar, name);

    if (isSelected) {
      const tag = document.createElement('span');
      tag.className = 'vote-tag';
      tag.textContent = t.selectedTag;
      btn.appendChild(tag);
    }

    btn.addEventListener('click', () => handleVote(player.id));
    els.voteGrid.appendChild(btn);
  }

  els.voterStatusStrip.replaceChildren();
  for (const player of state.players) {
    const chip = document.createElement('span');
    chip.className = `status-chip${player.hasVoted ? ' voted' : ''}`;
    chip.textContent = `${player.hasVoted ? '✓' : '…'} ${player.name}`;
    els.voterStatusStrip.appendChild(chip);
  }

  els.votingHostControls.classList.toggle('hidden', !isHost);
  els.revealBtn.textContent = t.revealNow;
  els.votingLobbyBtn.textContent = t.backToLobby;
}

function renderResults(state, t, isHost) {
  showOnly(els.viewResults);
  const results = state.results;
  els.resultsRoundPill.textContent = t.resultsRound(state.roundNumber, state.maxRounds);
  els.resultsTotalPill.textContent = t.totalVotes(results?.totalVotes ?? 0);
  els.resultsQuestion.textContent = state.currentQuestion || '';

  const winners = (results?.ranking || []).filter((r) => results.winners.includes(r.playerId));
  if (winners.length === 0) {
    els.winnerBanner.textContent = t.noVotesYet;
  } else if (winners.length === 1) {
    els.winnerBanner.textContent = t.winnerSingle(`${winners[0].emoji} ${winners[0].name}`);
  } else {
    const names = winners.map((w) => `${w.emoji} ${w.name}`).join(' & ');
    els.winnerBanner.textContent = t.winnerTie(names);
  }
  els.winnerBanner.classList.remove('hidden');

  const maxVotes = Math.max(results?.maxVotes ?? 0, 1);
  els.resultsList.replaceChildren();

  for (const entry of results?.ranking || []) {
    const isWinner = results.winners.includes(entry.playerId);
    const li = document.createElement('li');
    li.className = `result-row${isWinner ? ' winner' : ''}`;

    const top = document.createElement('div');
    top.className = 'result-top';

    const identity = document.createElement('div');
    identity.className = 'result-identity';

    const badge = document.createElement('span');
    badge.className = 'avatar';
    badge.style.backgroundColor = entry.color;
    badge.textContent = entry.emoji;

    const name = document.createElement('span');
    name.className = 'result-name';
    name.textContent = isWinner ? `👑 ${entry.name}` : entry.name;

    identity.append(badge, name);

    const score = document.createElement('span');
    score.className = 'result-score';
    score.textContent = t.votesLabel(entry.votes);

    top.append(identity, score);

    const track = document.createElement('div');
    track.className = 'bar-track';

    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.backgroundColor = entry.color;
    fill.style.width = `${entry.votes > 0 ? Math.max(8, Math.round((entry.votes / maxVotes) * 100)) : 0}%`;
    track.appendChild(fill);

    li.append(top, track);

    if (Array.isArray(entry.voters) && entry.voters.length > 0) {
      const chips = document.createElement('div');
      chips.className = 'voter-chips';
      for (const voter of entry.voters) {
        const chip = document.createElement('span');
        chip.className = 'voter-chip';
        chip.textContent = `${voter.emoji} ${voter.name}`;
        chips.appendChild(chip);
      }
      li.appendChild(chips);
    }

    els.resultsList.appendChild(li);
  }

  els.resultsHostControls.classList.toggle('hidden', !isHost);
  els.nextBtn.textContent = state.isFinalRound ? t.seeFinalResults : t.nextQuestion;
  els.finishEarlyBtn.textContent = t.finishEarly;
  els.finishEarlyBtn.classList.toggle('hidden', Boolean(state.isFinalRound));
  els.resultsLobbyBtn.textContent = t.backToLobby;
  els.resultsGuestWait.classList.toggle('hidden', isHost);
  els.resultsGuestWait.textContent = t.resultsGuestWait;

  if (winners.length > 0 && state.roundNumber > lastConfettiRound) {
    lastConfettiRound = state.roundNumber;
    launchConfetti(60);
  }
}

function renderFinal(state, t, isHost) {
  showOnly(els.viewFinal);
  const summary = state.finalSummary;
  if (!summary) return;

  els.finalRoundsPill.textContent = t.finalRoundsPill(summary.roundsPlayed);
  els.finalHeading.textContent = t.finalHeading;
  els.finalSubheading.textContent = t.finalSubheading;
  els.awardsHeading.textContent = t.awardsHeading;
  els.ladderHeading.textContent = t.ladderHeading;

  // Top 3 podium
  els.podium.replaceChildren();
  const medals = ['🥇', '🥈', '🥉'];
  const topThree = summary.leaderboard.slice(0, 3);
  topThree.forEach((player, index) => {
    const slot = document.createElement('div');
    slot.className = `podium-slot place-${index + 1}`;

    const medal = document.createElement('div');
    medal.className = 'podium-medal';
    medal.textContent = medals[index];

    const avatar = document.createElement('div');
    avatar.className = 'podium-avatar';
    avatar.style.backgroundColor = player.color;
    avatar.textContent = player.emoji;

    const name = document.createElement('div');
    name.className = 'podium-name';
    name.textContent = player.name;

    const stat = document.createElement('div');
    stat.className = 'podium-stat';
    stat.textContent = t.votesLabel(player.totalVotesReceived);

    slot.append(medal, avatar, name, stat);
    els.podium.appendChild(slot);
  });

  // Awards grid
  els.awardsGrid.replaceChildren();
  const awardKeys = [
    'mostVoted',
    'fastestVoter',
    'bestPerson',
    'funniest',
    'badBoy',
    'selfConfessed',
    'sharpestMind',
    'leastBlamed',
  ];
  for (const key of awardKeys) {
    const data = summary.awards?.[key];
    const meta = t.awards[key];
    if (!data || !meta || data.winners.length === 0) continue;

    const card = document.createElement('div');
    card.className = 'award-card';

    const top = document.createElement('div');
    top.className = 'award-top';
    const icon = document.createElement('span');
    icon.className = 'award-icon';
    icon.textContent = meta.icon;
    const title = document.createElement('span');
    title.className = 'award-title';
    title.textContent = meta.title;
    top.append(icon, title);

    const winner = document.createElement('div');
    winner.className = 'award-winner';
    winner.textContent = data.winners.map((w) => `${w.emoji} ${w.name}`).join(' & ');

    const metric = document.createElement('div');
    metric.className = 'award-metric';
    metric.textContent = meta.fmt(data.value);

    card.append(top, winner, metric);
    els.awardsGrid.appendChild(card);
  }

  // Full ladder
  els.ladderList.replaceChildren();
  summary.leaderboard.forEach((player, idx) => {
    const li = document.createElement('li');
    li.className = 'ladder-row';

    const top = document.createElement('div');
    top.className = 'ladder-top';

    const rank = document.createElement('div');
    rank.className = 'ladder-rank';
    rank.textContent = idx < 3 ? medals[idx] : `#${idx + 1}`;

    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.style.backgroundColor = player.color;
    avatar.textContent = player.emoji;

    const info = document.createElement('div');
    info.className = 'ladder-info';
    const name = document.createElement('div');
    name.className = 'ladder-name';
    name.textContent = player.name;
    const meta = document.createElement('div');
    meta.className = 'ladder-stats';
    meta.textContent = t.ladderMeta(player.roundsWon, player.avgVoteSeconds, player.selfVotes);
    info.append(name, meta);

    const score = document.createElement('div');
    score.className = 'ladder-score';
    score.textContent = t.votesLabel(player.totalVotesReceived);

    top.append(rank, avatar, info, score);
    li.appendChild(top);

    if (player.wonQuestions.length > 0) {
      const tags = document.createElement('div');
      tags.className = 'won-q-tags';
      for (const q of player.wonQuestions) {
        const tag = document.createElement('span');
        tag.className = 'won-q-tag';
        tag.textContent = q;
        tags.appendChild(tag);
      }
      li.appendChild(tags);
    }

    els.ladderList.appendChild(li);
  });

  els.finalHostControls.classList.toggle('hidden', !isHost);
  els.playAgainBtn.textContent = t.playAgain;
  els.finalLobbyBtn.textContent = t.backToLobby;
  els.finalGuestWait.classList.toggle('hidden', isHost);
  els.finalGuestWait.textContent = t.finalGuestWait;

  if (!finalConfettiShown) {
    finalConfettiShown = true;
    launchConfetti(120);
  }
}

function render(state) {
  currentState = state;
  const t = getStrings(state.language);
  renderHeader(state, t);
  const isHost = role === 'host';
  if (state.phase === 'lobby') {
    renderLobby(state, t, isHost);
  } else if (state.phase === 'voting') {
    renderVoting(state, t, isHost);
  } else if (state.phase === 'results') {
    renderResults(state, t, isHost);
  } else {
    renderFinal(state, t, isHost);
  }
}

function launchConfetti(count = 70) {
  const canvas = els.confettiCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ['#ffb703', '#ff7a59', '#2dd4bf', '#a855f7', '#fb7185', '#34d399'];
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: -20 - Math.random() * 180,
    size: 5 + Math.random() * 6,
    vy: 2.5 + Math.random() * 3.8,
    vx: (Math.random() - 0.5) * 2.4,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  let frames = 0;
  function tick() {
    frames += 1;
    ctx.clearRect(0, 0, width, height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.y < height + 20) alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (alive && frames < 190) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  }
  requestAnimationFrame(tick);
}

/* ==================== HOST LOGIC ==================== */

async function requestWakeLock() {
  if (!('wakeLock' in navigator)) return;
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    wakeLockSupported = true;
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
    });
    if (currentState) render(currentState);
  } catch {
    wakeLockSupported = false;
  }
}

function releaseWakeLock() {
  if (wakeLockSentinel) {
    wakeLockSentinel.release().catch(() => {});
    wakeLockSentinel = null;
  }
}

function cancelAutoReveal() {
  if (autoRevealTimer !== null) {
    clearTimeout(autoRevealTimer);
    autoRevealTimer = null;
  }
}

function scheduleAutoReveal() {
  cancelAutoReveal();
  autoRevealTimer = setTimeout(() => {
    autoRevealTimer = null;
    if (hostEngine && hostEngine.phase === 'voting' && hostEngine.haveAllActivePlayersVoted()) {
      hostEngine.revealResults(null);
      hostBroadcast();
    }
  }, AUTO_REVEAL_DELAY_MS);
}

function hostBroadcast() {
  if (!hostEngine) return;
  const extra = { autoRevealing: autoRevealTimer !== null };
  render(hostEngine.getSnapshot(myId, extra));

  for (const [playerId, conn] of hostConnsByPlayer.entries()) {
    if (conn.open) {
      try {
        conn.send({ type: 'state', state: hostEngine.getSnapshot(playerId, extra) });
      } catch {
        // Handled by close/error handlers.
      }
    }
  }
}

function attachHostConnection(conn) {
  conn.on('data', (msg) => {
    if (!hostEngine || !msg || typeof msg !== 'object') return;
    try {
      if (msg.type === 'ping') {
        conn.send({ type: 'pong' });
        return;
      }

      if (msg.type === 'join') {
        const { playerId, token } = hostEngine.joinPlayer(msg.name, msg.emoji);
        const oldConn = hostConnsByPlayer.get(playerId);
        if (oldConn && oldConn !== conn) {
          hostPlayerByConn.delete(oldConn);
          try { oldConn.close(); } catch {}
        }
        hostConnsByPlayer.set(playerId, conn);
        hostPlayerByConn.set(conn, playerId);
        cancelAutoReveal();
        conn.send({
          type: 'joined',
          playerId,
          token,
          state: hostEngine.getSnapshot(playerId, { autoRevealing: false }),
        });
        hostBroadcast();
        return;
      }

      if (msg.type === 'reconnect') {
        const player = hostEngine.getPlayerByToken(msg.token);
        if (!player) {
          conn.send({ type: 'session_invalid', message: 'Session expired. Please join again.' });
          return;
        }
        const oldConn = hostConnsByPlayer.get(player.id);
        if (oldConn && oldConn !== conn) {
          hostPlayerByConn.delete(oldConn);
          try { oldConn.close(); } catch {}
        }
        hostConnsByPlayer.set(player.id, conn);
        hostPlayerByConn.set(conn, player.id);
        hostEngine.setConnected(player.id, true);
        conn.send({
          type: 'joined',
          playerId: player.id,
          token: msg.token,
          state: hostEngine.getSnapshot(player.id, { autoRevealing: autoRevealTimer !== null }),
        });
        hostBroadcast();
        return;
      }

      if (msg.type === 'vote') {
        const { allVoted } = hostEngine.castVote(msg.token, msg.targetId);
        if (allVoted) {
          scheduleAutoReveal();
        } else {
          cancelAutoReveal();
        }
        hostBroadcast();
        return;
      }

      if (msg.type === 'leave') {
        const player = hostEngine.requirePlayer(msg.token);
        hostEngine.removePlayer(msg.token, player.id);
        hostConnsByPlayer.delete(player.id);
        hostPlayerByConn.delete(conn);
        if (hostEngine.phase === 'voting' && hostEngine.haveAllActivePlayersVoted()) {
          scheduleAutoReveal();
        } else {
          cancelAutoReveal();
        }
        hostBroadcast();
        try { conn.close(); } catch {}
      }
    } catch (err) {
      const message = err instanceof GameError ? err.message : 'Action failed.';
      try { conn.send({ type: 'error', message }); } catch {}
    }
  });

  const handleClose = () => {
    const playerId = hostPlayerByConn.get(conn);
    hostPlayerByConn.delete(conn);
    if (playerId && hostConnsByPlayer.get(playerId) === conn) {
      hostConnsByPlayer.delete(playerId);
      if (hostEngine && hostEngine.setConnected(playerId, false)) {
        hostBroadcast();
      }
    }
  };

  conn.on('close', handleClose);
  conn.on('error', handleClose);
}

function startHostingRoom(name, emoji, lang, maxRounds, attempt = 1) {
  if (typeof window.Peer !== 'function') {
    showToast('Could not load WebRTC library. Please refresh and try again.');
    els.entrySubmitBtn.disabled = false;
    return;
  }

  const candidateCode = generateRoomCode();
  const id = peerIdForCode(candidateCode);
  const t = getStrings(lang);
  els.statusSubtitle.textContent = t.subtitleConnecting;

  const newPeer = new window.Peer(id, { config: ICE_CONFIG });
  let settled = false;

  newPeer.on('open', () => {
    settled = true;
    peer = newPeer;
    role = 'host';
    roomCode = candidateCode;
    hostEngine = new GameEngine();
    hostEngine.language = lang;
    hostEngine.maxRounds = maxRounds;
    const { playerId, token } = hostEngine.joinPlayer(name, emoji);
    myId = playerId;
    myToken = token;
    els.entrySubmitBtn.disabled = false;

    const url = new URL(window.location.href);
    url.search = `?room=${encodeURIComponent(roomCode)}`;
    window.history.replaceState({}, '', url);

    requestWakeLock();
    hostBroadcast();
  });

  newPeer.on('connection', attachHostConnection);

  newPeer.on('disconnected', () => {
    if (!newPeer.destroyed) {
      els.statusSubtitle.textContent = getStrings().subtitleReconnecting;
      setTimeout(() => {
        if (!newPeer.destroyed && newPeer.disconnected) {
          newPeer.reconnect();
        }
      }, 1500);
    }
  });

  newPeer.on('error', (err) => {
    if (!settled && err.type === 'unavailable-id' && attempt < MAX_ROOM_ATTEMPTS) {
      settled = true;
      newPeer.destroy();
      startHostingRoom(name, emoji, lang, maxRounds, attempt + 1);
      return;
    }
    els.entrySubmitBtn.disabled = false;
    showToast(`Connection error: ${err.type || err.message}`);
    if (!settled) {
      newPeer.destroy();
      renderEntry();
    }
  });
}

function hostUpdateSettings(settings) {
  if (!hostEngine) return;
  try {
    hostEngine.updateSettings(myToken, settings);
    preferredLanguage = hostEngine.language;
    preferredRounds = hostEngine.maxRounds;
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

function hostRemovePlayer(targetId) {
  if (!hostEngine) return;
  try {
    hostEngine.removePlayer(myToken, targetId);
    const conn = hostConnsByPlayer.get(targetId);
    hostConnsByPlayer.delete(targetId);
    if (conn) {
      hostPlayerByConn.delete(conn);
      try {
        conn.send({ type: 'kicked' });
        conn.close();
      } catch {}
    }
    if (hostEngine.phase === 'voting' && hostEngine.haveAllActivePlayersVoted()) {
      scheduleAutoReveal();
    } else {
      cancelAutoReveal();
    }
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

function hostAddQuestion(question, tag) {
  if (!hostEngine) return;
  try {
    hostEngine.addCustomQuestion(myToken, question, tag);
    els.customQInput.value = '';
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

function hostDeleteQuestion(index) {
  if (!hostEngine) return;
  try {
    hostEngine.removeCustomQuestion(myToken, index);
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

function hostStartRound() {
  if (!hostEngine) return;
  try {
    cancelAutoReveal();
    hostEngine.startNextRound(myToken);
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

function hostNextOrFinish() {
  if (!hostEngine) return;
  if (hostEngine.maxRounds > 0 && hostEngine.roundNumber >= hostEngine.maxRounds) {
    hostFinishGame();
  } else {
    hostStartRound();
  }
}

function hostFinishGame() {
  if (!hostEngine) return;
  try {
    cancelAutoReveal();
    hostEngine.finishGame(myToken);
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

function hostReveal() {
  if (!hostEngine) return;
  try {
    cancelAutoReveal();
    hostEngine.revealResults(myToken);
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

function hostReturnToLobby() {
  if (!hostEngine) return;
  try {
    cancelAutoReveal();
    hostEngine.returnToLobby(myToken);
    hostBroadcast();
  } catch (err) {
    showToast(err.message);
  }
}

/* ==================== GUEST LOGIC ==================== */

function startGuestHeartbeat() {
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    if (guestConn?.open) {
      try { guestConn.send({ type: 'ping' }); } catch {}
    }
  }, HEARTBEAT_MS);
}

function joinRoomAsGuest(code, joinPayload) {
  if (typeof window.Peer !== 'function') {
    showToast('Could not load WebRTC library. Please refresh and try again.');
    els.entrySubmitBtn.disabled = false;
    return;
  }

  const t = getStrings();
  els.statusSubtitle.textContent = t.subtitleConnecting;
  cleanupConnection(false);

  const newPeer = new window.Peer({ config: ICE_CONFIG });
  peer = newPeer;
  roomCode = code;
  role = 'guest';
  let joinedConfirmed = false;

  newPeer.on('open', () => {
    const conn = newPeer.connect(peerIdForCode(code), { reliable: true });
    guestConn = conn;

    conn.on('open', () => {
      conn.send(joinPayload);
      startGuestHeartbeat();
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'pong') return;

      if (msg.type === 'joined') {
        joinedConfirmed = true;
        myId = msg.playerId;
        myToken = msg.token;
        els.entrySubmitBtn.disabled = false;
        saveSession({ role: 'guest', roomCode: code, token: myToken });
        const url = new URL(window.location.href);
        url.search = `?room=${encodeURIComponent(code)}`;
        window.history.replaceState({}, '', url);
        render(msg.state);
        return;
      }

      if (msg.type === 'state') {
        render(msg.state);
        return;
      }

      if (msg.type === 'error') {
        els.entrySubmitBtn.disabled = false;
        showToast(msg.message);
        return;
      }

      if (msg.type === 'session_invalid' || msg.type === 'kicked') {
        saveSession(null);
        cleanupConnection(true);
        showToast(msg.type === 'kicked' ? 'You were removed from the room.' : msg.message);
      }
    });

    conn.on('close', () => {
      if (role !== 'guest') return;
      if (joinedConfirmed) {
        els.statusSubtitle.textContent = getStrings().subtitleReconnecting;
        showToast(getStrings().errHostClosed);
      }
    });

    conn.on('error', () => {
      els.entrySubmitBtn.disabled = false;
      showToast(getStrings().errRoomNotFound);
    });
  });

  newPeer.on('error', (err) => {
    els.entrySubmitBtn.disabled = false;
    if (err.type === 'peer-unavailable') {
      showToast(getStrings().errRoomNotFound);
    } else {
      showToast(`Connection error: ${err.type || err.message}`);
    }
    if (!joinedConfirmed) {
      cleanupConnection(true);
    }
  });
}

function cleanupConnection(resetUi) {
  cancelAutoReveal();
  releaseWakeLock();
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (guestConn) {
    try { guestConn.close(); } catch {}
    guestConn = null;
  }
  for (const conn of hostConnsByPlayer.values()) {
    try { conn.close(); } catch {}
  }
  hostConnsByPlayer.clear();
  hostPlayerByConn.clear();
  if (peer) {
    try { peer.destroy(); } catch {}
    peer = null;
  }
  hostEngine = null;
  role = 'none';
  myId = '';
  myToken = '';
  currentState = null;
  lastConfettiRound = 0;
  finalConfettiShown = false;

  if (resetUi) renderEntry();
}

/* ==================== SHARED UI HANDLERS ==================== */

function handleVote(targetId) {
  if (role === 'host' && hostEngine) {
    try {
      const { allVoted } = hostEngine.castVote(myToken, targetId);
      if (allVoted) scheduleAutoReveal();
      else cancelAutoReveal();
      hostBroadcast();
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (role === 'guest' && guestConn?.open) {
    guestConn.send({ type: 'vote', token: myToken, targetId });
  }
}

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyHostPasscode(entered) {
  if (!HOST_CONFIG.enabled) return { ok: true };
  const t = getStrings(preferredLanguage);
  const trimmed = String(entered || '').trim();
  if (!trimmed) {
    return { ok: false, message: t.errHostPasscodeRequired };
  }
  if (!globalThis.crypto?.subtle) {
    return { ok: false, message: t.errCryptoUnavailable };
  }
  const encoded = new TextEncoder().encode(`${HOST_CONFIG.salt}:${trimmed}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  const computedHex = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (!timingSafeHexEqual(computedHex, HOST_CONFIG.hash)) {
    return { ok: false, message: t.errHostPasscodeInvalid };
  }
  return { ok: true };
}

async function handleEntrySubmit(event) {
  event.preventDefault();
  const t = getStrings(preferredLanguage);
  const name = els.nameInput.value.trim();
  if (!name) {
    showToast(t.errName);
    els.nameInput.focus();
    return;
  }

  if (entryMode === 'host') {
    els.entrySubmitBtn.disabled = true;
    const check = await verifyHostPasscode(els.hostPasscodeInput.value);
    if (!check.ok) {
      els.entrySubmitBtn.disabled = false;
      showToast(check.message);
      els.hostPasscodeInput.focus();
      return;
    }
    els.hostPasscodeInput.value = '';
    startHostingRoom(name, selectedEmoji, preferredLanguage, preferredRounds);
    return;
  }

  const code = normalizeRoomCode(els.roomCodeInput.value);
  if (code.length !== 4) {
    showToast(t.errRoomCode);
    els.roomCodeInput.focus();
    return;
  }
  els.entrySubmitBtn.disabled = true;
  joinRoomAsGuest(code, { type: 'join', name, emoji: selectedEmoji });
}

function handleLeave() {
  if (role === 'guest' && guestConn?.open && myToken) {
    try { guestConn.send({ type: 'leave', token: myToken }); } catch {}
  }
  saveSession(null);
  roomCode = '';
  const url = new URL(window.location.href);
  url.search = '';
  window.history.replaceState({}, '', url);
  cleanupConnection(true);
}

async function handleCopyUrl() {
  const url = buildInviteUrl(roomCode);
  const t = getStrings();
  try {
    await navigator.clipboard.writeText(url);
    showToast(t.copied, 'info');
  } catch {
    showToast(url, 'info');
  }
}

async function handleShareUrl() {
  const url = buildInviteUrl(roomCode);
  try {
    await navigator.share({
      title: '¿Quién es más probable? — Juego Familiar',
      text: `¡Únete al juego familiar! Código de sala: ${roomCode}`,
      url,
    });
  } catch {
    // Cancelled.
  }
}

els.tabJoin.addEventListener('click', () => {
  entryMode = 'join';
  renderEntry();
});
els.tabHost.addEventListener('click', () => {
  entryMode = 'host';
  renderEntry();
});
els.entryLangEs.addEventListener('click', () => {
  preferredLanguage = 'es';
  renderEntry();
});
els.entryLangEn.addEventListener('click', () => {
  preferredLanguage = 'en';
  renderEntry();
});
els.roomCodeInput.addEventListener('input', () => {
  els.roomCodeInput.value = normalizeRoomCode(els.roomCodeInput.value);
});
els.entryForm.addEventListener('submit', handleEntrySubmit);
els.leaveBtn.addEventListener('click', handleLeave);
els.copyUrlBtn.addEventListener('click', handleCopyUrl);
els.shareLinkBtn.addEventListener('click', handleShareUrl);
els.langEs.addEventListener('click', () => hostUpdateSettings({ language: 'es' }));
els.langEn.addEventListener('click', () => hostUpdateSettings({ language: 'en' }));
els.toggleVotersBtn.addEventListener('click', () => {
  hostUpdateSettings({ showVoters: !hostEngine?.showVoters });
});
els.customQForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = els.customQInput.value.trim();
  if (q) hostAddQuestion(q, els.customQTag?.value);
});
els.startBtn.addEventListener('click', hostStartRound);
els.revealBtn.addEventListener('click', hostReveal);
els.votingLobbyBtn.addEventListener('click', hostReturnToLobby);
els.nextBtn.addEventListener('click', hostNextOrFinish);
els.finishEarlyBtn.addEventListener('click', hostFinishGame);
els.resultsLobbyBtn.addEventListener('click', hostReturnToLobby);
els.playAgainBtn.addEventListener('click', hostStartRound);
els.finalLobbyBtn.addEventListener('click', hostReturnToLobby);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && role === 'host') {
    requestWakeLock();
    if (peer && !peer.destroyed && peer.disconnected) {
      peer.reconnect();
    }
  }
});

const params = new URLSearchParams(window.location.search);
const urlRoom = normalizeRoomCode(params.get('room'));
const saved = loadSession();

if (urlRoom) {
  els.roomCodeInput.value = urlRoom;
  entryMode = 'join';
}

renderEntry();

if (saved && saved.role === 'guest' && saved.roomCode && saved.token && (!urlRoom || urlRoom === saved.roomCode)) {
  joinRoomAsGuest(saved.roomCode, { type: 'reconnect', token: saved.token });
}
