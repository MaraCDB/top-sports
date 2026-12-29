import { createMatch, toField } from './basket/match.js';
import { basketTexts } from './basket/rules.js';
import { drawScene, loadPictures } from './basket/scene.js';

/**
 * The parts of every sport that is ready to be played, by sport id:
 * `{ texts, createMatch, toField, loadPictures, drawScene }`. A missing sport shows as "Presto".
 */
export const SPORT_PARTS = {
  basket: { texts: basketTexts, createMatch, toField, loadPictures, drawScene },
};
