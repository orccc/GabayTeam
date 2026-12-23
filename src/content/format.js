// טלפון נשמר פעם אחת, כמו שהוא מוצג (052-554-9546), וכל הקישורים נגזרים ממנו
export const phoneDigits = (phone) => phone.replace(/\D/g, "");

export function phoneInternational(phone) {
  const digits = phoneDigits(phone);
  return digits.startsWith("972") ? digits : `972${digits.replace(/^0/, "")}`;
}

// מזהה הסרטון מכל סוג של קישור יוטיוב: watch, youtu.be, shorts או embed
export function youTubeId(link) {
  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^(www|m)\./, "");
    if (host === "youtu.be") return url.pathname.split("/")[1] || null;
    if (host !== "youtube.com") return null;
    const [, kind, id] = url.pathname.split("/");
    if (kind === "shorts" || kind === "embed") return id || null;
    return url.searchParams.get("v");
  } catch {
    return null;
  }
}
