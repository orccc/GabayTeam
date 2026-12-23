import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore/lite";
import { defaultContent } from "@/content/defaults";
import { composeContent } from "@/content/load";
import { diffOverrides, isEqual, setPath } from "@/content/tree";
import { rememberMedia } from "@/lib/firestore";

// site/content   – מה ששונה לעומת src/content/defaults.js
// testimonials/* – ההמלצות, אוסף נפרד שגם בוט הטלגרם מעדכן
// media/*        – תמונות שהועלו. לא נמחקות, כדי שאפשר יהיה לחזור לגרסה קודמת
// history/*      – מה שהיה באתר לפני כל פרסום

export class ConflictError extends Error {}

// להמלצות שעוד מגיעות מהקוד אין מזהה. בפרסום כל מזהה שלא קיים ב-Firestore מקבל מסמך חדש.
const cleanTestimonial = ({ id, name, rating, testimonial, image, videoUrl }, index) => ({
  id: id ?? `default-${index}`,
  name,
  rating,
  testimonial,
  image: image || null,
  videoUrl: videoUrl || null,
});

async function readSite(db) {
  const [site, testimonials] = await Promise.all([
    getDoc(doc(db, "site", "content")),
    getDocs(collection(db, "testimonials")),
  ]);
  return {
    site: site.exists() ? site.data() : {},
    testimonials: testimonials.docs.map((item) => ({ ...item.data(), id: item.id })),
  };
}

const versionOf = ({ site }) => site.updatedAt?.toMillis() ?? 0;

// בשונה מהאתר עצמו, כאן שגיאת טעינה לא נבלעת: אסור לפרסם מעל תוכן שלא נטען
export async function loadSite(db) {
  const raw = await readSite(db);
  const content = composeContent(raw.site, raw.testimonials);
  return {
    content: setPath(content, "testimonials.items", content.testimonials.items.map(cleanTestimonial)),
    version: versionOf(raw),
  };
}

const uploaded = new Map(); // כדי שניסיון פרסום חוזר לא יעלה שוב את אותה תמונה
async function uploadImages(db, value) {
  if (typeof value === "string" && value.startsWith("data:image/")) {
    if (!uploaded.has(value)) {
      const ref = doc(collection(db, "media"));
      await setDoc(ref, { data: value, createdAt: serverTimestamp() });
      rememberMedia(ref.id, value);
      uploaded.set(value, `media:${ref.id}`);
    }
    return uploaded.get(value);
  }
  if (Array.isArray(value)) {
    const items = [];
    for (const item of value) items.push(await uploadImages(db, item));
    return items;
  }
  if (value && typeof value === "object") {
    const result = {};
    for (const [key, item] of Object.entries(value)) result[key] = await uploadImages(db, item);
    return result;
  }
  return value;
}

export async function publish(db, published, draft) {
  const current = await readSite(db);
  if (versionOf(current) !== published.version) throw new ConflictError();

  const { items: testimonials } = draft.testimonials;
  // ההמלצות נשמרות בנפרד, ותמונת הלקוח (כ-5KB) נשארת בתוך ההמלצה
  const content = await uploadImages(db, setPath(draft, "testimonials.items", defaultContent.testimonials.items));

  const batch = writeBatch(db);
  batch.set(doc(collection(db, "history")), { ...current, savedAt: serverTimestamp() });
  batch.set(doc(db, "site", "content"), { ...diffOverrides(defaultContent, content), updatedAt: serverTimestamp() });

  if (!isEqual(published.content.testimonials.items, testimonials)) {
    const kept = new Set(testimonials.map((item) => item.id));
    for (const item of current.testimonials) {
      if (!kept.has(item.id)) batch.delete(doc(db, "testimonials", item.id));
    }
    const existing = new Map(current.testimonials.map((item) => [item.id, item]));
    testimonials.forEach((item, order) => {
      const { id, ...fields } = item;
      const ref = existing.has(id) ? doc(db, "testimonials", id) : doc(collection(db, "testimonials"));
      batch.set(ref, {
        ...fields,
        order,
        createdAt: existing.get(id)?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  }

  await batch.commit();
  return loadSite(db);
}

export async function listHistory(db) {
  const snap = await getDocs(query(collection(db, "history"), orderBy("savedAt", "desc"), limit(15)));
  return snap.docs.map((item) => {
    const { savedAt, site, testimonials } = item.data();
    const content = composeContent(site, testimonials);
    return {
      id: item.id,
      savedAt: savedAt.toDate(),
      content: setPath(content, "testimonials.items", content.testimonials.items.map(cleanTestimonial)),
    };
  });
}
