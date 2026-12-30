import { playerUrl } from './art/player.js';
import { connectControls, createControls, nextFocus, watchPresses } from './controls.js';
import { SPORTS, TREATS } from './data.js';
import { createUpdates } from './device.js';
import { createFrame } from './frame.js';
import { applyEvent } from './progress.js';
import { describeEnding } from './rules.js';
import { hasTreat, switchTreat } from './save.js';
import { describeAlbum, showAlbum } from './screens/album.js';
import { createAnnouncements } from './screens/announce.js';
import { element, icon } from './screens/dom.js';
import { showHome } from './screens/home.js';
import { showMatch } from './screens/match.js';
import { showModes } from './screens/modes.js';
import { createPanel, difficultyPanel, openEnding, openingChoice, pausePanel, prizesPanel, resumePanel } from './screens/panel.js';
import { showSports } from './screens/sports.js';
import { createSounds, endingSound, soundFor } from './sounds.js';
import { SPORT_PARTS } from './sports/index.js';

const ALBUM = icon('<path d="M7 3h12v18H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="m12.5 7.5 1.3 2.8 3 .3-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.3z" fill="#ffd23f" stroke-width="1.6"/>');
const SPEAKER = '<path d="M4 9h4l5-4v14l-5-4H4z"/>';
const SPEAKER_ON = icon(`${SPEAKER}<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>`);
const SPEAKER_OFF = icon(`${SPEAKER}<path d="m16 9 6 6M22 9l-6 6"/>`);

/** The pages open after going forward to a new one or back; the first one is never closed. */
export function navigate(stack, action) {
  if (action.type === 'open') return [...stack, action.page];
  return stack.length > 1 ? stack.slice(0, -1) : stack;
}

/** Counts a match event, schedules the save and plays its sound, in this order. */
export function recordEvent({ state, sportId, event, keeper, sounds }) {
  const counted = applyEvent(state, sportId, event);
  keeper.schedule(counted.state);
  sounds.play(soundFor(event));
  return counted;
}

const pictureOf = (texts, pose) => texts.picture?.(pose) ?? playerUrl(pose);

/**
 * Starts the game inside `root`; `keeper` reads and writes the save like `createStorage`.
 * `serviceWorker` is the one of the browser, when it has it: a new version reloads the page only on the home page, out of full screen.
 */
