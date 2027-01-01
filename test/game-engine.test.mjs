import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine, GameError, sanitizeText } from '../src/game-engine.mjs';
import { QUESTION_PACKS } from '../src/questions.mjs';

test('question banks contain +100 unique questions in Spanish and English', () => {
  const esTexts = QUESTION_PACKS.es.map((q) => q.text.trim().toLowerCase());
  const enTexts = QUESTION_PACKS.en.map((q) => q.text.trim().toLowerCase());
  assert.ok(esTexts.length >= 100, `Expected >=100 ES questions, got ${esTexts.length}`);
  assert.ok(enTexts.length >= 100, `Expected >=100 EN questions, got ${enTexts.length}`);
  assert.equal(new Set(esTexts).size, esTexts.length, 'Duplicate Spanish questions found');
  assert.equal(new Set(enTexts).size, enTexts.length, 'Duplicate English questions found');
});

test('sanitizeText collapses whitespace and strips control characters', () => {
  assert.equal(sanitizeText('  Uncle\n\tLeo\u0007  ', 24), 'Uncle Leo');
  assert.equal(sanitizeText('a'.repeat(50), 10), 'a'.repeat(10));
});

test('first player becomes host, defaults to ES + 10 rounds, and rejects duplicate names', () => {
  const engine = new GameEngine({ rng: () => 0.25 });
  const mom = engine.joinPlayer('Mom', '🦊');
  const dad = engine.joinPlayer('Dad', '🐼');

  assert.equal(engine.hostId, mom.playerId);
  assert.equal(engine.language, 'es');
  assert.equal(engine.maxRounds, 10);
  assert.notEqual(mom.token, dad.token);

  assert.throws(
    () => engine.joinPlayer('  mom  '),
    (err) => err instanceof GameError && err.status === 409,
  );
});

test('cannot start game with fewer than 2 players or as a non-host', () => {
  const engine = new GameEngine({ rng: () => 0.5 });
  const alice = engine.joinPlayer('Alice');

  assert.throws(
    () => engine.startNextRound(alice.token),
    (err) => err instanceof GameError && err.status === 400,
  );

  const bob = engine.joinPlayer('Bob');
  assert.throws(
    () => engine.startNextRound(bob.token),
    (err) => err instanceof GameError && err.status === 403,
  );
});

test('voting flow records votes, detects completion, handles ties, and respects privacy', () => {
  const engine = new GameEngine({ rng: () => 0.1 });
  const p1 = engine.joinPlayer('Ana');
  const p2 = engine.joinPlayer('Luis');
  const p3 = engine.joinPlayer('Sofia');

  engine.startNextRound(p1.token);
  assert.equal(engine.phase, 'voting');
  assert.ok(engine.currentQuestion);

  const r1 = engine.castVote(p1.token, p2.playerId);
  assert.equal(r1.allVoted, false);

  const bobSnapshot = engine.getSnapshot(p2.playerId);
  assert.equal(bobSnapshot.myVote, null);
  assert.equal(bobSnapshot.results, null);
  assert.equal(bobSnapshot.players[0].hasVoted, true);
  assert.equal('token' in bobSnapshot.players[0], false);

  engine.castVote(p1.token, p3.playerId);
  engine.castVote(p2.token, p2.playerId);
  const finalVote = engine.castVote(p3.token, p3.playerId);
  assert.equal(finalVote.allVoted, true);

  engine.revealResults(p1.token);
  const snap = engine.getSnapshot(p1.token);
  assert.equal(snap.phase, 'results');
  assert.equal(snap.results.totalVotes, 3);
  assert.deepEqual(snap.results.winners, [p3.playerId]);
  assert.equal(snap.results.ranking[0].voters.length, 2);

  engine.updateSettings(p1.token, { showVoters: false });
  engine.startNextRound(p1.token);
  engine.castVote(p1.token, p2.playerId);
  engine.castVote(p2.token, p3.playerId);
  engine.revealResults(p1.token);

  const tieSnap = engine.getSnapshot(p1.token);
  assert.equal(tieSnap.results.winners.length, 2);
  assert.equal('voters' in tieSnap.results.ranking[0], false);
});

