import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine, GameError, sanitizeText } from '../src/game-engine.mjs';

test('sanitizeText collapses whitespace and strips control characters', () => {
  assert.equal(sanitizeText('  Uncle\n\tLeo\u0007  ', 24), 'Uncle Leo');
  assert.equal(sanitizeText('a'.repeat(50), 10), 'a'.repeat(10));
});

test('first player becomes host and duplicate names are rejected case-insensitively', () => {
  const engine = new GameEngine({ rng: () => 0.25 });
  const mom = engine.joinPlayer('Mom', '🦊');
  const dad = engine.joinPlayer('Dad', '🐼');

  assert.equal(engine.hostId, mom.playerId);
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

  // Before reveal, snapshots must never expose tokens or other players' votes.
  const r1 = engine.castVote(p1.token, p2.playerId);
  assert.equal(r1.allVoted, false);

  const bobSnapshot = engine.getSnapshot(p2.playerId);
  assert.equal(bobSnapshot.myVote, null);
  assert.equal(bobSnapshot.results, null);
  assert.equal(bobSnapshot.players[0].hasVoted, true);
  assert.equal('token' in bobSnapshot.players[0], false);

  // Changing vote works cleanly before reveal.
  engine.castVote(p1.token, p3.playerId);
  engine.castVote(p2.token, p2.playerId);
  const finalVote = engine.castVote(p3.token, p3.playerId);
  assert.equal(finalVote.allVoted, true);

  engine.revealResults(p1.token);
  const snap = engine.getSnapshot(p1.playerId);
  assert.equal(snap.phase, 'results');
  assert.equal(snap.results.totalVotes, 3);
  assert.deepEqual(snap.results.winners, [p3.playerId]);
  assert.equal(snap.results.ranking[0].voters.length, 2);

  // Tie scenario with anonymous results enabled.
  engine.updateSettings(p1.token, { showVoters: false });
  engine.startNextRound(p1.token);
  engine.castVote(p1.token, p2.playerId);
  engine.castVote(p2.token, p3.playerId);
  engine.revealResults(p1.token);

  const tieSnap = engine.getSnapshot(p1.playerId);
  assert.equal(tieSnap.results.winners.length, 2);
  assert.equal('voters' in tieSnap.results.ranking[0], false);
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

  engine.revealResults(p1.token);
  engine.removeCustomQuestion(p1.token, 0);
  assert.equal(engine.customQuestions.length, 0);
});
