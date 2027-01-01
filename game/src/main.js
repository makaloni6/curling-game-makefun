// Glasswake: opens the rink, turns pages, and runs the clock. The rules live in rules/, the ice in
// sheet/, the stones in stones/, the rival in rival/, a match's turn order in play/rally.js.

import { copyGlass, createGlass } from './sheet/glass.js';
import { findRink } from './sheet/rinks.js';
import { RIVAL, YOU, createMatch, loadMatch, saveMatch, totalScore, winner } from './rules/match.js';
import { CLUBS, HOME_CLUB, LEVELS, findClub, handOf } from './rival/clubs.js';
import { createRally, goOn, letGo, mayYouSweep, pickCall, setAim, startSlide, updateRally } from './play/rally.js';
import { PROBLEMS, setProblem } from './play/problems.js';
import { listen, takePresses } from './play/controls.js';
import { keepMatch, keptMatch, loadSeason, saveSeason } from './play/season.js';
import { VIEWS, cameraTo, createCamera, followStone, toIce, updateCamera } from './view/camera.js';
import { createCast, poseCast, poseWinners, updateCast } from './view/cast.js';
import { chipsFromKnock, confetti, createSparks, frostFromBroom, snowfall, updateSparks } from './view/sparks.js';
import { createStage, drawStage, resizeStage, setRink, setStoneColors } from './view/stage.js';
import { gaugeBox } from './hud/handBar.js';
import { drawHud } from './hud/hud.js';
import { paintIceDecal } from './hud/icePaint.js';
import { layoutOf } from './hud/layout.js';
import { buttonAt } from './hud/signs.js';
import { createSound, followIce, playCheer, playClick, playKnock, playPlates, playRelease, playResult, setMuted, wakeSound } from './sound/rinkSound.js';

const rinkCanvas = document.getElementById('rink');
const signCanvas = document.getElementById('signs');
const signs = signCanvas.getContext('2d');
const status = document.getElementById('status');
const query = new URLSearchParams(location.search);

const season = loadSeason();
const app = {
  page: 'title', before: 'title', season, rally: null, rink: null, club: null, context: {}, choice: { club: 'rookmoor', rink: 'lantern-quay', ends: season.ends, stonesEach: season.stonesEach, level: season.level },
  camera: createCamera(), cast: null, sparks: createSparks(), floaters: [], sound: createSound(), controls: listen(signCanvas),
  time: 0, pixel: 1, above: false, slow: 0, hasKept: Boolean(keptMatch()), dragging: null, random: Math.random,
};
app.sound.muted = season.muted;

const stage = createStage(rinkCanvas);
stage.quality = query.get('light') ?? season.quality;

// ---- opening a rink -------------------------------------------------------------------------

function openRink(rink, club) {
  if (app.rink !== rink) setRink(stage, rink.look, paintIceDecal(rink.name), 7 + rink.name.length);
  setStoneColors(stage, [[HOME_CLUB.cap, HOME_CLUB.trim], [club.cap, club.trim]]);
  app.rink = rink;
  app.club = club;
  app.cast = createCast(club);
}

const say = (text) => {
  if (status.textContent !== text) status.textContent = text;
};

function floater(text, x, y, { color = '#fff', size = 22, life = 1.5 } = {}) {
  app.floaters.push({ text, x, y, color, size, life, age: 0 });
}

