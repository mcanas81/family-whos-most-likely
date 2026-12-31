const TOKEN_STORAGE_KEY = 'family_game_token_v1';

const I18N = {
  en: {
    brandSubtitleOnline: 'Live • Family Party Game',
    brandSubtitleConnecting: 'Connecting…',
    brandSubtitleReconnecting: 'Reconnecting…',
    leave: 'Leave',
    joinHeading: 'Join the family game',
    joinSubheading:
      'Pick a name and jump right in. When each question appears, tap whoever fits best!',
    nameLabel: 'Your name',
    namePlaceholder: 'e.g. Mom, Uncle Leo, Manuel',
    avatarLabel: 'Pick an avatar (optional)',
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
  },
  es: {
    brandSubtitleOnline: 'En vivo • Juego familiar',
    brandSubtitleConnecting: 'Conectando…',
    brandSubtitleReconnecting: 'Reconectando…',
    leave: 'Salir',
    joinHeading: 'Únete al juego familiar',
    joinSubheading:
      'Elige un nombre y entra al instante. Cuando salga una pregunta, pulsa en quien encaje mejor.',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'ej. Mamá, Tío Leo, Manuel',
    avatarLabel: 'Elige un avatar (opcional)',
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
  },
};

const els = {
  statusSubtitle: document.getElementById('status-subtitle'),
  playerPill: document.getElementById('player-pill'),
  leaveBtn: document.getElementById('leave-btn'),
  toast: document.getElementById('toast'),
  viewJoin: document.getElementById('view-join'),
  viewLobby: document.getElementById('view-lobby'),
  viewVoting: document.getElementById('view-voting'),
  viewResults: document.getElementById('view-results'),
  joinHeading: document.getElementById('join-heading'),
  joinSubheading: document.getElementById('join-subheading'),
  joinForm: document.getElementById('join-form'),
  nameLabel: document.getElementById('name-label'),
  nameInput: document.getElementById('name-input'),
  avatarLabel: document.getElementById('avatar-label'),
  emojiPicker: document.getElementById('emoji-picker'),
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

let playerToken = readStoredToken();
let selectedEmoji = '';
let currentState = null;
let eventSource = null;
let toastTimer = null;
let lastConfettiRound = 0;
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
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (e.g. strict privacy modes).
  }
}

function getStrings(state) {
  return I18N[state?.language === 'es' ? 'es' : 'en'];
}

function showToast(message, type = 'error') {
  if (toastTimer) clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.remove('hidden', 'info');
  if (type === 'info') els.toast.classList.add('info');
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 3600);
}

async function apiRequest(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (playerToken) {
    headers['X-Player-Token'] = playerToken;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(url, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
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
    const t = getStrings(currentState);
    els.statusSubtitle.textContent = t.brandSubtitleOnline;
  });

  eventSource.addEventListener('state', (event) => {
    try {
      const next = JSON.parse(event.data);
      // If our saved token is no longer recognized (e.g. server restarted or kicked), reset locally.
      if (playerToken && !next.myId) {
        saveStoredToken('');
        connectStream();
        return;
      }
      currentState = next;
      render(next);
    } catch {
      // Ignore malformed payloads.
    }
  });

  eventSource.addEventListener('error', () => {
    const t = getStrings(currentState);
    els.statusSubtitle.textContent = t.brandSubtitleReconnecting;
  });
}

async function loadServerInfo() {
  try {
    serverInfo = await apiRequest('/api/info');
    if (currentState) render(currentState);
  } catch {
    // Non-critical helper info.
  }
}

function showOnly(targetView) {
  for (const el of [els.viewJoin, els.viewLobby, els.viewVoting, els.viewResults]) {
    el.classList.toggle('hidden', el !== targetView);
  }
}

