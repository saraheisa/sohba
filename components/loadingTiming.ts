import { phraseDuration } from "./HandwrittenPhrase";
import { handwritingPhrases } from "./handwritingPhrases";

export const TITLE_STROKE = 0.1;
export const SUBTITLE_STROKE = 0.09;
export const SUBTITLE_GAP = 0.06;
export const GLOW_DURATION = 1.3;

export const titleWriteDuration = phraseDuration(
  handwritingPhrases.title.paths.length,
  TITLE_STROKE,
);

export const subtitleStart = titleWriteDuration + SUBTITLE_GAP;

export const writingDuration =
  subtitleStart +
  phraseDuration(handwritingPhrases.subtitle.paths.length, SUBTITLE_STROKE);

export const loadingSequenceDuration = writingDuration + GLOW_DURATION;
