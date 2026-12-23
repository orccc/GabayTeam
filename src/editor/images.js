// מקטין תמונה בדפדפן לפני השמירה. מסמך ב-Firestore מוגבל ל-1MB, אז יורדים באיכות ובגודל עד שנכנסים.
const MAX_LENGTH = 700_000;
const ATTEMPTS = [
  { scale: 1, quality: 0.8 },
  { scale: 1, quality: 0.65 },
  { scale: 0.75, quality: 0.65 },
  { scale: 0.5, quality: 0.6 },
];

const UNREADABLE = "הקובץ הזה לא נפתח כתמונה. נסו תמונה אחרת (JPG או PNG).";

function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      if (image.naturalWidth && image.naturalHeight) resolve(image);
      else reject(new Error(UNREADABLE));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(UNREADABLE));
    };
    image.src = url;
  });
}

export async function fileToDataUrl(file, { maxSize, square = false }) {
  const image = await readImage(file);
  // ריבוע נחתך מהחלק העליון, כמו שהאתר מציג תמונות של לקוחות
  const width = square ? Math.min(image.naturalWidth, image.naturalHeight) : image.naturalWidth;
  const height = square ? width : image.naturalHeight;
  const left = (image.naturalWidth - width) / 2;
  const fit = Math.min(1, maxSize / Math.max(width, height));

  for (const { scale, quality } of ATTEMPTS) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * fit * scale);
    canvas.height = Math.round(height * fit * scale);
    canvas.getContext("2d").drawImage(image, left, 0, width, height, 0, 0, canvas.width, canvas.height);
    let result = canvas.toDataURL("image/webp", quality);
    // ספארי לא תמיד יודע לייצר WebP ומחזיר PNG. תמונה קטנה (לוגו) נשארת PNG, כי JPEG הופך רקע שקוף לשחור;
    // צילום גדול עובר ל-JPEG, כי כ-PNG הוא כבד מדי.
    if (!result.startsWith("data:image/webp") && maxSize > 600) result = canvas.toDataURL("image/jpeg", quality);
    if (result.length < MAX_LENGTH) return result;
  }
  throw new Error("התמונה גדולה מדי. נסו תמונה אחרת.");
}
