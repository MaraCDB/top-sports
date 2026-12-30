import { describeSticker } from './announce.js';
import { element } from './dom.js';

const NO_PRIZES = { stickers: [], treat: null };

/** What choosing a mode asks first: which level to restart from, which difficulty, or nothing. */
export function openingChoice({ mode, stage }) {
  if (mode !== 'stages') return 'difficulty';
  return stage > 0 ? 'resume' : 'start';
}

/** Panel that asks the difficulty, showing the record held in each one. */
export function difficultyPanel({ texts, records, mode, onChoose }) {
  return {
    pose: 'hold',
    title: 'Quanto difficile?',
    detail: texts.difficultyHint,
    actions: texts.difficulties.map(({ id, name }) => {
      const best = records[`${mode}-${id}`];
      return {
        label: name,
        note: best === undefined ? undefined : `Record ${texts.showScore?.(mode, best) ?? best}`,
        run: () => onChoose(id),
      };
    }),
  };
}

/** Panel that offers to go on from the saved level or to start over. */
export function resumePanel({ texts, stage, onChoose }) {
  return {
    pose: 'hold',
    title: 'Si riparte!',
    detail: `L'ultima volta: livello ${stage + 1}, ${texts.stages[stage].name.toLowerCase()}`,
    actions: [
      { label: 'Riprendi', note: `Livello ${stage + 1}`, run: () => onChoose(stage) },
      { label: 'Ricomincia', note: 'Dal livello 1', run: () => onChoose(0) },
    ],
  };
}

/** Panel at the end of a match, from the words given by `describeEnding`, with the `prizes` won in it; its choices wait for quiet. */
export function endingPanel({ ending: { pose, title, detail, button }, prizes, mode, onAgain, onDifficulty, onModes }) {
  const difficultyActions = mode === 'stages' ? [] : [{ label: 'Cambia difficoltà', run: onDifficulty }];
  return { pose, title, detail, prizes, waitsForQuiet: true, actions: [{ label: button, run: onAgain }, ...difficultyActions, { label: 'Cambia modo', run: onModes }] };
}

/** Opens the closing panel through `ask(panel, back)`; going back from its difficulties opens it again. */
export function openEnding({ ask, ending, prizes, mode, texts, records, onAgain, onChoose, onLeave }) {
  const showDifficulties = () => ask(difficultyPanel({ texts, records, mode, onChoose }), showEnding);
  const showEnding = () => ask(endingPanel({ ending, prizes, mode, onAgain, onDifficulty: showDifficulties, onModes: onLeave }), onLeave);
  showEnding();
}

/** Panel with the `prizes` of a match left before its end. */
export function prizesPanel({ prizes, onContinue }) {
  return {
    pose: 'win',
    title: prizes.stickers.length === 1 ? 'Figurina vinta!' : 'Figurine vinte!',
    detail: '',
    prizes,
    actions: [{ label: 'Continua', run: onContinue }],
  };
}

/** Panel shown while a match is stopped. */
export function pausePanel({ onResume, onLeave }) {
  return {
    pose: 'hold',
    title: 'Pausa',
    detail: '',
    actions: [
      { label: 'Continua', run: onResume },
      { label: 'Esci', run: onLeave },
    ],
  };
}

/**
 * The one panel of the game, drawn inside `overlay`; what is `behind` it cannot be used meanwhile.
 * The back button closes it, then runs the `back` given to `openPanel`.
 * With `waitsForQuiet` the choices appear, and the back button works, only after the quiet told by `presses` (see `watchPresses`).
 * A press that began before then never chooses.
 */
export function createPanel(overlay, { behind, presses }) {
  const document = overlay.ownerDocument;
  const picture = element(document, 'img', { className: 'card-picture', alt: '' });
  const title = element(document, 'h2', { className: 'card-title', id: 'panel-title' });
  const detail = element(document, 'p', { className: 'card-detail' });
  const stickers = element(document, 'ul', { className: 'won-stickers' });
  const treat = element(document, 'p', { className: 'won-treat' });
  const prizeBox = element(document, 'div', { className: 'prizes' }, [stickers, treat]);
  const choices = element(document, 'div', { className: 'choices' });
  let goBack = null;
  let isWaiting = false;
  const card = element(document, 'div', { className: 'card' }, [picture, title, detail, prizeBox, choices]);
  overlay.append(card);

  function startWaiting() {
    isWaiting = true;
    choices.className = 'choices after-quiet is-waiting';
    presses.awaitQuiet(() => {
      isWaiting = false;
      choices.className = 'choices after-quiet';
    });
  }

  function stopWaiting() {
    presses.stopWaiting();
    isWaiting = false;
    choices.className = 'choices';
  }

  function close() {
    stopWaiting();
    overlay.hidden = true;
    behind.inert = false;
    goBack = null;
  }

  function choiceButton({ label, note, run }) {
    const button = element(document, 'button', { type: 'button' }, [label]);
    if (note) button.append(element(document, 'small', {}, [note]));
    button.addEventListener('click', (event) => {
      if (presses.beganEarly(event)) return;
      close();
      run();
    });
    return button;
  }

  function showPrizes({ stickers: ids, treat: treatName }) {
    prizeBox.hidden = !ids.length;
    card.classList.toggle('has-prizes', ids.length > 0);
    card.classList.toggle('has-many-prizes', ids.length > 3);
    stickers.replaceChildren(
      ...ids.map((id) => {
        const { canvas, title: name } = describeSticker(document, id);
        return element(document, 'li', {}, [canvas, name]);
      }),
    );
    treat.hidden = !treatName;
    treat.replaceChildren(...(treatName ? [element(document, 'b', {}, [`Premio: ${treatName}!`]), " Si accende e si spegne nell'album"] : []));
  }

  return {
    openPanel({ picture: source, title: heading, detail: text, prizes = NO_PRIZES, waitsForQuiet = false, actions, back = () => {} }) {
      stopWaiting();
      picture.src = source;
      title.textContent = heading;
      detail.textContent = text;
      showPrizes(prizes);
      choices.replaceChildren(...actions.map(choiceButton));
      if (waitsForQuiet) startWaiting();
      goBack = back;
      behind.inert = true;
      overlay.hidden = false;
      overlay.focus({ preventScroll: true });
    },
    close,
    isOpen: () => !overlay.hidden,
    back() {
      if (isWaiting) return;
      const afterClosing = goBack;
      close();
      afterClosing?.();
    },
  };
}