/** Everything the match announces, turned into sound, sparks and memory. */
function hear(event, detail) {
  const { sound, sparks, camera } = app;
  if (event === 'turn') {
    app.floaters = [];
    if (!detail.puzzle) {
      const snapshot = { ...detail.match, stones: detail.match.stones.filter((s) => s !== detail.stone) };
      keepMatch(JSON.stringify({ match: saveMatch(snapshot), club: app.club.id, rink: app.rink.id, context: app.context, tally: detail.tally }));
      app.hasKept = true;
    }
    say(detail.thrower === YOU ? `Your stone. End ${detail.match.end}.` : `${app.club.name} to throw.`);
  } else if (event === 'knock') {
    playKnock(sound, detail.force);
    chipsFromKnock(sparks, detail.x, detail.y, detail.force);
    camera.shake = Math.max(camera.shake, Math.min(1.6, detail.force * 0.6));
    if (detail.force > 0.9) app.slow = 0.32;
  } else if (event === 'release') playRelease(sound, detail.clean);
  else if (event === 'pick') playClick(sound);
  else if (event === 'verdict') {
    say(`${detail.title}. ${detail.detail}.`);
    playCheer(sound, detail.removed > 1 || detail.onButton ? 1 : detail.tone === 'good' ? 0.5 : 0.12);
    stage.cheer = detail.removed > 1 || detail.onButton ? 1 : detail.tone === 'good' ? 0.45 : 0;
  } else if (event === 'end') {
    playPlates(sound, detail.count);
    stage.cheer = detail.count ? 0.8 : 0.1;
  } else if (event === 'win' || event === 'lose') finishMatch(event === 'win');
}

function finishMatch(won) {
  playResult(app.sound, won);
  stage.cheer = won ? 1 : 0.35;
  if (won) confetti(app.sparks, 420);
  if (app.rally.puzzle) {
    if (won && !season.solved.includes(app.context.problem)) season.solved.push(app.context.problem);
  } else {
    season.played++;
    if (won) season.won++;
    app.context.litNow = false;
    if (won && app.context.bonspiel && !season.beaten.includes(app.club.id)) {
      season.beaten.push(app.club.id);
      app.context.litNow = true;
    }
    app.context.beaten = season.beaten.length;
    keepMatch(null);
    app.hasKept = false;
    const { match } = app.rally;
    say(`${winner(match) === YOU ? 'You win' : `${app.club.name} win`}, ${totalScore(match, YOU)} to ${totalScore(match, RIVAL)}.`);
  }
  saveSeason(season);
}

function beginMatch({ club, rink, ends, stonesEach, level, context }) {
  openRink(rink, club);
  const match = createMatch({ ends, stonesEach, hammer: app.random() < 0.5 ? YOU : RIVAL, ice: rink.ice });
  app.context = { ...context, clubId: club.id, rinkId: rink.id, ends, stonesEach, level };
  startRally(match, handOf(club, LEVELS[level]));
}

function startRally(match, hand, puzzle = null) {
  app.sparks = createSparks();
  app.floaters = [];
  stage.cheer = 0;
  app.above = false;
  app.rally = createRally(match, app.club, hand, { emit: hear, puzzle, random: app.random });
  app.page = 'play';
  cameraTo(app.camera, VIEWS.aim);
}

function resumeMatch() {
  const kept = JSON.parse(keptMatch());
  openRink(findRink(kept.rink), findClub(kept.club));
  app.context = kept.context;
  startRally(loadMatch(kept.match), handOf(app.club, LEVELS[kept.context.level]));
  app.rally.tally = kept.tally;
}

function openProblem(index) {
  openRink(findRink('lantern-quay'), findClub('rookmoor'));
  app.context = { problem: index };
  startRally(setProblem(PROBLEMS[index]), handOf(app.club, LEVELS[1]), PROBLEMS[index]);
}

function restart() {
  const { context } = app;
  if (context.problem !== undefined) openProblem(context.problem);
  else beginMatch({ club: findClub(context.clubId), rink: findRink(context.rinkId), ends: context.ends, stonesEach: context.stonesEach, level: context.level, context: { bonspiel: context.bonspiel } });
}

function leave() {
  const { context } = app;
  app.rally = null;
  app.page = context.problem !== undefined ? 'problems' : context.bonspiel ? 'bonspiel' : 'title';
  cameraTo(app.camera, VIEWS.town);
}

// ---- pages and buttons ----------------------------------------------------------------------

