// HDRI lighting (#44): reading a Radiance .hdr file for the engine's `hdri` command. The engine checks the picture itself
// (format, size, 4096 x 2048); the window only keeps a file from being read that it would refuse for its size.

/** Largest .hdr file taken: the engine's own limit (core `hdri::MAX_FILE_BYTES`). */
export const HDRI_MAX_BYTES = 16 << 20;
/** Where the free ones are. */
export const HDRI_SOURCE = "https://polyhaven.com/hdris";
/** The turn and strength ranges (core's `hdri::MAX_STRENGTH`). */
export const HDRI_STRENGTH_MAX = 20;

/** Bytes turned to text this many at a time (a spread of one big array overflows the call stack). */
const BASE64_CHUNK = 0x8000;

/** The file as a data: URL, or why it is not taken. */
export async function readHdriFile(file: File): Promise<string> {
  if (file.size > HDRI_MAX_BYTES) throw new Error(`That HDRI file is over ${HDRI_MAX_BYTES >> 20} MB`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK) text += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK));
  return `data:application/octet-stream;base64,${btoa(text)}`;
}
