/** The longer side of a picture that a story keeps, so that its file stays small. */
const LONGEST = 1024;

/**
 * An image as a story keeps it: at most 1024 pixels on the longer side, and without what a file can
 * say besides, such as where it was made. Fails for what this browser can't read as an image.
 */
export async function fitImage(blob: Blob): Promise<string> {
  const whole = await createImageBitmap(blob);
  try {
    const share = Math.min(1, LONGEST / Math.max(whole.width, whole.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(whole.width * share));
    canvas.height = Math.max(1, Math.round(whole.height * share));
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("Nothing can be drawn here.");
    pen.drawImage(whole, 0, 0, canvas.width, canvas.height);
    // A browser that can't make this kind makes a PNG, which a story can keep as well.
    return canvas.toDataURL("image/webp", 0.85);
  } finally {
    whole.close();
  }
}
