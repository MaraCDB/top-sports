import { element } from './dom.js';

function modeButton(document, { mode, name, rule, pose, color, badge }, { pictureOf, onPick }) {
  const picture = element(document, 'span', { className: 'picture' }, [element(document, 'img', { src: pictureOf(pose), alt: '' })]);
  const words = element(document, 'span', { className: 'words' }, [element(document, 'b', {}, [name]), element(document, 'span', {}, [rule])]);
  const button = element(document, 'button', { type: 'button', className: 'mode' }, [picture, words, element(document, 'i', { 'aria-hidden': 'true' }, [badge])]);
  button.style.backgroundColor = color;
  button.addEventListener('click', () => onPick(mode));
  return button;
}

/** Draws the choice of how to play a sport in `box`. */
export function showModes(box, { modes, pictureOf, speaker, onBack, onPick }) {
  const document = box.ownerDocument;
  const back = element(document, 'button', { type: 'button', className: 'back' }, ['‹ Sport']);
  back.addEventListener('click', onBack);
  box.replaceChildren(
    element(document, 'div', { className: 'top' }, [back, speaker]),
    element(document, 'h1', { className: 'heading' }, ['Come vuoi giocare?']),
    element(document, 'nav', { className: 'modes', 'aria-label': 'Modi di giocare' }, modes.map((mode) => modeButton(document, mode, { pictureOf, onPick }))),
  );
  return {};
}
