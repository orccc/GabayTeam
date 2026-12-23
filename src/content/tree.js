// פעולות על עץ התוכן. נתיב הוא מחרוזת כמו "services.items.2.title".
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export const getPath = (tree, path) => path.split(".").reduce((node, key) => node?.[key], tree);

export function setPath(tree, path, value) {
  const [key, ...rest] = path.split(".");
  const copy = Array.isArray(tree) ? [...tree] : { ...tree };
  copy[key] = rest.length ? setPath(tree[key], rest.join("."), value) : value;
  return copy;
}

// סדר המפתחות לא משנה: Firestore לא מחזיר אותם בסדר שבו נשמרו
export function isEqual(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => isEqual(item, b[i]));
  if (isObject(a) && isObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].every((key) => isEqual(a[key], b[key]));
  }
  return a === b;
}

// רשימות מוחלפות בשלמותן; באובייקטים מוחלפים רק השדות ששונו
export function applyOverrides(base, overrides) {
  if (!isObject(base) || !isObject(overrides)) return overrides ?? base;
  const result = { ...base };
  for (const key of Object.keys(base)) {
    if (key in overrides) result[key] = applyOverrides(base[key], overrides[key]);
  }
  return result;
}

// ההפך מ-applyOverrides: רק מה ששונה מהבסיס. undefined אם אין הבדל.
export function diffOverrides(base, value) {
  if (!isObject(base) || !isObject(value)) return isEqual(base, value) ? undefined : value;
  const result = {};
  for (const key of Object.keys(base)) {
    const diff = diffOverrides(base[key], value[key]);
    if (diff !== undefined) result[key] = diff;
  }
  return Object.keys(result).length ? result : undefined;
}

// כמה דברים שונו, בשביל המונה בסרגל העריכה. פריטים ברשימה מזוהים לפי id,
// כך שהזזה, הוספה או מחיקה של פריט נספרת כשינוי אחד ולא כשינוי של כל מה שאחריו.
export function countChanges(before, after) {
  if (isObject(before) && isObject(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...keys].reduce((sum, key) => sum + countChanges(before[key], after[key]), 0);
  }
  if (Array.isArray(before) && Array.isArray(after) && [...before, ...after].every((item) => item?.id)) {
    const old = new Map(before.map((item) => [item.id, item]));
    const ids = new Set(after.map((item) => item.id));
    const order = (list, other) => list.filter((item) => other.has(item.id)).map((item) => item.id);
    const removed = before.filter((item) => !ids.has(item.id)).length;
    const moved = isEqual(order(before, ids), order(after, old)) ? 0 : 1;
    return after.reduce((sum, item) => sum + (old.has(item.id) ? countChanges(old.get(item.id), item) : 1), removed + moved);
  }
  return isEqual(before, after) ? 0 : 1;
}
