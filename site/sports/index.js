import { createMatch as createBasketMatch, toField as toCourt } from './basket/match.js';
import { basketTexts } from './basket/rules.js';
import { drawScene as drawCourt, loadPictures as loadCourtPictures } from './basket/scene.js';
import { createMatch as createFootballMatch, toField as toPitch } from './football/match.js';
import { footballTexts } from './football/rules.js';
import { drawScene as drawPitch, loadPictures as loadPitchPictures } from './football/scene.js';
import { createMatch as createFrisbeeMatch, toField as toMeadow } from './frisbee/match.js';
import { frisbeeTexts } from './frisbee/rules.js';
import { drawScene as drawPark, loadPictures as loadParkPictures } from './frisbee/scene.js';
import { createMatch as createHurdlesMatch, toField as toTrack } from './hurdles/match.js';
import { hurdlesTexts } from './hurdles/rules.js';
import { drawScene as drawTrack, loadPictures as loadTrackPictures } from './hurdles/scene.js';

/**
 * The parts of every sport that is ready to be played, by sport id:
 * `{ texts, createMatch, toField, loadPictures, drawScene }`. A missing sport shows as "Presto".
 */
export const SPORT_PARTS = {
  basket: { texts: basketTexts, createMatch: createBasketMatch, toField: toCourt, loadPictures: loadCourtPictures, drawScene: drawCourt },
  football: { texts: footballTexts, createMatch: createFootballMatch, toField: toPitch, loadPictures: loadPitchPictures, drawScene: drawPitch },
  hurdles: { texts: hurdlesTexts, createMatch: createHurdlesMatch, toField: toTrack, loadPictures: loadTrackPictures, drawScene: drawTrack },
  frisbee: { texts: frisbeeTexts, createMatch: createFrisbeeMatch, toField: toMeadow, loadPictures: loadParkPictures, drawScene: drawPark },
};
