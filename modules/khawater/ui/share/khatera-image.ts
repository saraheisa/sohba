/**
 * Draws a khatera as a picture in the browser, for an Instagram/WhatsApp story
 * (1080×1920) or a photo to save (1080×1350). Pure canvas: no server, no upload.
 * The browser shapes the Arabic; this file only lays out lines right to left.
 */
export type ImageShape = "story" | "photo";

export interface KhateraImageInput {
  label: string;
  ayah: string;
  body: string;
  name: string;
  /** Shown small at the bottom, such as sohba.onrender.com/k/abc. */
  link: string;
}

const SIZE: Record<ImageShape, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  photo: { width: 1080, height: 1350 },
};

const OLIVE = "#3f5424";
const OLIVE_DARK = "#2c3b19";
const GOLD = "#d9a14e";
const PAPER = "#fbf7ee";
const INK = "#1f160c";
const MUTED = "#6b5a3e";

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Shrinks the font until the text fits the box, then cuts it with «…» if it still can't. */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  box: { width: number; height: number },
  sizes: { max: number; min: number; leading: number },
): { lines: string[]; size: number; lineHeight: number } {
  for (let size = sizes.max; size >= sizes.min; size -= 2) {
    ctx.font = `${size}px ${family}`;
    const lines = wrap(ctx, text, box.width);
    const lineHeight = size * sizes.leading;
    if (lines.length * lineHeight <= box.height) return { lines, size, lineHeight };
  }
  ctx.font = `${sizes.min}px ${family}`;
  const lineHeight = sizes.min * sizes.leading;
  const room = Math.max(1, Math.floor(box.height / lineHeight));
  const lines = wrap(ctx, text, box.width);
  if (lines.length > room) {
    lines.length = room;
    lines[room - 1] = `${lines[room - 1]} …`;
  }
  return { lines, size: sizes.min, lineHeight };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The eight-point rosette from the cards, faint behind the ayah. */
function rosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.strokeStyle = "rgba(217, 161, 78, 0.22)";
  ctx.lineWidth = 3;
  ctx.translate(cx, cy);
  for (const angle of [0, Math.PI / 4]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

async function fontsReady(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('48px "Amiri Quran"', "بِسْمِ"),
      document.fonts.load('48px "Zain"', "خاطرة"),
      document.fonts.load('48px "Arabic Digits"', "١"),
      document.fonts.load('48px "Aref Ruqaa"', "خواطر"),
    ]);
  } catch {
    // Falls back to the system's Arabic fonts; the picture still reads.
  }
}

export async function drawKhateraImage(input: KhateraImageInput, shape: ImageShape): Promise<Blob> {
  await fontsReady();
  const { width, height } = SIZE[shape];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Background
  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, OLIVE);
  background.addColorStop(1, OLIVE_DARK);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const margin = 64;
  ctx.strokeStyle = "rgba(217, 161, 78, 0.55)";
  ctx.lineWidth = 3;
  roundRect(ctx, margin / 2, margin / 2, width - margin, height - margin, 44);
  ctx.stroke();

  const story = shape === "story";
  const footer = story ? 170 : 120;
  const cardX = margin + 10;
  const cardW = width - (margin + 10) * 2;
  const pad = 48;
  const nameSize = story ? 38 : 34;
  const brandSize = story ? 64 : 54;
  const labelSize = story ? 38 : 34;
  const headerH = brandSize + (story ? 70 : 58) + (story ? 60 : 44);
  const gap = story ? 56 : 36;

  // Measure first, then center the whole composition between the top and the footer.
  const ayahBox = { width: width - margin * 2 - 60, height: story ? 700 : 420 };
  const ayah = fitText(ctx, input.ayah, '"Amiri Quran", "Amiri", serif', ayahBox, { max: story ? 64 : 56, min: 34, leading: 1.85 });
  const ayahH = Math.max(ayah.lines.length * ayah.lineHeight, story ? 260 : 180);
  const bodyMax = { width: cardW - pad * 2, height: height - footer - 120 - headerH - ayahH - gap - pad * 2 - nameSize * 1.8 };
  const body = fitText(ctx, input.body, '"Arabic Digits", "Zain", sans-serif', bodyMax, { max: story ? 46 : 40, min: 26, leading: 1.7 });
  const cardH = pad * 2 + body.lines.length * body.lineHeight + nameSize * 1.8;
  const total = headerH + ayahH + gap + cardH;
  let y = Math.max(story ? 130 : 100, (height - footer - total) / 2) + brandSize;

  // Brand and ayah label
  ctx.fillStyle = GOLD;
  ctx.font = `${brandSize}px "Aref Ruqaa", serif`;
  ctx.fillText("خواطر صُحبة", width / 2, y);
  y += story ? 70 : 58;
  ctx.font = `600 ${labelSize}px "Arabic Digits", "Zain", sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(`✦ ${input.label} ✦`, width / 2, y);
  y += story ? 60 : 44;

  // Ayah
  rosette(ctx, width / 2, y + ayahH / 2, Math.min(story ? 520 : 380, ayahH + 160));
  ctx.fillStyle = "#ffffff";
  ctx.font = `${ayah.size}px "Amiri Quran", "Amiri", serif`;
  const ayahTop = y + (ayahH - ayah.lines.length * ayah.lineHeight) / 2 + ayah.lineHeight * 0.75;
  ayah.lines.forEach((line, index) => ctx.fillText(line, width / 2, ayahTop + index * ayah.lineHeight));
  y += ayahH + gap;

  // Khatera card, as tall as its words
  ctx.fillStyle = PAPER;
  roundRect(ctx, cardX, y, cardW, cardH, 36);
  ctx.fill();
  ctx.textAlign = "right";
  ctx.fillStyle = INK;
  ctx.font = `${body.size}px "Arabic Digits", "Zain", sans-serif`;
  body.lines.forEach((line, index) => ctx.fillText(line, cardX + cardW - pad, y + pad + body.lineHeight * 0.8 + index * body.lineHeight));
  ctx.fillStyle = MUTED;
  ctx.font = `700 ${nameSize}px "Arabic Digits", "Zain", sans-serif`;
  ctx.fillText(`— ${input.name}`, cardX + cardW - pad, y + cardH - pad);

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `${story ? 30 : 26}px "Arabic Digits", "Zain", sans-serif`;
  ctx.direction = "ltr";
  ctx.fillText(input.link, width / 2, height - footer / 2 + 10);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no-blob"))), "image/png"),
  );
}

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
