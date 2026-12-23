import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { fetchMedia } from "@/lib/firestore";
import { defaultContent } from "./defaults";
import { loadContent } from "./load";
import { getPath } from "./tree";

// content – התוכן שמוצג.
// ui – רכיבי העריכה, רק בעמוד /edit. באתר הרגיל הוא null, וקוד העריכה בכלל לא נטען.
export const ContentContext = createContext({ content: defaultContent, ui: null, set: () => {} });

export const useContent = () => useContext(ContentContext);

// לגולשים: מחכה לתוכן מ-Firestore כדי שלא יהבהב טקסט ישן, אבל לא יותר משנייה וחצי
export function PublicContent({ children }) {
  const [content, setContent] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => setContent((current) => current ?? defaultContent), 1500);
    loadContent().then((loaded) => {
      if (!cancelled) setContent(loaded);
    });
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, []);

  if (!content) return null;
  return <ContentContext.Provider value={{ content, ui: null, set: () => {} }}>{children}</ContentContext.Provider>;
}

// טקסט לפי נתיב בתוכן. בעורך אפשר ללחוץ עליו ולהקליד.
export function Text({ path, as: Tag = "span", className = "", multiline = false }) {
  const { content, ui } = useContent();
  const value = getPath(content, path) ?? "";
  const classes = multiline ? `${className} whitespace-pre-line` : className;
  if (ui) return <ui.Text path={path} as={Tag} className={classes} multiline={multiline} value={value} />;
  return <Tag className={classes || undefined}>{value}</Tag>;
}

// תמונה שהועלתה בעורך שמורה כמסמך ב-Firestore, והמקור שלה הוא "media:<מזהה>".
// כל מקור אחר (נתיב באתר או data URL) מוחזר כמו שהוא.
export function useImageSource(source, enabled = true) {
  const isMedia = source?.startsWith("media:");
  const [loaded, setLoaded] = useState({});

  useEffect(() => {
    if (!isMedia || !enabled) return undefined;
    let cancelled = false;
    fetchMedia(source.slice("media:".length))
      .then((data) => !cancelled && setLoaded({ source, data }))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [source, isMedia, enabled]);

  if (!isMedia) return source;
  return loaded.source === source ? loaded.data : undefined;
}

// כמו <img>, כולל loading="lazy" גם לתמונות מ-Firestore
export function SiteImage({ src, alt, loading, ...props }) {
  const ref = useRef(null);
  const [near, setNear] = useState(loading !== "lazy");
  const resolved = useImageSource(src, near);

  useEffect(() => {
    if (near) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "400px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near]);

  return <img ref={ref} src={resolved} alt={resolved ? alt : ""} loading={loading} {...props} />;
}