test('final ladder board computes awards including speed, self-votes, and question categories', () => {
  let clock = 1000;
  const engine = new GameEngine({ rng: () => 0.1, now: () => clock });
  const ana = engine.joinPlayer('Ana');
  const luis = engine.joinPlayer('Luis');
  const sofia = engine.joinPlayer('Sofia');

  engine.updateSettings(ana.token, { maxRounds: 2 });

  // Round 1 (forced angel question via direct deck setup)
  engine.deck = [
    { text: '¿Quién cocina mejor?', tag: 'angel' },
    { text: '¿Quién es el más travieso?', tag: 'chaos' },
  ];
  engine.deckCursor = 0;

  engine.startNextRound(ana.token);
  clock += 1000; // Ana: 1.0s
  engine.castVote(ana.token, sofia.playerId);
  clock += 2000; // Luis: 3.0s
  engine.castVote(luis.token, luis.playerId); // self-vote!
  clock += 1000; // Sofia: 4.0s
  engine.castVote(sofia.token, sofia.playerId); // self-vote + winner pick
  engine.revealResults(ana.token);
  assert.equal(engine.getSnapshot(ana.token).isFinalRound, false);

  // Round 2 (chaos question)
  engine.startNextRound(ana.token);
  clock += 1500; // Ana: 1.5s (avg 1.25s => 1.3s)
  engine.castVote(ana.token, luis.playerId);
  clock += 500; // Luis: 2.0s
  engine.castVote(luis.token, luis.playerId); // self-vote #2!
  clock += 1000; // Sofia: 3.0s
  engine.castVote(sofia.token, luis.playerId);
  engine.revealResults(ana.token);
  assert.equal(engine.getSnapshot(ana.token).isFinalRound, true);

  engine.finishGame(ana.token);
  const finalSnap = engine.getSnapshot(ana.token);
  assert.equal(finalSnap.phase, 'final');
  const { awards, leaderboard, roundsPlayed } = finalSnap.finalSummary;
  assert.equal(roundsPlayed, 2);
  assert.equal(leaderboard[0].playerId, luis.playerId); // 4 votes total
  assert.equal(awards.mostVoted.winners[0].playerId, luis.playerId);
  assert.equal(awards.fastestVoter.winners[0].playerId, ana.playerId);
  assert.equal(awards.bestPerson.winners[0].playerId, sofia.playerId);
  assert.equal(awards.badBoy.winners[0].playerId, luis.playerId);
  assert.equal(awards.selfConfessed.winners[0].playerId, luis.playerId);
  assert.equal(awards.leastBlamed.winners[0].playerId, ana.playerId);
});

test('host leaving promotes next player and empty room resets state', () => {
  const engine = new GameEngine({ rng: () => 0.4 });
  const p1 = engine.joinPlayer('Host1');
  const p2 = engine.joinPlayer('Player2');

  engine.startNextRound(p1.token);
  engine.removePlayer(p1.token, p1.playerId);

  assert.equal(engine.hostId, p2.playerId);
  assert.equal(engine.phase, 'lobby');

  engine.removePlayer(p2.token, p2.playerId);
  assert.equal(engine.hostId, null);
  assert.equal(engine.roundNumber, 0);
});

test('custom questions are prioritized and language switching swaps decks', () => {
  const engine = new GameEngine({ rng: () => 0 });
  const p1 = engine.joinPlayer('Manuel');
  engine.joinPlayer('Clara');

  engine.updateSettings(p1.token, { language: 'es' });
  engine.addCustomQuestion(p1.token, '¿Quién siempre olvida las llaves?');

  engine.startNextRound(p1.token);
  const snap = engine.getSnapshot(p1.playerId);
  assert.equal(snap.language, 'es');
  assert.equal(snap.customQuestions.length, 1);
  assert.ok(snap.deckSize >= 120);

  engine.revealResults(p1.token);
  engine.removeCustomQuestion(p1.token, 0);
  assert.equal(engine.customQuestions.length, 0);
});

