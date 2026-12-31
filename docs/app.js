import { AVATAR_EMOJIS, GameEngine, GameError, generateRoomCode } from './game-engine.js';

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
  en: {
    subtitleIdle: 'Free family party game • No server',
    subtitleHosting: 'Hosting live • Keep screen open',
    subtitleConnected: 'Connected to room',
    subtitleConnecting: 'Connecting…',
    subtitleReconnecting: 'Reconnecting…',
    leave: 'Leave',
    entryHeading: 'Play with your family',
    entrySubheading:
      'No server, no accounts, 100% free. One phone creates a room and shares the link — everyone else just enters a name and taps who fits each question!',
    tabJoin: 'Join Room',
    tabHost: 'Host New Game',
    roomCodeLabel: 'Room code',
    nameLabel: 'Your name',
    namePlaceholder: 'e.g. Mom, Uncle Leo, Manuel',
    avatarLabel: 'Pick an avatar (optional)',
    entryLangLabel: 'Questions language',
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
    langLabel: 'Questions language',
    votesVisibilityLabel: 'Results display',
    showVoters: 'Show who voted',
    anonymousVotes: 'Anonymous votes',
    customQSummary: (n) => `Add custom family questions (${n})`,
    customQPlaceholder: 'Who always steals the last slice?',
    add: 'Add',
    startGame: 'Start Game',
    needTwoPlayers: 'Need at least 2 players to start.',
    deckReady: (n) => `${n} questions shuffled and ready!`,
    guestWait: 'Waiting for the host to start the game…',
    round: (n) => `Round ${n}`,
    resultsRound: (n) => `Round ${n} Results`,
    votedCount: (v, t) => `${v} / ${t} voted`,
    votePrompt: 'Tap the player who fits this best!',
    voteLocked: 'Vote saved! You can still change it until results appear.',
    autoRevealing: 'All votes are in! Revealing results…',
    selectedTag: 'Your pick',
    revealNow: 'Reveal Results Now',
    backToLobby: 'Back to Lobby',
    nextQuestion: 'Next Question',
    resultsGuestWait: 'Waiting for the host to draw the next question…',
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
  },
  es: {
    subtitleIdle: 'Juego familiar gratis • Sin servidor',
    subtitleHosting: 'Anfitrión en vivo • Mantén la pantalla abierta',
    subtitleConnected: 'Conectado a la sala',
    subtitleConnecting: 'Conectando…',
    subtitleReconnecting: 'Reconectando…',
    leave: 'Salir',
    entryHeading: 'Juega con tu familia',
    entrySubheading:
      'Sin servidor, sin cuentas y 100% gratis. Un móvil crea la sala y comparte el enlace; el resto solo pone un nombre y vota.',
    tabJoin: 'Unirse a sala',
    tabHost: 'Crear partida',
    roomCodeLabel: 'Código de sala',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'ej. Mamá, Tío Leo, Manuel',
    avatarLabel: 'Elige un avatar (opcional)',
    entryLangLabel: 'Idioma de las preguntas',
    joinBtn: 'Entrar al juego',
    hostBtn: 'Crear sala familiar',
    p2pNote: 'Consejo: al crear la sala, mantén esta pantalla abierta para que todos sigan conectados.',
    lobbyHeading: 'Sala de espera',
    lobbyCount: (n) => `${n} jugador${n === 1 ? '' : 'es'} en la sala`,
    roomCodeDisplayLabel: 'Código de sala',
    share: 'Compartir',
    copyLink: 'Copiar enlace',
    copied: '¡Enlace copiado!',
    wakeLockActive: 'Pantalla bloqueada en activo: mantén esta pestaña abierta.',
    wakeLockFallback: 'Mantén la pantalla encendida mientras haces de anfitrión.',
    langLabel: 'Idioma de las preguntas',
    votesVisibilityLabel: 'Resultados',
    showVoters: 'Mostrar quién votó',
    anonymousVotes: 'Votos anónimos',
    customQSummary: (n) => `Añadir preguntas personalizadas (${n})`,
    customQPlaceholder: '¿Quién se come siempre el último trozo?',
    add: 'Añadir',
    startGame: 'Empezar juego',
    needTwoPlayers: 'Se necesitan al menos 2 jugadores para empezar.',
    deckReady: (n) => `¡${n} preguntas mezcladas y listas!`,
    guestWait: 'Esperando a que el anfitrión empiece el juego…',
    round: (n) => `Ronda ${n}`,
    resultsRound: (n) => `Resultados • Ronda ${n}`,
    votedCount: (v, t) => `${v} / ${t} han votado`,
    votePrompt: '¡Pulsa en la persona que mejor encaje!',
    voteLocked: '¡Voto guardado! Puedes cambiarlo hasta que salgan los resultados.',
    autoRevealing: '¡Todos han votado! Revelando resultados…',
    selectedTag: 'Tu voto',
    revealNow: 'Revelar resultados ahora',
    backToLobby: 'Volver a la sala',
    nextQuestion: 'Siguiente pregunta',
    resultsGuestWait: 'Esperando a que el anfitrión saque la siguiente pregunta…',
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
  },
};

