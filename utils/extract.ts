import sharp from "sharp";
import Tesseract from "tesseract.js";
/**
 * img2number.ts
 * Bun + TypeScript
 *
 * OCR an image → extract digit sequences → find:
 * - TIN: first 3×3-digit token sequence
 * - Application Number: last number with ≥3 digits
 *
 * returns:
 *   { tin?: string, appNumber?: string, error?: string }
 *
 * works purely in memory (no files written)
 */

/** OCR helper: extract text from image buffer */
async function ocrBuffer(buf: Buffer, lang = "eng"): Promise<string> {
  try {
    const { data } = await Tesseract.recognize(buf, lang, { logger: () => {} });
    return data.text || "";
  } catch (err) {
    console.error("❌ OCR failed:", err);
    return "";
  }
}

/** Extract all numeric sequences */
function extractAllNumbers(text: string): string[] {
  const matches = text.match(/\d+/g);
  return matches ? matches : [];
}

/** Split numeric string into 3-digit chunks (drop leftovers <3) */
function splitInto3DigitChunks(num: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i + 3 <= num.length; i += 3) chunks.push(num.slice(i, i + 3));
  return chunks;
}

/** Build 3-digit token stream */
function build3DigitTokenStream(numbers: string[]): string[] {
  const filtered = numbers.filter((n) => n.length >= 3);
  const tokens: string[] = [];
  for (const n of filtered) {
    const c = splitInto3DigitChunks(n);
    for (const t of c) tokens.push(t);
  }
  return tokens;
}

/** Find first 3 consecutive 3-digit tokens → TIN */
function findTinFromTokens(tokens: string[]): string | null {
  for (let i = 0; i < tokens.length - 2; i++) {
    const a = tokens[i],
      b = tokens[i + 1],
      c = tokens[i + 2];
    if (a?.length === 3 && b?.length === 3 && c?.length === 3) {
      return `${a}${b}${c}`;
    }
  }
  return null;
}

/** Last number (≥3 digits) → Application number */
function findLastOriginalNumber(numbers: string[]): string | null {
  const filtered = numbers.filter((n) => n.length >= 3);
  return filtered.length ? filtered[filtered.length - 1] ?? null : null;
}

/** Main function: from image path → numbers */
export async function img2number(
  imagePath: string
): Promise<{ tin?: string; appNumber?: string; error?: string }> {
  try {
    // Preprocess image for better OCR
    const processed = await sharp(imagePath)
      .rotate()
      .grayscale()
      .normalise()
      .toBuffer();

    // OCR to get text
    const text = await ocrBuffer(processed);
    if (!text.trim()) return { error: "unreadable" };

    // Extract all numbers
    const numbers = extractAllNumbers(text);
    if (!numbers.length) return { error: "unreadable" };

    // Process numbers
    const tokens = build3DigitTokenStream(numbers);
    const tinRaw = findTinFromTokens(tokens);
    const appNum = findLastOriginalNumber(numbers);

    if (!tinRaw && !appNum) return { error: "unreadable" };

    return {
      tin: tinRaw || undefined,
      appNumber: appNum || undefined,
    };
  } catch (err) {
    console.error("❌ Error:", err);
    return { error: "unreadable" };
  }
}

export function parseUserAgent(ua: string) {
  if (!ua) return { type: "Unknown", os: "Unknown" };

  const osMatch =
    ua.match(/Windows|Mac OS|Linux|Android|iOS|iPhone|iPad/i)?.[0] || "Unknown";
  const browserMatch =
    ua.match(/Chrome|Safari|Firefox|Edge|Opera|Bun/i)?.[0] || "Unknown";

  return { os: osMatch, type: browserMatch };
}