function press(id) {
  playClick(app.sound);
  const [verb, ...rest] = id.split('-');
  const tail = rest.join('-');
  const { choice, rally } = app;
  if (id === 'resume') resumeMatch();
  else if (['bonspiel', 'friendly', 'problems'].includes(id)) app.page = id;
  else if (id === 'help') {
    app.before = app.page;
    app.page = 'help';
  } else if (id === 'back') {
    app.page = app.page === 'help' ? app.before : 'title';
    app.before = 'title';
  } else if (id === 'mute') {
    season.muted = !season.muted;
    setMuted(app.sound, season.muted);
    saveSeason(season);
  } else if (id === 'quality') {
    season.quality = stage.quality === 'high' ? 'low' : 'high';
    stage.quality = season.quality;
    pace.locked = true;
    saveSeason(season);
  } else if (id === 'start-friendly') {
    Object.assign(season, { ends: choice.ends, stonesEach: choice.stonesEach, level: choice.level });
    saveSeason(season);
    beginMatch({ club: findClub(choice.club), rink: findRink(choice.rink), ends: choice.ends, stonesEach: choice.stonesEach, level: choice.level, context: {} });
  } else if (verb === 'club') {
    choice.club = tail;
    choice.rink = findClub(tail).rink;
  } else if (verb === 'rink') choice.rink = tail;
  else if (verb === 'length') [choice.ends, choice.stonesEach] = rest.map(Number);
  else if (verb === 'level') choice.level = Number(tail);
  else if (verb === 'play') {
    const club = CLUBS.find((c) => c.id === tail);
    beginMatch({ club, rink: findRink(club.rink), ends: 4, stonesEach: 8, level: 1, context: { bonspiel: true } });
  } else if (verb === 'problem') openProblem(Number(tail));
  else if (id === 'pause') app.page = 'pause';
  else if (id === 'unpause') app.page = 'play';
  else if (id === 'restart') restart();
  else if (id === 'leave') leave();
  else if (id === 'camera') app.above = !app.above;
  else if (id === 'next-end') goOn(rally);
  else if (verb === 'call') pickCall(rally, Number(tail));
  else if (id === 'curl-up') setAim(rally, { handle: -1 });
  else if (id === 'curl-down') setAim(rally, { handle: 1 });
  else if (id === 'throw') startSlide(rally);
}

function pressKey(code) {
  const { rally, page } = app;
  if (code === 'KeyM') press('mute');
  else if (page === 'help') press('back');
  else if (page === 'pause' && (code === 'KeyP' || code === 'Escape')) app.page = 'play';
  else if (page !== 'play') {
    if (code === 'Escape' && page !== 'title') app.page = 'title';
    if (page === 'title' && code === 'Enter') press(app.hasKept ? 'resume' : 'bonspiel');
  } else if (code === 'KeyP' || code === 'Escape') app.page = 'pause';
  else if (code === 'KeyC') app.above = !app.above;
  else if (code === 'KeyR' && (rally.phase === 'final' || rally.phase === 'puzzleEnd')) restart();
  else if (code === 'Space' || code === 'Enter') {
    if (rally.phase === 'aim') startSlide(rally);
    else if (rally.phase === 'slide') letGo(rally);
    else if (rally.phase === 'endcard') goOn(rally);
  } else if (rally.phase === 'aim') {
    if (code === 'KeyQ') setAim(rally, { handle: -1 });
    if (code === 'KeyE') setAim(rally, { handle: 1 });
    if (/^Digit[123]$/.test(code)) pickCall(rally, Number(code[5]) - 1);
  }
}

// ---- hands on the stone ---------------------------------------------------------------------