function renderEmojiPicker(emojis) {
  if (!selectedEmoji && emojis.length > 0) {
    selectedEmoji = emojis[0];
  }
  if (els.emojiPicker.childElementCount === emojis.length) {
    for (const btn of els.emojiPicker.children) {
      btn.classList.toggle('selected', btn.dataset.emoji === selectedEmoji);
      btn.setAttribute('aria-checked', String(btn.dataset.emoji === selectedEmoji));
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

  if (state.totalPlayers > 0) {
    els.joinWaitingInfo.textContent = t.waitingPlayers(state.totalPlayers);
    els.joinWaitingInfo.classList.remove('hidden');
  } else {
    els.joinWaitingInfo.classList.add('hidden');
  }
}

function renderLobby(state, t, isHost) {
  showOnly(els.viewLobby);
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
      const role = document.createElement('div');
      role.className = 'player-role';
      role.textContent = roles.join(' • ');
      meta.appendChild(role);
    }

    li.append(avatar, meta);

    if (isHost && player.id !== state.myId) {
      const kick = document.createElement('button');
      kick.type = 'button';
      kick.className = 'kick-btn';
      kick.title = `Remove ${player.name}`;
      kick.setAttribute('aria-label', `Remove ${player.name}`);
      kick.textContent = '×';
      kick.addEventListener('click', () => handleRemovePlayer(player.id));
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
      removeBtn.addEventListener('click', () => handleDeleteQuestion(idx));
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
  const t = getStrings(state);
  renderHeader(state, t);

  if (!state.myId) {
    renderJoin(state, t);
    return;
  }

  const isHost = state.myId === state.hostId;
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

async function handleJoin(event) {
  event.preventDefault();
  const name = els.nameInput.value.trim();
  if (!name) {
    showToast('Please enter a name.');
    els.nameInput.focus();
    return;
  }
  els.joinBtn.disabled = true;
  try {
    const data = await apiRequest('/api/join', {
      method: 'POST',
      body: { name, emoji: selectedEmoji },
    });
    saveStoredToken(data.token);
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
    await apiRequest(`/api/players/${encodeURIComponent(currentState.myId)}`, {
      method: 'DELETE',
    });
  } catch {
    // Clear local session regardless.
  }
  saveStoredToken('');
  connectStream();
}

async function handleRemovePlayer(id) {
  try {
    await apiRequest(`/api/players/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (err) {
    showToast(err.message);
  }
}

async function handleUpdateSettings(settings) {
  try {
    await apiRequest('/api/settings', { method: 'POST', body: settings });
  } catch (err) {
    showToast(err.message);
  }
}

async function handleAddQuestion(event) {
  event.preventDefault();
  const question = els.customQInput.value.trim();
  if (!question) return;
  try {
    await apiRequest('/api/questions', { method: 'POST', body: { question } });
    els.customQInput.value = '';
  } catch (err) {
    showToast(err.message);
  }
}

async function handleDeleteQuestion(index) {
  try {
    await apiRequest(`/api/questions/${index}`, { method: 'DELETE' });
  } catch (err) {
    showToast(err.message);
  }
}

async function handleStartRound() {
  try {
    await apiRequest('/api/start', { method: 'POST', body: {} });
  } catch (err) {
    showToast(err.message);
  }
}

async function handleVote(targetId) {
  try {
    await apiRequest('/api/vote', { method: 'POST', body: { targetId } });
  } catch (err) {
    showToast(err.message);
  }
}

async function handleReveal() {
  try {
    await apiRequest('/api/reveal', { method: 'POST', body: {} });
  } catch (err) {
    showToast(err.message);
  }
}

async function handleReturnToLobby() {
  try {
    await apiRequest('/api/lobby', { method: 'POST', body: {} });
  } catch (err) {
    showToast(err.message);
  }
}

async function handleCopyUrl() {
  const url = els.lanUrl.textContent;
  const t = getStrings(currentState);
  try {
    await navigator.clipboard.writeText(url);
    showToast(t.copied, 'info');
  } catch {
    showToast(url, 'info');
  }
}

els.joinForm.addEventListener('submit', handleJoin);
els.leaveBtn.addEventListener('click', handleLeave);
els.copyUrlBtn.addEventListener('click', handleCopyUrl);
els.langEn.addEventListener('click', () => handleUpdateSettings({ language: 'en' }));
els.langEs.addEventListener('click', () => handleUpdateSettings({ language: 'es' }));
els.toggleVotersBtn.addEventListener('click', () => {
  handleUpdateSettings({ showVoters: !currentState?.showVoters });
});
els.customQForm.addEventListener('submit', handleAddQuestion);
els.startBtn.addEventListener('click', handleStartRound);
els.revealBtn.addEventListener('click', handleReveal);
els.votingLobbyBtn.addEventListener('click', handleReturnToLobby);
els.nextBtn.addEventListener('click', handleStartRound);
els.resultsLobbyBtn.addEventListener('click', handleReturnToLobby);

connectStream();
loadServerInfo();
