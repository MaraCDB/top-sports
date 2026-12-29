import { element } from './dom.js';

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

/** Panel at the end of a match, from the words given by `describeEnding`. */
export function endingPanel({ ending: { pose, title, detail, button }, mode, onAgain, onDifficulty, onModes }) {
  const difficultyActions = mode === 'stages' ? [] : [{ label: 'Cambia difficoltà', run: onDifficulty }];
  return { pose, title, detail, actions: [{ label: button, run: onAgain }, ...difficultyActions, { label: 'Cambia modo', run: onModes }] };
}

/** Opens the closing panel through `ask(panel, back)`; going back from its difficulties opens it again. */
export function openEnding({ ask, ending, mode, texts, records, onAgain, onChoose, onLeave }) {
  const showDifficulties = () => ask(difficultyPanel({ texts, records, mode, onChoose }), showEnding);
  const showEnding = () => ask(endingPanel({ ending, mode, onAgain, onDifficulty: showDifficulties, onModes: onLeave }), onLeave);
  showEnding();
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
 */
export function createPanel(overlay, { behind }) {
  const document = overlay.ownerDocument;
  const picture = element(document, 'img', { className: 'card-picture', alt: '' });
  const title = element(document, 'h2', { className: 'card-title', id: 'panel-title' });
  const detail = element(document, 'p', { className: 'card-detail' });
  const choices = element(document, 'div', { className: 'choices' });
  let goBack = null;
  overlay.append(element(document, 'div', { className: 'card' }, [picture, title, detail, choices]));

  function close() {
    overlay.hidden = true;
    behind.inert = false;
    goBack = null;
  }

  function choiceButton({ label, note, run }) {
    const button = element(document, 'button', { type: 'button' }, [label]);
    if (note) button.append(element(document, 'small', {}, [note]));
    button.addEventListener('click', () => {
      close();
      run();
    });
    return button;
  }

  return {
    openPanel({ picture: source, title: heading, detail: text, actions, back = () => {} }) {
      picture.src = source;
      title.textContent = heading;
      detail.textContent = text;
      choices.replaceChildren(...actions.map(choiceButton));
      goBack = back;
      behind.inert = true;
      overlay.hidden = false;
      overlay.focus({ preventScroll: true });
    },
    close,
    isOpen: () => !overlay.hidden,
    back() {
      const afterClosing = goBack;
      close();
      afterClosing?.();
    },
  };
}