const els = {
  statusSubtitle: document.getElementById('status-subtitle'),
  playerPill: document.getElementById('player-pill'),
  leaveBtn: document.getElementById('leave-btn'),
  toast: document.getElementById('toast'),
  viewEntry: document.getElementById('view-entry'),
  viewLobby: document.getElementById('view-lobby'),
  viewVoting: document.getElementById('view-voting'),
  viewResults: document.getElementById('view-results'),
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
  entryLangGroup: document.getElementById('entry-lang-group'),
  entryLangLabel: document.getElementById('entry-lang-label'),
  entryLangEn: document.getElementById('entry-lang-en'),
  entryLangEs: document.getElementById('entry-lang-es'),
  entrySubmitBtn: document.getElementById('entry-submit-btn'),
  p2pNote: document.getElementById('p2p-note'),
  lobbyHeading: document.getElementById('lobby-heading'),
  lobbyCount: document.getElementById('lobby-count'),
  hostBadge: document.getElementById('host-badge'),
  shareBox: document.getElementById('share-box'),
  roomCodeDisplayLabel: document.getElementById('room-code-display-label'),
  roomCodeDisplay: document.getElementById('room-code-display'),
  shareLinkBtn: document.getElementById('share-link-btn'),
  copyUrlBtn: document.getElementById('copy-url-btn'),
  inviteUrl: document.getElementById('invite-url'),
  hostWakeLockNote: document.getElementById('host-wakelock-note'),
  lobbyPlayers: document.getElementById('lobby-players'),
  hostPanel: document.getElementById('host-panel'),
  langLabel: document.getElementById('lang-label'),
  langEn: document.getElementById('lang-en'),
  langEs: document.getElementById('lang-es'),
  votesVisibilityLabel: document.getElementById('votes-visibility-label'),
  toggleVotersBtn: document.getElementById('toggle-voters-btn'),
  customQSummary: document.getElementById('custom-q-summary'),
  customQForm: document.getElementById('custom-q-form'),
  customQInput: document.getElementById('custom-q-input'),
  addQBtn: document.getElementById('add-q-btn'),
  customQList: document.getElementById('custom-q-list'),
  startBtn: document.getElementById('start-btn'),
  startHint: document.getElementById('start-hint'),
  guestWaitPanel: document.getElementById('guest-wait-panel'),
  guestWaitText: document.getElementById('guest-wait-text'),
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
  resultsLobbyBtn: document.getElementById('results-lobby-btn'),
  resultsGuestWait: document.getElementById('results-guest-wait'),
  confettiCanvas: document.getElementById('confetti-canvas'),
};

let entryMode = 'join'; // 'join' | 'host'
let preferredLanguage = 'en';
let selectedEmoji = AVATAR_EMOJIS[0];

/** @type {'none' | 'host' | 'guest'} */
let role = 'none';
let roomCode = '';
let myToken = '';
let myId = '';
let currentState = null;

/** @type {import('peerjs').Peer | null} */
let peer = null;
/** @type {GameEngine | null} */
let hostEngine = null;
/** @type {Map<string, any>} playerId -> DataConnection */
const hostConnsByPlayer = new Map();
/** @type {Map<any, string>} DataConnection -> playerId */
const hostPlayerByConn = new Map();
/** @type {any | null} */
let guestConn = null;

let autoRevealTimer = null;
let heartbeatTimer = null;
let toastTimer = null;
let wakeLockSentinel = null;
let wakeLockSupported = false;
let lastConfettiRound = 0;