export function createGame({ root, keeper, random, isEmbedded, serviceWorker }) {
  const document = root.ownerDocument;
  const window = document.defaultView;
  const box = element(document, 'main', { className: 'screen' });
  const overlay = element(document, 'div', { className: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'panel-title', tabindex: '-1', hidden: true });
  const canvas = element(document, 'canvas');
  const speaker = element(document, 'button', { type: 'button', className: 'tag speaker' });
  const albumButton = element(document, 'button', { type: 'button', className: 'tag album', innerHTML: ALBUM, 'aria-label': 'Album delle figurine' });
  const tools = element(document, 'div', { className: 'tools' }, [albumButton, speaker]);
  root.replaceChildren(box, overlay);
  const panel = createPanel(overlay, { behind: box, presses: watchPresses(window) });
  const sounds = createSounds({ random });
  const controls = createControls({ send, isPlaying });
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const updates = createUpdates({ serviceWorker, isFree: isAtRest, flush: keeper.flush, reload: () => window.location.reload() });
  let state = keeper.read();
  let stack = [{ name: 'home' }];
  let screen = null;

  const PAGES = {
    home: () => showHome(box, { isEmbedded, onPlay: () => openPage({ name: 'sports' }) }),
    sports: () => showSports(box, { parts: SPORT_PARTS, tools, onHome: leavePage, onPick: (sport) => openPage({ name: 'modes', sport }) }),
    modes: ({ sport }) => {
      const { texts } = SPORT_PARTS[sport];
      return showModes(box, { modes: texts.modes, pictureOf: (pose) => pictureOf(texts, pose), tools, onBack: leavePage, onPick: (mode) => chooseMode(sport, mode) });
    },
    album: ({ sport }) => showAlbum(box, { sport, describe: (chosen) => describeAlbum(state, chosen), onBack: leavePage, onTreat: turnTreat }),
    match: startMatch,
  };

  function render() {
    controls.releaseAll();
    const left = screen;
    left?.leave?.();
    panel.close();
    const page = stack.at(-1);
    box.className = `screen ${page.name}-page`;
    box.dataset.sport = page.sport ?? '';
    box.dataset.mode = page.mode ?? '';
    screen = PAGES[page.name](page);
    screen.layout?.();
    left?.showPrizes?.();
    updates.apply();
  }

  function openPage(page) {
    stack = navigate(stack, { type: 'open', page });
    if (!isEmbedded) window.history.pushState({ depth: stack.length }, '');
    render();
  }

  function replacePage(page) {
    stack = navigate(navigate(stack, { type: 'back' }), { type: 'open', page });
    render();
  }

  function leavePage() {
    if (stack.length === 1) return;
    if (!isEmbedded) {
      screen.leave?.();
      return window.history.back();
    }
    stack = navigate(stack, { type: 'back' });
    render();
  }

  function followHistory({ state: entry }) {
    const depth = entry?.depth ?? 1;
    if (depth > stack.length) return window.history.go(stack.length - depth);
    if (depth === stack.length) return;
    while (stack.length > depth) stack = navigate(stack, { type: 'back' });
    render();
  }

  function ask(texts, spec, back) {
    panel.openPanel({ ...spec, picture: pictureOf(texts, spec.pose), back });
  }

  function chooseMode(sport, mode) {
    const { texts } = SPORT_PARTS[sport];
    const { stage, records } = state.sports[sport];
    const start = (choice) => openPage({ name: 'match', sport, mode, ...choice });
    const choice = openingChoice({ mode, stage });
    if (choice === 'start') start({ stage: 0 });
    else if (choice === 'resume') ask(texts, resumePanel({ texts, stage, onChoose: (chosen) => start({ stage: chosen }) }));
    else ask(texts, difficultyPanel({ texts, records, mode, onChoose: (difficulty) => start({ difficulty }) }));
  }

  function startMatch(page) {
    const { sport, mode, stage, difficulty } = page;
    const part = SPORT_PARTS[sport];
    const { texts } = part;
    const announcements = createAnnouncements();
    let hasNewTreat = false;

    function count(event) {
      const counted = recordEvent({ state, sportId: sport, event, keeper, sounds });
      state = counted.state;
      announcements.add(counted.stickers);
      hasNewTreat ||= counted.treat;
      return counted;
    }

    const takePrizes = () => ({ stickers: announcements.takeEarned(), treat: hasNewTreat ? TREATS[sport] : null });

    function playEnding(prizes, isSuccess) {
      sounds.play(endingSound({ hasTreat: Boolean(prizes.treat), hasSticker: prizes.stickers.length > 0, isSuccess }));
    }

    function showPrizes() {
      const prizes = takePrizes();
      if (!prizes.stickers.length) return;
      playEnding(prizes, false);
      ask(texts, prizesPanel({ prizes, onContinue: updates.apply }), updates.apply);
    }

    function finish(result, previousRecord) {
      const difficultyName = texts.difficulties.find(({ id }) => id === difficulty)?.name;
      const ending = describeEnding({ result, best: previousRecord, texts, mode, stage, difficultyName });
      const prizes = takePrizes();
      playEnding(prizes, result.isStage || ending.isRecord);
      controls.releaseAll();
      const onAgain = () => replacePage(result.isStage ? { ...page, stage: result.isLastStage ? 0 : stage + 1 } : page);
      const onChoose = (chosen) => replacePage({ ...page, difficulty: chosen });
      const { records } = state.sports[sport];
      openEnding({ ask: (spec, back) => ask(texts, spec, back), ending, prizes, mode, texts, records, onAgain, onChoose, onLeave: leavePage });
    }

    const settings = { mode, stage, difficulty, random, isCalm: calm.matches, hasTreat: hasTreat(state, sport), emit: count };
    const onAnnounce = () => sounds.play('sticker');
    return { ...showMatch(box, { canvas, part, settings, announcements, onAnnounce, onBack: leavePage, onEnd: finish }), showPrizes };
  }

  function isAtRest() {
    return stack.length === 1 && !panel.isOpen() && !document.fullscreenElement;
  }

  function isPlaying() {
    return Boolean(screen?.isPlaying?.()) && !panel.isOpen();
  }

  function pause() {
    if (!isPlaying()) return;
    controls.releaseAll();
    screen.pause();
    const { resume } = screen;
    const { texts } = SPORT_PARTS[stack.at(-1).sport];
    ask(texts, pausePanel({ onResume: resume, onLeave: leavePage }), resume);
  }

  function choices() {
    const area = panel.isOpen() ? overlay : box;
    return [...area.querySelectorAll('button:not(:disabled), a[href]')].filter(
      (node) => node.getClientRects().length > 0 && window.getComputedStyle(node).visibility !== 'hidden',
    );
  }

  function dropChoice() {
    root.querySelector('.is-chosen')?.classList.remove('is-chosen');
  }

  function choose(node) {
    dropChoice();
    node.classList.add('is-chosen');
    node.focus();
  }

  function firstChoice(shown) {
    return shown.find((node) => !node.closest('.bar, .top')) ?? shown[0];
  }

  function moveChoice(direction) {
    const shown = choices();
    if (!shown.length) return;
    const current = shown.indexOf(document.activeElement);
    const rectangles = shown.map((node) => node.getBoundingClientRect());
    choose(current < 0 ? firstChoice(shown) : shown[nextFocus(rectangles, current, direction)]);
  }

  function confirmChoice() {
    const shown = choices();
    if (shown.includes(document.activeElement)) document.activeElement.click();
    else if (shown.length) choose(firstChoice(shown));
  }

  function goBack() {
    if (panel.isOpen()) panel.back();
    else if (isPlaying()) pause();
    else leavePage();
  }

  function send(command) {
    if (command.type === 'move') moveChoice(command.direction);
    else if (command.type === 'confirm') confirmChoice();
    else if (command.type === 'back') goBack();
    else if (!screen?.match) return;
    else if (command.type === 'aim') screen.aim(command.point);
    else if (command.type === 'steer') screen.match.steer(command.direction, command.isDown);
    else screen.match[command.type]();
  }

  function relayout() {
    root.dataset.shape = root.clientWidth > root.clientHeight ? 'wide' : 'tall';
    screen?.layout?.();
  }

  speaker.addEventListener('click', () => turnSound(!state.isSoundOn));
  albumButton.addEventListener('click', () => openPage({ name: 'album', sport: stack.at(-1).sport ?? SPORTS[0].id }));

  function showSound() {
    speaker.innerHTML = state.isSoundOn ? SPEAKER_ON : SPEAKER_OFF;
    speaker.setAttribute('aria-label', state.isSoundOn ? 'Suoni accesi' : 'Suoni spenti');
    sounds.turn(state.isSoundOn);
  }

  function turnSound(isSoundOn) {
    state = { ...state, isSoundOn };
    keeper.schedule(state);
    showSound();
  }

  function turnTreat(sport) {
    state = switchTreat(state, sport);
    keeper.schedule(state);
  }

  for (const type of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(type, () => sounds.wake(), { capture: true });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('[data-button]')) dropChoice();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return updates.look();
    pause();
    keeper.flush();
  });
  document.addEventListener('fullscreenchange', updates.apply);
  window.addEventListener('pagehide', () => keeper.flush());
  if (!isEmbedded) {
    window.history.replaceState({ depth: 1 }, '');
    window.addEventListener('popstate', followHistory);
    createFrame({ root: document.body, onResize: relayout });
  }
  connectControls(controls, { field: canvas, root: document.body, page: window });
  new window.ResizeObserver(relayout).observe(root);
  showSound();
  relayout();
  render();
}
