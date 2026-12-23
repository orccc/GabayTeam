import { fetchCollection } from "@/lib/firestore";
import { defaultContent } from "./defaults";
import { applyOverrides, setPath } from "./tree";

// מרכיב את התוכן של האתר: ברירת המחדל מהקוד, ומעליה מה שפורסם מהעורך וההמלצות מ-Firestore
export function composeContent(overrides, testimonials) {
  const content = applyOverrides(defaultContent, overrides ?? {});
  if (!testimonials?.length) return content;
  const sorted = [...testimonials].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return setPath(content, "testimonials.items", sorted);
}

// לגולשים. אם Firestore לא זמין, האתר מוצג עם התוכן מהקוד.
export async function loadContent() {
  const [site, testimonials] = await Promise.all([
    fetchCollection("site").catch(() => []),
    fetchCollection("testimonials").catch(() => []),
  ]);
  return composeContent(site.find((doc) => doc.id === "content"), testimonials);
}
