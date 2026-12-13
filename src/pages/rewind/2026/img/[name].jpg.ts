import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";

// JPEG copies for the thank-you card: Chrome keeps JPEGs as they are in a PDF but
// stores WebP uncompressed, which would make the card several megabytes.
const publicDir = join(process.cwd(), "public");
const images: Record<string, string> = {
  "card-line": "/assets/rewind/2026/card-line-2600.webp",
  "coin-chattanooga-2027": "/assets/onepager/images/coin-chattanooga-2027-front.webp",
  "coin-kona-2027": "/assets/onepager/images/coin-kona-2027-front.webp",
};

export function getStaticPaths() {
  return Object.keys(images).map((name) => ({ params: { name } }));
}

export const GET: APIRoute = async ({ params }) => {
  const name = params.name!;
  const body = await sharp(await readFile(join(publicDir, images[name]!)))
    .flatten({ background: "#f7f7f2" })
    // The card front is printed 216 mm wide: 2600 px give 300 dpi.
    .resize(name.startsWith("coin") ? { height: 400 } : { width: 2600 })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/jpeg" } });
};
