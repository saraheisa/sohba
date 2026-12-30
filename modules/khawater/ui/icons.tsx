import type { CSSProperties, ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Stroke({ size = 22, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Points right: "back" in a right-to-left page. */
export const BackIcon = (props: IconProps) => (
  <Stroke {...props}>
    <path d="M9 6l6 6-6 6" />
  </Stroke>
);

/** Points left: «التالية» in a right-to-left page. BackIcon is its mirror. */
export const NextIcon = (props: IconProps) => (
  <Stroke {...props}>
    <path d="M15 6l-6 6 6 6" />
  </Stroke>
);

export const PlusIcon = (props: IconProps) => (
  <Stroke strokeWidth={2.2} {...props}>
    <path d="M12 5v14M5 12h14" />
  </Stroke>
);

export const ShareIcon = (props: IconProps) => (
  <Stroke strokeWidth={1.8} {...props}>
    <path d="M12 3v12M7 8l5-5 5 5M5 13v6h14v-6" />
  </Stroke>
);

export const BellIcon = (props: IconProps) => (
  <Stroke {...props}>
    <path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4l2-2z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </Stroke>
);

export const FlagIcon = (props: IconProps) => (
  <Stroke strokeWidth={1.8} {...props}>
    <path d="M5 21V4h11l-1.5 4L16 12H5" />
  </Stroke>
);

export const MoreIcon = (props: IconProps) => (
  <svg width={props.size ?? 22} height={props.size ?? 22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
);

export const SearchIcon = (props: IconProps) => (
  <Stroke strokeWidth={1.8} {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </Stroke>
);

export const CloseIcon = (props: IconProps) => (
  <Stroke {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Stroke>
);

export const CheckIcon = (props: IconProps) => (
  <Stroke strokeWidth={2.4} {...props}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Stroke>
);

export const EditIcon = (props: IconProps) => (
  <Stroke strokeWidth={1.8} {...props}>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
  </Stroke>
);

export const TrashIcon = (props: IconProps) => (
  <Stroke strokeWidth={1.8} {...props}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </Stroke>
);

export const PlayIcon = ({ size = 22 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5l11 7-11 7z" />
  </svg>
);

export const PauseIcon = ({ size = 22 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

const heartPath =
  "M12 20s-7-4.4-9.3-8.6C1 8.3 2.8 4.5 6.4 4.5c2.1 0 3.6 1.2 4.6 2.7 1-1.5 2.5-2.7 4.6-2.7 3.6 0 5.4 3.8 3.7 6.9C19 15.6 12 20 12 20z";

export const HeartIcon = ({ size = 20, filled = false }: { size?: number; filled?: boolean }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={filled ? "#b4234a" : "none"}
    stroke="#b4234a"
    strokeWidth={1.8}
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={heartPath} />
  </svg>
);

export const SolidHeart = ({ size = 22, className, style }: { size?: number; className?: string; style?: CSSProperties }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#b4234a" aria-hidden="true" className={className} style={style}>
    <path d={heartPath} />
  </svg>
);

/** Four-point star beside the surah label on cards. */
export const StarMark = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#d9a14e" aria-hidden="true">
    <path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
  </svg>
);

/** The gold geometric rosette in the corner of dark panels. */
export const Rosette = ({ size = 260, className }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className={className}>
    <g fill="none" stroke="#d9a14e" strokeWidth="0.7">
      <rect x="22" y="22" width="56" height="56" />
      <rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" />
      <circle cx="50" cy="50" r="16" />
      <circle cx="50" cy="50" r="40" />
    </g>
  </svg>
);
