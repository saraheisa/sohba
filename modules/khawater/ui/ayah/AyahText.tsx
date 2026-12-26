import type { CSSProperties } from "react";
import type { Verse } from "../../domain/verse";
import { toArabicNumber } from "../format";

/** Total characters of the ayat, which decides font size and the long-ayah treatment. */
export function ayatLength(verses: readonly Verse[]): number {
  return verses.reduce((sum, verse) => sum + verse.text.length, 0);
}

/**
 * The ayat exactly as the provider returned them, each followed by its number in an
 * ornate parenthesis. `translate="no"` keeps browser translation away from the Quran text.
 */
export function AyahText({ verses, className, style }: { verses: readonly Verse[]; className?: string; style?: CSSProperties }) {
  return (
    <p className={className} style={style} translate="no" lang="ar">
      {verses.map((verse, index) => (
        <span key={verse.key}>
          {index > 0 && " "}
          {verse.text} <span aria-label={`آية ${toArabicNumber(verse.ayah)}`}>﴿{toArabicNumber(verse.ayah)}﴾</span>
        </span>
      ))}
    </p>
  );
}