function holdAim(dt) {
  const { rally, controls } = app;
  const { keys, mouse } = controls;
  const fine = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 0.25 : 1;
  const { aim } = rally;
  const up = keys.has('KeyW') || keys.has('ArrowUp');
  const down = keys.has('KeyS') || keys.has('ArrowDown');
  const left = keys.has('KeyA') || keys.has('ArrowLeft');
  const right = keys.has('KeyD') || keys.has('ArrowRight');
  // The ice runs left to right: up and down move the broom across it, left and right set the weight.
  if (up !== down) setAim(rally, { aimX: aim.aimX + (down ? 1 : -1) * dt * 0.75 * fine });
  if (left !== right) setAim(rally, { weight: aim.weight + (right ? 1 : -1) * dt * 16 * fine });
  if (!mouse.down) app.dragging = null;
  if (app.dragging === 'gauge') {
    const box = gaugeBox(layoutOf(app.vw, app.vh).hand);
    setAim(rally, { weight: ((mouse.x / app.pixel - box.x) / box.w) * 100 });
  } else if (app.dragging === 'ice') {
    const spot = toIce(app.camera, mouse.x / app.pixel, mouse.y / app.pixel);
    if (spot) setAim(rally, { aimX: spot.x });
  }
}

/** -1, 0, 1 or null from the keys, or from where the held mouse sits beside the stone. */
function sweepAsked() {
  const { controls, rally } = app;
  const { keys, mouse } = controls;
  if (!mayYouSweep(rally)) return null;
  const up = keys.has('KeyW') || keys.has('ArrowUp');
  const down = keys.has('KeyS') || keys.has('ArrowDown');
  if (up !== down) return up ? -1 : 1;
  if (keys.has('Space')) return 0;
  if (!mouse.down) return null;
  const over = buttonAt(mouse.x / app.pixel, mouse.y / app.pixel);
  if (over?.startsWith('sweep-')) return { 'sweep-up': -1, 'sweep-across': 0, 'sweep-down': 1 }[over];
  if (over) return null;
  const spot = toIce(app.camera, mouse.x / app.pixel, mouse.y / app.pixel);
  const off = spot ? spot.x - rally.stone.x : 0;
  return Math.abs(off) < 0.3 ? 0 : Math.sign(off);
}

function takeInput() {
  const { controls } = app;
  const { pressed, clicks, wheel } = takePresses(controls);
  if (controls.woken) wakeSound(app.sound);
  for (const code of pressed) pressKey(code);
  for (const click of clicks) {
    const id = buttonAt(click.x / app.pixel, click.y / app.pixel);
    if (id === 'gauge') app.dragging = 'gauge';
    else if (id && !id.startsWith('sweep-')) press(id);
    else if (!id && app.page === 'play') {
      if (app.rally.phase === 'aim') app.dragging = 'ice';
      else if (app.rally.phase === 'slide') letGo(app.rally);
    }
  }
  if (wheel && app.page === 'play' && app.rally.phase === 'aim') setAim(app.rally, { weight: app.rally.aim.weight - wheel });
}

// ---- the clock ------------------------------------------------------------------------------

function aimCamera() {
  const { camera, rally } = app;
  if (!rally) {
    cameraTo(camera, { ...VIEWS.town, turn: VIEWS.town.turn + Math.sin(app.time * 0.07) * 0.16 });
    return;
  }
  const { phase, stone, run } = rally;
  if (phase === 'final' || phase === 'puzzleEnd') cameraTo(camera, VIEWS.podium);
  else if (app.above && phase !== 'slide') cameraTo(camera, VIEWS.above);
  else if (phase === 'slide') cameraTo(camera, { ...VIEWS.hack, y: stone.y + 2.8 });
  else if (phase === 'run' && !run.knocks && stone.live) followStone(camera, stone);
  else if (phase === 'run' || phase === 'settle' || phase === 'endcard') cameraTo(camera, VIEWS.house);
  else cameraTo(camera, VIEWS.aim);
}