function getStrings(langOverride) {
  const lang = langOverride || currentState?.language || preferredLanguage;
  return I18N[lang === 'es' ? 'es' : 'en'];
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
    if (data) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors in private browsing.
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
  for (const el of [els.viewEntry, els.viewLobby, els.viewVoting, els.viewResults]) {
    el.classList.toggle('hidden', el !== targetView);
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
  showOnly(els.viewEntry);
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
  els.entryLangGroup.classList.toggle('hidden', entryMode !== 'host');
  els.roomCodeLabel.textContent = t.roomCodeLabel;
  els.nameLabel.textContent = t.nameLabel;
  els.nameInput.placeholder = t.namePlaceholder;
  els.avatarLabel.textContent = t.avatarLabel;
  els.entryLangLabel.textContent = t.entryLangLabel;
  els.entryLangEn.classList.toggle('active', preferredLanguage === 'en');
  els.entryLangEs.classList.toggle('active', preferredLanguage === 'es');
  els.entrySubmitBtn.textContent = entryMode === 'host' ? t.hostBtn : t.joinBtn;
  els.p2pNote.textContent = t.p2pNote;
  renderEmojiPicker();
}

function renderHeader(state, t) {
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

  if (isHost) {
    els.langLabel.textContent = t.langLabel;
    els.langEn.classList.toggle('active', state.language === 'en');
    els.langEs.classList.toggle('active', state.language === 'es');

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
      span.textContent = question;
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
    els.startHint.textContent = canStart ? t.deckReady(state.deckSize) : t.needTwoPlayers;
  }
}

function renderVoting(state, t, isHost) {
  showOnly(els.viewVoting);
  els.roundPill.textContent = t.round(state.roundNumber);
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
  els.resultsRoundPill.textContent = t.resultsRound(state.roundNumber);
  els.resultsTotalPill.textContent = t.totalVotes(results?.totalVotes ?? 0);
  els.resultsQuestion.textContent = state.currentQuestion || '';

  const winners = (results?.ranking || []).filter((r) => results.winners.includes(r.playerId));
  if (winners.length === 0) {
    els.winnerBanner.textContent = t.noVotesYet;
    els.winnerBanner.classList.remove('hidden');
  } else if (winners.length === 1) {
    els.winnerBanner.textContent = t.winnerSingle(`${winners[0].emoji} ${winners[0].name}`);
    els.winnerBanner.classList.remove('hidden');
  } else {
    const names = winners.map((w) => `${w.emoji} ${w.name}`).join(' & ');
    els.winnerBanner.textContent = t.winnerTie(names);
    els.winnerBanner.classList.remove('hidden');
  }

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
  els.nextBtn.textContent = t.nextQuestion;
  els.resultsLobbyBtn.textContent = t.backToLobby;
  els.resultsGuestWait.classList.toggle('hidden', isHost);
  els.resultsGuestWait.textContent = t.resultsGuestWait;

  if (winners.length > 0 && state.roundNumber > lastConfettiRound) {
    lastConfettiRound = state.roundNumber;
    launchConfetti();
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
  } else {
    renderResults(state, t, isHost);
  }
}

function launchConfetti() {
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
  const pieces = Array.from({ length: 70 }, () => ({
    x: Math.random() * width,
    y: -20 - Math.random() * 140,
    size: 5 + Math.random() * 6,
    vy: 2.5 + Math.random() * 3.5,
    vx: (Math.random() - 0.5) * 2.2,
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
    if (alive && frames < 160) {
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
      try {
        conn.send({ type: 'error', message });
      } catch {
        // Ignore send errors.
      }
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

function startHostingRoom(name, emoji, lang, attempt = 1) {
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
      startHostingRoom(name, emoji, lang, attempt + 1);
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

function hostAddQuestion(question) {
  if (!hostEngine) return;
  try {
    hostEngine.addCustomQuestion(myToken, question);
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
        if (msg.type === 'kicked') {
          showToast('You were removed from the room.');
        } else {
          showToast(msg.message);
        }
        return;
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

  if (resetUi) {
    renderEntry();
  }
}

/* ==================== SHARED UI HANDLERS ==================== */

function handleVote(targetId) {
  if (role === 'host' && hostEngine) {
    try {
      const { allVoted } = hostEngine.castVote(myToken, targetId);
      if (allVoted) {
        scheduleAutoReveal();
      } else {
        cancelAutoReveal();
      }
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

function handleEntrySubmit(event) {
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
    startHostingRoom(name, selectedEmoji, preferredLanguage);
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
      title: 'Who Is It? — Family Game',
      text: `Join our family game! Room code: ${roomCode}`,
      url,
    });
  } catch {
    // User cancelled share sheet.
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
els.entryLangEn.addEventListener('click', () => {
  preferredLanguage = 'en';
  renderEntry();
});
els.entryLangEs.addEventListener('click', () => {
  preferredLanguage = 'es';
  renderEntry();
});
els.roomCodeInput.addEventListener('input', () => {
  els.roomCodeInput.value = normalizeRoomCode(els.roomCodeInput.value);
});
els.entryForm.addEventListener('submit', handleEntrySubmit);
els.leaveBtn.addEventListener('click', handleLeave);
els.copyUrlBtn.addEventListener('click', handleCopyUrl);
els.shareLinkBtn.addEventListener('click', handleShareUrl);
els.langEn.addEventListener('click', () => hostUpdateSettings({ language: 'en' }));
els.langEs.addEventListener('click', () => hostUpdateSettings({ language: 'es' }));
els.toggleVotersBtn.addEventListener('click', () => {
  hostUpdateSettings({ showVoters: !hostEngine?.showVoters });
});
els.customQForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = els.customQInput.value.trim();
  if (q) hostAddQuestion(q);
});
els.startBtn.addEventListener('click', hostStartRound);
els.revealBtn.addEventListener('click', hostReveal);
els.votingLobbyBtn.addEventListener('click', hostReturnToLobby);
els.nextBtn.addEventListener('click', hostStartRound);
els.resultsLobbyBtn.addEventListener('click', hostReturnToLobby);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (role === 'host') {
      requestWakeLock();
      if (peer && !peer.destroyed && peer.disconnected) {
        peer.reconnect();
      }
    }
  }
});

// Pre-fill room code from invite link (?room=XXXX) and try restoring a guest session.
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