test('v1.2: custom questions keep tags and fill the final rounds', async () => {
  const { GameEngine: BrowserEngine, GAME_VERSION } = await import('../docs/game-engine.js');
  assert.equal(GAME_VERSION, '1.2');
  for (const Engine of [GameEngine, BrowserEngine]) {
    const engine = new Engine({ rng: () => 0 });
    const host = engine.joinPlayer('Manuel');
    const guest = engine.joinPlayer('Clara');
    engine.updateSettings(host.token, { maxRounds: 5 });
    engine.addCustomQuestion(host.token, '¿Quién llega tarde?', 'chaos');
    engine.addCustomQuestion(host.token, '¿Quién ayuda siempre?', 'angel');
    engine.addCustomQuestion(host.token, '¿Quién se ríe más?', 'funny');
    const seen = [];
    for (let round = 0; round < 5; round += 1) {
      engine.startNextRound(host.token);
      seen.push([engine.currentQuestion, engine.currentQuestionTag]);
      engine.castVote(host.token, guest.playerId);
      engine.castVote(guest.token, host.playerId);
      engine.revealResults(host.token);
    }
    assert.deepEqual(seen.slice(2), [
      ['¿Quién llega tarde?', 'chaos'],
      ['¿Quién ayuda siempre?', 'angel'],
      ['¿Quién se ríe más?', 'funny'],
    ]);
    const snap = engine.getSnapshot(host.playerId);
    assert.equal(snap.gameVersion, '1.2');
    assert.deepEqual(snap.customQuestions[0], { text: '¿Quién llega tarde?', tag: 'chaos' });
  }
});

test('v1.2 regression: 5 custom questions in a 5-round game are the 5 played', async () => {
  const { GameEngine: BrowserEngine } = await import('../docs/game-engine.js');
  for (const Engine of [GameEngine, BrowserEngine]) {
    const engine = new Engine({ rng: () => 0 });
    const host = engine.joinPlayer('Manuel');
    const guest = engine.joinPlayer('Clara');
    engine.updateSettings(host.token, { maxRounds: 5 });
    const custom = [
      '¿Quién se come el último trozo?',
      '¿Quién llega siempre tarde?',
      '¿Quién se ríe en el peor momento?',
      '¿Quién ayuda sin que se lo pidan?',
      '¿Quién pierde siempre las llaves?',
    ];
    for (const q of custom) engine.addCustomQuestion(host.token, q, 'funny');
    const seen = [];
    for (let round = 0; round < 5; round += 1) {
      engine.startNextRound(host.token);
      seen.push(engine.getSnapshot(host.playerId).currentQuestion);
      engine.castVote(host.token, guest.playerId);
      engine.castVote(guest.token, host.playerId);
      engine.revealResults(host.token);
    }
    assert.deepEqual(seen, custom);
  }
});

test('v1.2: Pages assets are cache-busted with the game version', async () => {
  const { readFile } = await import('node:fs/promises');
  const { GAME_VERSION } = await import('../docs/game-engine.js');
  const [index, app, engine] = await Promise.all([
    readFile(new URL('../docs/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../docs/app.js', import.meta.url), 'utf8'),
    readFile(new URL('../docs/game-engine.js', import.meta.url), 'utf8'),
  ]);
  // Without ?v=, browsers may run the previous release's JS modules
  // (GitHub Pages serves them with max-age=600) under the new HTML.
  assert.ok(index.includes(`./app.js?v=${GAME_VERSION}`));
  assert.ok(app.includes(`./game-engine.js?v=${GAME_VERSION}`));
  assert.ok(engine.includes(`./questions.js?v=${GAME_VERSION}`));
  assert.ok(index.includes(`Versión ${GAME_VERSION}`));
});
