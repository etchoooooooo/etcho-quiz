const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/course-classroom.js');
const initial = M.initial('1234', 'a'.repeat(24), 0, 1000);
const change = (state, playing, position, restart = false) =>
  M.transition(state, { type: 'playback', playing, position, restart }, 1000, 2);
const start = change(initial, true, 0);
const clip = { duration: 28, time: 0, playing: false, buffering: false, ended: false };
const play = (command, state, mem, force = false) =>
  M.playbackPlan(command, 1000, { ...clip, ...state }, mem, force);

test('late join seeks forward once, including during a duplicate snapshot', () => {
  const first = M.playbackPlan(start, 6000, clip);
  assert.equal(first.seek, 5);
  assert.equal(first.play, true);
  const duplicate = play(start, { buffering: true }, first.next);
  assert.equal(duplicate.seek, null);
  assert.equal(duplicate.play, false);
  assert.equal(duplicate.pause, false);
});

test('resume, stale event and reconnect never seek backwards', () => {
  const pause = change(start, false, 4);
  const resume = change(pause, true, 4);
  const paused = play(pause, { time: 6, playing: true }, { rev: start.rev });
  assert.equal(paused.pause, true);
  assert.equal(paused.seek, null);
  const resumed = play(resume, { time: 6, buffering: true, requested: false }, paused.next);
  assert.equal(resumed.play, true);
  assert.equal(resumed.seek, null);
  assert.equal(play(pause, { time: 7 }, resumed.next).pause, false);
  assert.equal(play(resume, { time: 7 }, resumed.next, true).seek, null);
});

test('only explicit replay wraps to zero, once for each pupil', () => {
  const playing = { time: 14, playing: true };
  const repeat = change(start, true, 0);
  const steady = play(repeat, playing, { rev: start.rev });
  assert.equal(steady.seek, null);
  const restart = change(repeat, true, 0, true);
  const replay = play(restart, playing, steady.next);
  assert.equal(replay.seek, 0);
  assert.equal(replay.play, true);
  assert.equal(play(restart, playing, replay.next, true).seek, null);
  assert.equal(M.transition(restart, { type: 'index', index: 1 }, 1100, 2).replayRev, 0);
});

test('a delayed pupil finishes without a forced seek, ended clips stay stopped', () => {
  const end = change(start, false, 28);
  const tail = play(end, { time: 24, buffering: true }, { rev: start.rev });
  assert.equal(tail.next.tail, true);
  assert.equal(tail.pause, false);
  assert.equal(tail.seek, null);
  const done = { ...tail.next, finished: true };
  assert.equal(play(start, { ended: true }, done, true).play, false);
  assert.equal(play(change(end, true, 0, true), { ended: true }, done).play, true);
});
