/** Keep custom covers comfortably below the 750k-character Firestore rule cap. */
export const MAX_COVER_DATA_CHARS = 700_000;

const COVER_WIDTH = 640;
const COVER_HEIGHT = 360;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

/**
 * Crops an uploaded image to a 16:9 rectangle, scales it to 640×360 and
 * compresses it to JPEG so it can live inside the Firestore document (no
 * Firebase Storage needed).
 */
export async function fileToCoverDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file (JPG, PNG or WebP).');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('That image is over 10 MB. Pick a smaller one.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const canvas = document.createElement('canvas');
    canvas.width = COVER_WIDTH;
    canvas.height = COVER_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) throw new Error("Your browser couldn't prepare that image.");

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.fillStyle = '#151517';
    context.fillRect(0, 0, COVER_WIDTH, COVER_HEIGHT);

    // Center-crop to 16:9, then scale down.
    const sourceRatio = image.naturalWidth / image.naturalHeight;
    const targetRatio = COVER_WIDTH / COVER_HEIGHT;
    let sourceWidth = image.naturalWidth;
    let sourceHeight = image.naturalHeight;
    if (sourceRatio > targetRatio) {
      sourceWidth = image.naturalHeight * targetRatio;
    } else {
      sourceHeight = image.naturalWidth / targetRatio;
    }
    const sourceX = (image.naturalWidth - sourceWidth) / 2;
    const sourceY = (image.naturalHeight - sourceHeight) / 2;
    context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      COVER_WIDTH,
      COVER_HEIGHT,
    );

    for (const quality of [0.84, 0.74, 0.64, 0.54, 0.44, 0.36, 0.28]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_COVER_DATA_CHARS) return dataUrl;
    }
    throw new Error('That image is too detailed to store. Try a simpler or smaller picture.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error("That image couldn't be read. Try another file."));
        return;
      }
      resolve(image);
    };
    image.onerror = () => reject(new Error("That image couldn't be read. Try another file."));
    image.src = src;
  });
}
