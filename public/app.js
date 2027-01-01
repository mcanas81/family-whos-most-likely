const TOKEN_STORAGE_KEY = 'family_game_token_v1';
const ROUND_OPTIONS = [0, 5, 10, 15, 20];

const I18N = {
  es: {
    brandTitle: '¿Quién es más probable?',
    brandSubtitleOnline: 'En vivo • Juego familiar',
    brandSubtitleConnecting: 'Conectando…',
    brandSubtitleReconnecting: 'Reconectando…',
    leave: 'Salir',
    joinHeading: 'Únete al juego familiar',
    joinSubheading: 'Elige un nombre y entra al instante. Más de 120 preguntas mezcladas en cada partida.',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'ej. Mamá, Tío Leo, Manuel',
    avatarLabel: 'Elige un avatar (opcional)',
    roundsLabel: 'Número de rondas',
    roundsOption: (n) => (n === 0 ? '∞ Sin límite' : `${n}`),
    roundsSummary: (n) => (n === 0 ? 'Modo sin límite' : `${n} rondas`),
    joinBtn: 'Entrar al juego',
    waitingPlayers: (n) => `Ya hay ${n} jugador${n === 1 ? '' : 'es'} en la sala.`,
    lobbyHeading: 'Sala de espera',
    lobbyCount: (n) => `${n} jugador${n === 1 ? '' : 'es'} en la sala`,
    shareLabel: 'Comparte este enlace en el Wi-Fi de casa:',
    copy: 'Copiar',
    copied: '¡Enlace copiado!',
    langLabel: 'Idioma de las preguntas',
    votesVisibilityLabel: 'Resultados',
    showVoters: 'Mostrar quién votó',
    anonymousVotes: 'Votos anónimos',
    customQSummary: (n) => `Añadir preguntas personalizadas (${n})`,
    customQPlaceholder: '¿Quién se come siempre el último trozo?',
    add: 'Añadir',
    startGame: 'Empezar juego',
    needTwoPlayers: 'Se necesitan al menos 2 jugadores para empezar.',
    deckReady: (n, r) => `${n} preguntas mezcladas • ${r === 0 ? 'Sin límite de rondas' : `${r} rondas`}`,
    guestWait: 'Esperando a que el anfitrión empiece el juego…',
    roundProgress: (r, max) => (max > 0 ? `Ronda ${r} / ${max}` : `Ronda ${r}`),
    resultsRound: (r, max) => (max > 0 ? `Resultados • Ronda ${r} / ${max}` : `Resultados • Ronda ${r}`),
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
    brandSubtitleOnline: 'Live • Family Party Game',
    brandSubtitleConnecting: 'Connecting…',
    brandSubtitleReconnecting: 'Reconnecting…',
    leave: 'Leave',
    joinHeading: 'Join the family game',
    joinSubheading: 'Pick a name and jump right in. Over 105 shuffled questions every game.',
    nameLabel: 'Your name',
    namePlaceholder: 'e.g. Mom, Uncle Leo, Manuel',
    avatarLabel: 'Pick an avatar (optional)',
    roundsLabel: 'Number of rounds',
    roundsOption: (n) => (n === 0 ? '∞ Endless' : `${n}`),
    roundsSummary: (n) => (n === 0 ? 'Endless mode' : `${n} rounds`),
    joinBtn: 'Join Game',
    waitingPlayers: (n) => `${n} player${n === 1 ? '' : 's'} already in the room.`,
    lobbyHeading: 'Lobby',
    lobbyCount: (n) => `${n} player${n === 1 ? '' : 's'} connected`,
    shareLabel: 'Share this link on your home Wi-Fi:',
    copy: 'Copy',
    copied: 'Link copied!',
    langLabel: 'Questions language',
    votesVisibilityLabel: 'Results display',
    showVoters: 'Show who voted',
    anonymousVotes: 'Anonymous votes',
    customQSummary: (n) => `Add custom family questions (${n})`,
    customQPlaceholder: 'Who always steals the last slice?',
    add: 'Add',
    startGame: 'Start Game',
    needTwoPlayers: 'Need at least 2 players to start.',
    deckReady: (n, r) => `${n} shuffled questions • ${r === 0 ? 'Endless rounds' : `${r} rounds`}`,
    guestWait: 'Waiting for the host to start the game…',
    roundProgress: (r, max) => (max > 0 ? `Round ${r} / ${max}` : `Round ${r}`),
    resultsRound: (r, max) => (max > 0 ? `Results • Round ${r} / ${max}` : `Results • Round ${r}`),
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
  viewJoin: document.getElementById('view-join'),
  viewLobby: document.getElementById('view-lobby'),
  viewVoting: document.getElementById('view-voting'),
  viewResults: document.getElementById('view-results'),
  viewFinal: document.getElementById('view-final'),
  joinHeading: document.getElementById('join-heading'),
  joinSubheading: document.getElementById('join-subheading'),
  joinForm: document.getElementById('join-form'),
  nameLabel: document.getElementById('name-label'),
  nameInput: document.getElementById('name-input'),
  avatarLabel: document.getElementById('avatar-label'),
  emojiPicker: document.getElementById('emoji-picker'),
  joinRoundsGroup: document.getElementById('join-rounds-group'),
  joinRoundsLabel: document.getElementById('join-rounds-label'),
  joinRoundsPicker: document.getElementById('join-rounds-picker'),
  joinBtn: document.getElementById('join-btn'),
  joinWaitingInfo: document.getElementById('join-waiting-info'),
  lobbyHeading: document.getElementById('lobby-heading'),
  lobbyCount: document.getElementById('lobby-count'),
  hostBadge: document.getElementById('host-badge'),
  lanShare: document.getElementById('lan-share'),
  shareLabel: document.getElementById('share-label'),
  lanUrl: document.getElementById('lan-url'),
  copyUrlBtn: document.getElementById('copy-url-btn'),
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

let playerToken = readStoredToken();
let selectedEmoji = '';
let preferredRounds = 10;
let currentState = null;
let eventSource = null;
let toastTimer = null;
let lastConfettiRound = 0;
let finalConfettiShown = false;
let serverInfo = null;

function readStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function saveStoredToken(token) {
  playerToken = token;
  try {
    if (token) sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {}
}

function getStrings(state) {
  return I18N[state?.language === 'en' ? 'en' : 'es'];
}

function showToast(message, type = 'error') {
  if (toastTimer) clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.remove('hidden', 'info');
  if (type === 'info') els.toast.classList.add('info');
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 3600);
}

async function apiRequest(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (playerToken) headers['X-Player-Token'] = playerToken;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function connectStream() {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  const query = playerToken ? `?token=${encodeURIComponent(playerToken)}` : '';
  eventSource = new EventSource(`/api/events${query}`);

  eventSource.addEventListener('open', () => {
    els.statusSubtitle.textContent = getStrings(currentState).brandSubtitleOnline;
  });

  eventSource.addEventListener('state', (event) => {
    try {
      const next = JSON.parse(event.data);
      if (playerToken && !next.myId) {
        saveStoredToken('');
        connectStream();
        return;
      }
      currentState = next;
      render(next);
    } catch {}
  });

  eventSource.addEventListener('error', () => {
    els.statusSubtitle.textContent = getStrings(currentState).brandSubtitleReconnecting;
  });
}

async function loadServerInfo() {
  try {
    serverInfo = await apiRequest('/api/info');
    if (currentState) render(currentState);
  } catch {}
}

function showOnly(targetView) {
  for (const el of [els.viewJoin, els.viewLobby, els.viewVoting, els.viewResults, els.viewFinal]) {
    el.classList.toggle('hidden', el !== targetView);
  }
}

function renderRoundPicker(container, activeValue, t, onSelect) {
  container.replaceChildren();
  for (const count of ROUND_OPTIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `round-pill-btn${count === activeValue ? ' active' : ''}`;
    btn.textContent = t.roundsOption(count);
    btn.addEventListener('click', () => onSelect(count));
    container.appendChild(btn);
  }
}

function renderEmojiPicker(emojis) {
  if (!selectedEmoji && emojis.length > 0) selectedEmoji = emojis[0];
  if (els.emojiPicker.childElementCount === emojis.length) {
    for (const btn of els.emojiPicker.children) {
      const active = btn.dataset.emoji === selectedEmoji;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-checked', String(active));
    }
    return;
  }
  els.emojiPicker.replaceChildren();
  for (const emoji of emojis) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `emoji-choice${emoji === selectedEmoji ? ' selected' : ''}`;
    btn.dataset.emoji = emoji;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(emoji === selectedEmoji));
    btn.textContent = emoji;
    btn.addEventListener('click', () => {
      selectedEmoji = emoji;
      renderEmojiPicker(emojis);
    });
    els.emojiPicker.appendChild(btn);
  }
}

function renderHeader(state, t) {
  document.documentElement.lang = state.language;
  els.brandTitle.textContent = t.brandTitle;
  els.statusSubtitle.textContent = t.brandSubtitleOnline;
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

function renderJoin(state, t) {
  showOnly(els.viewJoin);
  els.joinHeading.textContent = t.joinHeading;
  els.joinSubheading.textContent = t.joinSubheading;
  els.nameLabel.textContent = t.nameLabel;
  els.nameInput.placeholder = t.namePlaceholder;
  els.avatarLabel.textContent = t.avatarLabel;
  els.joinBtn.textContent = t.joinBtn;
  renderEmojiPicker(state.availableEmojis || []);

  const willHost = state.totalPlayers === 0;
  els.joinRoundsGroup.classList.toggle('hidden', !willHost);
  if (willHost) {
    els.joinRoundsLabel.textContent = t.roundsLabel;
    renderRoundPicker(els.joinRoundsPicker, preferredRounds, t, (count) => {
      preferredRounds = count;
      renderJoin(state, t);
    });
  }

  if (state.totalPlayers > 0) {
    els.joinWaitingInfo.textContent = t.waitingPlayers(state.totalPlayers);
    els.joinWaitingInfo.classList.remove('hidden');
  } else {
    els.joinWaitingInfo.classList.add('hidden');
  }
}

function renderLobby(state, t, isHost) {
  showOnly(els.viewLobby);
  finalConfettiShown = false;
  lastConfettiRound = 0;

  els.lobbyHeading.textContent = t.lobbyHeading;
  els.lobbyCount.textContent = t.lobbyCount(state.totalPlayers);
  els.hostBadge.classList.toggle('hidden', !isHost);

  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const shareUrl = isLocalHost
    ? serverInfo?.lanUrls?.[0] || window.location.origin
    : window.location.origin;
  els.shareLabel.textContent = t.shareLabel;
  els.lanUrl.textContent = shareUrl;
  els.copyUrlBtn.textContent = t.copy;
  els.lanShare.classList.toggle('hidden', !isHost);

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
      kick.textContent = '×';
      kick.addEventListener('click', () => handleRemovePlayer(player.id));
      li.appendChild(kick);
    }

    els.lobbyPlayers.appendChild(li);
  }

  els.hostPanel.classList.toggle('hidden', !isHost);
  els.guestWaitPanel.classList.toggle('hidden', isHost);
  els.guestWaitText.textContent = t.guestWait;
  els.guestRoundsInfo.textContent = t.roundsSummary(state.maxRounds);

  if (isHost) {
    els.lobbyRoundsLabel.textContent = t.roundsLabel;
    renderRoundPicker(els.lobbyRoundsPicker, state.maxRounds, t, (count) => {
      handleUpdateSettings({ maxRounds: count });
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
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => handleDeleteQuestion(idx));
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
  els.voteInstruction.textContent = state.autoRevealing
    ? t.autoRevealing
    : state.myVote
      ? t.voteLocked
      : t.votePrompt;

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
  els.winnerBanner.textContent = winners.length === 0
    ? t.noVotesYet
    : winners.length === 1
      ? t.winnerSingle(`${winners[0].emoji} ${winners[0].name}`)
      : t.winnerTie(winners.map((w) => `${w.emoji} ${w.name}`).join(' & '));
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

  const medals = ['🥇', '🥈', '🥉'];
  els.podium.replaceChildren();
  summary.leaderboard.slice(0, 3).forEach((player, index) => {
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

  els.awardsGrid.replaceChildren();
  for (const key of ['mostVoted', 'fastestVoter', 'bestPerson', 'funniest', 'badBoy', 'selfConfessed', 'sharpestMind', 'leastBlamed']) {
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
  const t = getStrings(state);
  renderHeader(state, t);
  if (!state.myId) {
    renderJoin(state, t);
    return;
  }
  const isHost = state.myId === state.hostId;
  if (state.phase === 'lobby') renderLobby(state, t, isHost);
  else if (state.phase === 'voting') renderVoting(state, t, isHost);
  else if (state.phase === 'results') renderResults(state, t, isHost);
  else renderFinal(state, t, isHost);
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
    if (alive && frames < 190) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, width, height);
  }
  requestAnimationFrame(tick);
}

async function handleJoin(event) {
  event.preventDefault();
  const name = els.nameInput.value.trim();
  if (!name) {
    showToast('Por favor, escribe un nombre.');
    els.nameInput.focus();
    return;
  }
  els.joinBtn.disabled = true;
  try {
    const isFirst = (currentState?.totalPlayers ?? 0) === 0;
    const data = await apiRequest('/api/join', {
      method: 'POST',
      body: { name, emoji: selectedEmoji },
    });
    saveStoredToken(data.token);
    if (isFirst) {
      await apiRequest('/api/settings', {
        method: 'POST',
        body: { maxRounds: preferredRounds },
      }).catch(() => {});
    }
    currentState = data.state;
    els.nameInput.value = '';
    connectStream();
    render(data.state);
  } catch (err) {
    showToast(err.message);
  } finally {
    els.joinBtn.disabled = false;
  }
}

async function handleLeave() {
  if (!currentState?.myId) return;
  try {
    await apiRequest(`/api/players/${encodeURIComponent(currentState.myId)}`, { method: 'DELETE' });
  } catch {}
  saveStoredToken('');
  connectStream();
}

async function handleRemovePlayer(id) {
  try { await apiRequest(`/api/players/${encodeURIComponent(id)}`, { method: 'DELETE' }); }
  catch (err) { showToast(err.message); }
}

async function handleUpdateSettings(settings) {
  try { await apiRequest('/api/settings', { method: 'POST', body: settings }); }
  catch (err) { showToast(err.message); }
}

async function handleAddQuestion(event) {
  event.preventDefault();
  const question = els.customQInput.value.trim();
  if (!question) return;
  try {
    await apiRequest('/api/questions', { method: 'POST', body: { question, tag: els.customQTag?.value } });
    els.customQInput.value = '';
  } catch (err) { showToast(err.message); }
}

async function handleDeleteQuestion(index) {
  try { await apiRequest(`/api/questions/${index}`, { method: 'DELETE' }); }
  catch (err) { showToast(err.message); }
}

async function handleStartRound() {
  try { await apiRequest('/api/start', { method: 'POST', body: {} }); }
  catch (err) { showToast(err.message); }
}

async function handleNextOrFinish() {
  if (currentState?.isFinalRound) {
    await handleFinishGame();
  } else {
    await handleStartRound();
  }
}

async function handleFinishGame() {
  try { await apiRequest('/api/finish', { method: 'POST', body: {} }); }
  catch (err) { showToast(err.message); }
}

async function handleVote(targetId) {
  try { await apiRequest('/api/vote', { method: 'POST', body: { targetId } }); }
  catch (err) { showToast(err.message); }
}

async function handleReveal() {
  try { await apiRequest('/api/reveal', { method: 'POST', body: {} }); }
  catch (err) { showToast(err.message); }
}

async function handleReturnToLobby() {
  try { await apiRequest('/api/lobby', { method: 'POST', body: {} }); }
  catch (err) { showToast(err.message); }
}

async function handleCopyUrl() {
  const url = els.lanUrl.textContent;
  const t = getStrings(currentState);
  try {
    await navigator.clipboard.writeText(url);
    showToast(t.copied, 'info');
  } catch { showToast(url, 'info'); }
}

els.joinForm.addEventListener('submit', handleJoin);
els.leaveBtn.addEventListener('click', handleLeave);
els.copyUrlBtn.addEventListener('click', handleCopyUrl);
els.langEs.addEventListener('click', () => handleUpdateSettings({ language: 'es' }));
els.langEn.addEventListener('click', () => handleUpdateSettings({ language: 'en' }));
els.toggleVotersBtn.addEventListener('click', () => {
  handleUpdateSettings({ showVoters: !currentState?.showVoters });
});
els.customQForm.addEventListener('submit', handleAddQuestion);
els.startBtn.addEventListener('click', handleStartRound);
els.revealBtn.addEventListener('click', handleReveal);
els.votingLobbyBtn.addEventListener('click', handleReturnToLobby);
els.nextBtn.addEventListener('click', handleNextOrFinish);
els.finishEarlyBtn.addEventListener('click', handleFinishGame);
els.resultsLobbyBtn.addEventListener('click', handleReturnToLobby);
els.playAgainBtn.addEventListener('click', handleStartRound);
els.finalLobbyBtn.addEventListener('click', handleReturnToLobby);

connectStream();
loadServerInfo();
