import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ImagePlus, Link, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { SiteImage, useContent } from "@/content/ContentContext";
import { youTubeId, phoneDigits } from "@/content/format";
import { getPath } from "@/content/tree";
import { fileToDataUrl } from "./images";

const smallButton =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-white/95 text-black border border-[#D4AF37] shadow px-3 min-h-9 text-sm font-semibold not-italic cursor-pointer hover:bg-[#D4AF37] transition-colors";
const field =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-black focus:border-[#B8860B] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50";
export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 min-h-11 font-bold text-black hover:bg-[#c9a227] transition-colors";
export const plainButton =
  "inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-5 min-h-11 font-semibold text-black hover:bg-gray-100 transition-colors";

const newId = () => crypto.randomUUID().slice(0, 8);

// החלון נפתח מחוץ לעמוד עצמו, כי כרטיסים עם אנימציה "כולאים" אלמנטים צפים בתוכם
export function Dialog({ title, onClose, children }) {
  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/60 sm:p-4"
      dir="rtl"
      onClick={onClose}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#faf7f3] p-5 text-right text-black shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-2 hover:bg-black/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.getElementById("editor-layer")
  );
}

// טקסט שלוחצים עליו ומקלידים. כל הקשה נשמרת בטיוטה, ולא רק ביציאה מהשדה:
// באייפון לחיצה על "פרסום" לא תמיד מוציאה מהשדה, והשינוי האחרון היה הולך לאיבוד.
// React לא מצייר כאן את הטקסט בעצמו, כי אז הסמן היה קופץ להתחלה בכל אות.
function Text({ path, as: Tag, className, multiline, value }) {
  const { set } = useContent();
  const element = useRef(null);
  const known = useRef(null); // הערך האחרון שהשדה מכיר; אם value שונה ממנו, הוא השתנה מבחוץ
  const start = useRef(value); // לחזרה אחורה עם Escape, או כשמוחקים הכול

  useLayoutEffect(() => {
    if (known.current === value) return;
    element.current.textContent = value;
    known.current = value;
    start.current = value;
  }, [value]);

  const update = (next) => {
    if (next === known.current) return;
    known.current = next;
    set(path, next);
  };
  const read = () => element.current.innerText.replace(/\u00a0/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  const restore = () => {
    element.current.textContent = start.current;
    update(start.current);
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      restore();
      element.current.blur();
    }
    if (event.key === "Enter" && !multiline) {
      event.preventDefault();
      element.current.blur();
    }
  };

  return (
    <Tag
      ref={element}
      className={`${className} editor-text`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      onFocus={() => {
        start.current = known.current;
      }}
      // טקסט ריק לא נשמר: עד שמקלידים משהו נשאר הערך הקודם
      onInput={() => update(read() || start.current)}
      onBlur={() => !read() && restore()}
      onKeyDown={onKeyDown}
    />
  );
}

// הזזה ומחיקה של פריט ברשימה (שירות, המלצה, פרויקט...)
function ItemTools({ path, index, label }) {
  const { content, set } = useContent();
  const [confirming, setConfirming] = useState(false);
  const items = getPath(content, path);
  // אוסף המלצות ריק מחזיר את האתר להמלצות המקוריות מהקוד, אז אחת חייבת להישאר
  const canRemove = path !== "testimonials.items" || items.length > 1;

  const move = (to) => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(to, 0, item);
    set(path, next);
  };
  const remove = () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 4000);
      return;
    }
    set(path, items.filter((_, i) => i !== index));
  };

  const tool = "flex h-9 min-w-9 items-center justify-center rounded-full disabled:opacity-30";
  return (
    <div className="absolute -top-4 left-2 z-20 flex items-center rounded-full border border-[#D4AF37] bg-white text-black shadow">
      <button type="button" className={`${tool} hover:bg-[#D4AF37]/30`} disabled={index === 0} onClick={() => move(index - 1)} aria-label={`הזזה ימינה: ${label}`}>
        <ArrowRight className="h-4 w-4" />
      </button>
      <button type="button" className={`${tool} hover:bg-[#D4AF37]/30`} disabled={index === items.length - 1} onClick={() => move(index + 1)} aria-label={`הזזה שמאלה: ${label}`}>
        <ArrowLeft className="h-4 w-4" />
      </button>
      {canRemove && (
        <button
          type="button"
          className={`${tool} ${confirming ? "bg-red-600 px-3 text-sm font-semibold text-white" : "text-red-700 hover:bg-red-100"}`}
          onClick={remove}
          aria-label={confirming ? `כן, למחוק: ${label}` : `מחיקה: ${label}`}
        >
          {confirming ? "למחוק?" : <Trash2 className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

function AddTile({ path, label, item, first = false, compact = false }) {
  const { content, set } = useContent();
  const add = () => {
    const items = getPath(content, path);
    const created = { ...item, id: newId() };
    set(path, first ? [created, ...items] : [...items, created]);
  };
  return (
    <button
      type="button"
      onClick={add}
      className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#B8860B]/60 text-[#7a5a00] font-semibold hover:bg-[#D4AF37]/15 ${compact ? "min-h-12" : "min-h-40"}`}
    >
      <Plus className="h-5 w-5" />
      {label}
    </button>
  );
}

const VALIDATORS = {
  youtube: (value) => (youTubeId(value) ? value : null),
  phone: (value) => (/^\d{9,12}$/.test(phoneDigits(value)) ? value : null),
  url: (value) => (/^https?:\/\/[^\s.]+\.[^\s]+$/.test(value) ? value : null),
};
const VALIDATION_ERRORS = {
  youtube: "זה לא נראה כמו קישור ליוטיוב.",
  phone: "זה לא נראה כמו מספר טלפון.",
  url: "הקישור צריך להתחיל ב-https://",
};

// כפתור שפותח חלון קטן לערכים שלא רואים בעמוד: קישורים ומספר הטלפון
function EditButton({ label, fields, className = "" }) {
  const { content, set } = useContent();
  const [values, setValues] = useState(null);
  const [error, setError] = useState("");
  const id = useId();

  const open = () => {
    setError("");
    setValues(fields.map(({ path }) => getPath(content, path) ?? ""));
  };
  const save = (event) => {
    event.preventDefault();
    const checked = fields.map(({ type, optional }, i) => {
      const value = values[i].trim();
      if (!value && optional) return { value: null };
      const valid = VALIDATORS[type](value);
      return valid ? { value: valid } : { error: VALIDATION_ERRORS[type] };
    });
    const failed = checked.find((result) => result.error);
    if (failed) return setError(failed.error);
    fields.forEach(({ path }, i) => set(path, checked[i].value));
    return setValues(null);
  };

  return (
    <>
      <button type="button" className={`${smallButton} ${className}`} onClick={open}>
        <Link className="h-4 w-4" />
        {label}
      </button>
      {values && (
        <Dialog title={label} onClose={() => setValues(null)}>
          <form onSubmit={save} className="space-y-4">
            {fields.map(({ path, label: fieldLabel }, i) => (
              <div key={path}>
                <label htmlFor={`${id}-${i}`} className="mb-1 block font-semibold">{fieldLabel}</label>
                <input
                  id={`${id}-${i}`}
                  dir="ltr"
                  autoFocus={i === 0}
                  className={field}
                  value={values[i]}
                  onChange={(event) => setValues(values.map((value, j) => (j === i ? event.target.value : value)))}
                />
              </div>
            ))}
            {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
            <button type="submit" className={primaryButton}>אישור</button>
          </form>
        </Dialog>
      )}
    </>
  );
}

// בחירת קובץ, הקטנה בדפדפן, והעברה הלאה כ-data URL
function FileInput({ maxSize, square, multiple, onImages, onError, children, className, ariaLabel }) {
  const [busy, setBusy] = useState(false);
  const onChange = async (event) => {
    const files = [...event.target.files];
    event.target.value = "";
    if (!files.length) return;
    setBusy(true);
    try {
      const images = [];
      for (const file of files) images.push(await fileToDataUrl(file, { maxSize, square }));
      onImages(images);
    } catch (error) {
      onError(error.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <label className={`${className} focus-within:ring-2 focus-within:ring-[#D4AF37]`}>
      <input type="file" accept="image/*" aria-label={ariaLabel} multiple={multiple} className="sr-only" onChange={onChange} />
      {busy ? "רגע…" : children}
    </label>
  );
}

// cover: כל התמונה היא הכפתור (ללוגו, שאין לידו מקום לכפתור עם טקסט)
function ImageButton({ path, label, maxSize, square = false, removable = false, cover = false, className = "" }) {
  const { content, set } = useContent();
  const [error, setError] = useState("");
  const hasImage = Boolean(getPath(content, path));

  if (cover) {
    return (
      <>
        <FileInput
          className="absolute -inset-1 flex cursor-pointer items-end justify-center rounded-md border border-dashed border-[#D4AF37] hover:bg-[#D4AF37]/20"
          ariaLabel={label}
          maxSize={maxSize}
          onError={setError}
          onImages={([image]) => {
            setError("");
            set(path, image);
          }}
        >
          <span className="-mb-2.5 flex items-center gap-1 rounded-full border border-[#D4AF37] bg-white px-2 text-xs font-semibold leading-5 text-black shadow">
            <Pencil className="h-3 w-3" />
            החלפה
          </span>
        </FileInput>
        {error && <span role="alert" className="absolute right-0 top-full mt-4 w-56 rounded bg-red-700 px-2 py-1 text-sm text-white">{error}</span>}
      </>
    );
  }

  return (
    <div className={`${className} flex flex-wrap items-center gap-2`}>
      <FileInput
        className={smallButton}
        maxSize={maxSize}
        square={square}
        onError={setError}
        onImages={([image]) => {
          setError("");
          set(path, image);
        }}
      >
        <ImagePlus className="h-4 w-4" />
        {label}
      </FileInput>
      {removable && hasImage && (
        <button type="button" className={`${smallButton} px-2.5`} onClick={() => set(path, null)} aria-label="הסרת התמונה">
          <Trash2 className="h-4 w-4 text-red-700" />
        </button>
      )}
      {error && <span role="alert" className="rounded bg-red-700 px-2 py-1 text-sm text-white">{error}</span>}
    </div>
  );
}

function IconPicker({ path, icons }) {
  const { content, set } = useContent();
  const [open, setOpen] = useState(false);
  const current = getPath(content, path);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="החלפת אייקון"
        className="absolute inset-0 rounded-full ring-1 ring-dashed ring-[#B8860B] hover:bg-white/30"
      >
        <span className="absolute -bottom-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#D4AF37] bg-white">
          <Pencil className="h-3 w-3" />
        </span>
      </button>
      {open && (
        <Dialog title="בחירת אייקון" onClose={() => setOpen(false)}>
          <div className="grid grid-cols-4 gap-3">
            {Object.entries(icons).map(([name, Icon]) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={name === current}
                onClick={() => {
                  set(path, name);
                  setOpen(false);
                }}
                className={`flex aspect-square items-center justify-center rounded-xl border-2 ${name === current ? "border-[#B8860B] bg-[#D4AF37]" : "border-gray-300 bg-white hover:bg-[#D4AF37]/20"}`}
              >
                <Icon className="h-7 w-7" />
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}

function Stars({ path }) {
  const { content, set } = useContent();
  const rating = getPath(content, path);
  return (
    <div className="mb-4 flex justify-center">
      {[1, 2, 3, 4, 5].map((value) => (
        <button key={value} type="button" onClick={() => set(path, value)} aria-label={`${value} כוכבים`} aria-pressed={value === rating} className="p-1.5">
          <Star className="h-5 w-5" style={{ fill: value <= rating ? "#D4AF37" : "transparent", stroke: value <= rating ? "#D4AF37" : "#9CA3AF" }} />
        </button>
      ))}
    </div>
  );
}

const EMPTY_PROJECT = { title: "", category: "", description: "", images: [] };

// בלי index: כרטיס "הוספת פרויקט". עם index: כפתור עריכה על פרויקט קיים.
function ProjectButton({ index }) {
  const { content, set } = useContent();
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const id = useId();
  const projects = content.gallery.items;
  const isNew = index === undefined;
  const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))];

  const open = () => {
    setError("");
    setDraft({ ...EMPTY_PROJECT, ...(isNew ? { id: newId() } : projects[index]) });
  };
  const change = (key) => (event) => setDraft({ ...draft, [key]: event.target.value });
  const save = (event) => {
    event.preventDefault();
    if (!draft.title.trim()) return setError("צריך שם לפרויקט.");
    if (!draft.images.length) return setError("צריך לפחות תמונה אחת.");
    const project = { ...draft, title: draft.title.trim(), category: draft.category.trim(), description: draft.description.trim() };
    set("gallery.items", isNew ? [project, ...projects] : projects.map((item, i) => (i === index ? project : item)));
    return setDraft(null);
  };

  return (
    <>
      {isNew ? (
        <button
          type="button"
          onClick={open}
          className="flex min-h-40 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#B8860B]/60 font-semibold text-[#7a5a00] hover:bg-[#D4AF37]/15"
        >
          <Plus className="h-5 w-5" />
          הוספת פרויקט עם תמונות
        </button>
      ) : (
        <button type="button" onClick={open} className={`${smallButton} absolute top-3 right-3`}>
          <Pencil className="h-4 w-4" />
          עריכה
        </button>
      )}
      {draft && (
        <Dialog title={isNew ? "פרויקט חדש" : "עריכת פרויקט"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <div>
              <label htmlFor={`${id}-title`} className="mb-1 block font-semibold">שם הפרויקט</label>
              <input id={`${id}-title`} autoFocus className={field} value={draft.title} onChange={change("title")} placeholder="שיפוץ מטבח במודיעין" />
            </div>
            <div>
              <label htmlFor={`${id}-category`} className="mb-1 block font-semibold">סוג העבודה</label>
              <input id={`${id}-category`} list={`${id}-categories`} className={field} value={draft.category} onChange={change("category")} placeholder="מטבחים, אמבטיות, שיפוצים…" />
              <datalist id={`${id}-categories`}>
                {categories.map((category) => <option key={category} value={category} />)}
              </datalist>
            </div>
            <div>
              <label htmlFor={`${id}-description`} className="mb-1 block font-semibold">תיאור קצר</label>
              <textarea id={`${id}-description`} rows={3} className={field} value={draft.description} onChange={change("description")} />
            </div>
            <div>
              <p className="mb-1 font-semibold">תמונות <span className="font-normal text-gray-600">(הראשונה מוצגת על הכרטיס)</span></p>
              <div className="grid grid-cols-3 gap-2">
                {draft.images.map((image, i) => (
                  <div key={image.slice(-60)} className="relative aspect-square overflow-hidden rounded-lg bg-gray-200">
                    <SiteImage src={image} alt={`תמונה ${i + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label={`הסרת תמונה ${i + 1}`}
                      onClick={() => setDraft({ ...draft, images: draft.images.filter((_, j) => j !== i) })}
                      className="absolute left-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <FileInput
                  multiple
                  maxSize={1600}
                  onError={setError}
                  onImages={(images) => {
                    setError("");
                    setDraft((current) => ({ ...current, images: [...current.images, ...images] }));
                  }}
                  className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[#B8860B]/60 text-sm font-semibold text-[#7a5a00] hover:bg-[#D4AF37]/15"
                >
                  <ImagePlus className="h-6 w-6" />
                  הוספה
                </FileInput>
              </div>
            </div>
            {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
            <button type="submit" className={primaryButton}>{isNew ? "הוספה לגלריה" : "אישור"}</button>
          </form>
        </Dialog>
      )}
    </>
  );
}

// מה שרכיבי האתר מקבלים מ-useContent() כשהם מוצגים בעורך
export const editorUi = { Text, ItemTools, AddTile, EditButton, ImageButton, IconPicker, Stars, ProjectButton };