function advance(dt) {
  app.time += dt;
  const { rally, sparks, controls } = app;
  if (rally && app.page === 'play') {
    if (rally.phase === 'aim') holdAim(dt);
    app.slow = Math.max(0, app.slow - dt);
    const pace = app.slow > 0 ? 0.3 : 1;
    updateRally(rally, dt * pace, { sweep: rally.phase === 'run' ? sweepAsked() : null, hurry: controls.keys.has('KeyF') });
    updateCast(app.cast, rally, dt);
    if (rally.phase === 'run' && rally.run.sweep !== null) frostFromBroom(sparks, rally.stone.x, rally.stone.y + 0.32, rally.run.sweep);
  }
  stage.cheer *= Math.exp(-dt * (rally?.phase === 'final' ? 0.05 : 0.9));
  for (const f of app.floaters) f.age += dt;
  app.floaters = app.floaters.filter((f) => f.age < f.life);
  aimCamera();
  snowfall(sparks, dt, [app.camera.now.x, app.camera.now.y]);
  updateSparks(sparks, dt);
  const running = rally?.phase === 'run' && app.page === 'play';
  const sliding = rally?.phase === 'slide' && app.page === 'play';
  followIce(app.sound, { speed: running ? Math.hypot(rally.stone.vx, rally.stone.vy) : sliding ? 1.6 : 0, sweeping: running && rally.run.sweep !== null, glass: running && rally.run.sweep !== null, time: app.time, tune: !rally });
}

const idle = { match: setProblem(PROBLEMS[4]), glass: null };
idle.glass = copyGlass(idle.match.glass ?? createGlass());

function fitWindow() {
  const width = Math.max(320, window.innerWidth);
  const height = Math.max(240, window.innerHeight);
  const dense = Math.min(stage.quality === 'high' ? 2 : 1, window.devicePixelRatio || 1);
  resizeStage(stage, Math.round(width * dense), Math.round(height * dense));
  const signDense = Math.min(2, window.devicePixelRatio || 1);
  if (signCanvas.width !== Math.round(width * signDense) || signCanvas.height !== Math.round(height * signDense)) {
    signCanvas.width = Math.round(width * signDense);
    signCanvas.height = Math.round(height * signDense);
  }
  app.pixel = Math.min(width / 1280, height / 800);
  app.vw = width / app.pixel;
  app.vh = height / app.pixel;
  return signDense;
}

function draw(dt) {
  const signDense = fitWindow();
  updateCamera(app.camera, dt, app.vw, app.vh, app.time);
  const { rally } = app;
  const match = rally?.match ?? idle.match;
  drawStage(stage, app.camera, {
    glass: rally ? match.glass : idle.glass,
    stones: match.stones.filter((s) => s.live),
    sparks: app.sparks,
    pose: !rally ? () => {} : rally.phase === 'final' ? poseWinners(app.cast, winner(match), app.time) : poseCast(app.cast, rally),
  }, app.time);
  signs.setTransform(app.pixel * signDense, 0, 0, app.pixel * signDense, 0, 0);
  signs.clearRect(0, 0, app.vw, app.vh);
  drawHud(signs, app.vw, app.vh, app);
}

// A laptop waking up can lose the graphics card for a moment. The match is saved, so start over clean.
rinkCanvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
rinkCanvas.addEventListener('webglcontextrestored', () => location.reload());

// Look away and the match waits: a hidden tab stops the clock, so stop the stone's rumble with it.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (app.page === 'play') app.page = 'pause';
    app.sound.ctx?.suspend();
  } else app.sound.ctx?.resume();
});

/** Drop to the lighter picture when a slow graphics card cannot keep up, unless `?light=` asked for one. */
const pace = { slow: 0, locked: query.has('light') };
function watchPace(seconds) {
  if (pace.locked || stage.quality !== 'high' || document.hidden) return;
  pace.slow = Math.max(0, pace.slow + (seconds > 0.038 && seconds < 1 ? 1 : -2));
  if (pace.slow > 90) stage.quality = season.quality = 'low';
}

let last = 0;
function frame(now) {
  watchPace((now - last) / 1000);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  takeInput();
  advance(dt);
  draw(dt);
  requestAnimationFrame(frame);
}

openRink(findRink('lantern-quay'), findClub('rookmoor'));
cameraTo(app.camera, VIEWS.town, { cut: true });
// A handle for play-testing from the console: the live state and the clock, nothing the game needs.
window.glasswake = { app, stage, advance, draw, takeInput, press };
requestAnimationFrame(frame);
