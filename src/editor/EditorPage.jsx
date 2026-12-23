import React, { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { Eye, History, LogOut, Pencil, Undo2, Upload } from "lucide-react";
import { ContentContext } from "@/content/ContentContext";
import { countChanges, setPath } from "@/content/tree";
import Layout from "@/Layout";
import Home from "@/pages/Home";
import { connect, isEditor, signIn, usesEmulator } from "./firebase";
import { ConflictError, listHistory, loadSite, publish } from "./store";
import { Dialog, editorUi, plainButton, primaryButton } from "./ui";
import "./editor.css";

const SIGN_IN_ERRORS = {
  "auth/popup-blocked": "הדפדפן חסם את חלון הכניסה. אפשרו חלונות קופצים לאתר ונסו שוב.",
  "auth/network-request-failed": "אין חיבור לאינטרנט. נסו שוב.",
  "auth/operation-not-allowed": "הכניסה עם Google עוד לא הופעלה. צריך לפנות למפתח.",
  "auth/configuration-not-found": "הכניסה עם Google עוד לא הופעלה. צריך לפנות למפתח.",
  "auth/unauthorized-domain": "הכתובת הזו עוד לא אושרה לכניסה. צריך לפנות למפתח.",
};
const IGNORED_ERRORS = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];

function Screen({ title, children }) {
  return (
    <main dir="rtl" className="flex min-h-dvh items-center justify-center bg-[#1d1b18] p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#faf7f3] p-8 text-center text-black shadow-2xl">
        <img src="/images/logo.webp" alt="גבאי" className="mx-auto mb-6 h-16" />
        <h1 className="mb-3 text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

function SignInScreen() {
  const [error, setError] = useState("");
  const [testEmail, setTestEmail] = useState("editor@example.com");
  const enter = async () => {
    setError("");
    try {
      await signIn(usesEmulator ? testEmail : undefined);
    } catch (err) {
      if (!IGNORED_ERRORS.includes(err.code)) setError(SIGN_IN_ERRORS[err.code] ?? "הכניסה לא הצליחה. נסו שוב.");
    }
  };
  return (
    <Screen title="עריכת האתר">
      <p className="mb-6 text-gray-700">נכנסים עם חשבון Google, ואז לוחצים על כל טקסט או תמונה באתר כדי לשנות.</p>
      {usesEmulator && (
        <input aria-label="מייל לבדיקה" dir="ltr" value={testEmail} onChange={(event) => setTestEmail(event.target.value)} className="mb-4 w-full rounded-lg border p-2" />
      )}
      <button type="button" onClick={enter} className={`${primaryButton} w-full`}>כניסה עם Google</button>
      {error && <p role="alert" className="mt-4 font-semibold text-red-700">{error}</p>}
    </Screen>
  );
}

function HistoryDialog({ db, onRestore, onClose }) {
  const [versions, setVersions] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    listHistory(db).then(setVersions, () => setError(true));
  }, [db]);
  return (
    <Dialog title="גרסאות קודמות" onClose={onClose}>
      <p className="mb-4 text-gray-700">בחירת גרסה מציגה אותה כאן. היא תעלה לאתר רק אחרי לחיצה על "פרסום".</p>
      {error && <p role="alert" className="text-red-700">הגרסאות לא נטענו. נסו שוב.</p>}
      {!versions && !error && <p>טוען…</p>}
      {versions?.length === 0 && <p>עוד לא פורסמו שינויים, אז אין גרסה קודמת.</p>}
      <ul className="space-y-2">
        {versions?.map((version) => (
          <li key={version.id}>
            <button type="button" className={`${plainButton} w-full justify-between`} onClick={() => onRestore(version.content)}>
              <span>האתר עד {version.savedAt.toLocaleString("he-IL", { dateStyle: "medium", timeStyle: "short" })}</span>
              <Undo2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function Workspace({ db, auth, initial }) {
  const [published, setPublished] = useState(initial); // { content, version } – מה שבאתר עכשיו
  const [draft, setDraft] = useState(initial.content);
  const [viewing, setViewing] = useState(false);
  const [dialog, setDialog] = useState(null); // "publish" | "discard" | "history"
  const [status, setStatus] = useState({ kind: "idle" });

  const changes = useMemo(() => countChanges(published.content, draft), [published, draft]);
  const busy = status.kind === "saving";

  const set = useCallback((path, value) => {
    setStatus({ kind: "idle" });
    setDraft((current) => setPath(current, path, value));
  }, []);

  useEffect(() => {
    if (!changes) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changes]);

  const save = async () => {
    setDialog(null);
    setStatus({ kind: "saving" });
    try {
      const next = await publish(db, published, draft);
      setPublished(next);
      setDraft(next.content);
      setStatus({ kind: "done" });
    } catch (error) {
      console.error(error);
      setStatus({
        kind: "error",
        text:
          error instanceof ConflictError
            ? "מישהו אחר פרסם שינויים בינתיים. רעננו את העמוד ונסו שוב."
            : "הפרסום לא הצליח, והאתר לא השתנה. בדקו את החיבור ונסו שוב.",
      });
    }
  };

  const message = {
    saving: "מפרסם…",
    done: "פורסם. השינויים כבר באתר.",
    error: status.text,
    idle: changes
      ? `${changes === 1 ? "שינוי אחד" : `${changes} שינויים`} עוד לא באתר`
      : "לוחצים על טקסט ומקלידים. כלום לא עולה לאתר עד שמפרסמים.",
  }[status.kind];

  // קישורים של האתר לא מוציאים מהעורך בטעות
  const stopLinks = (event) => {
    if (event.target.closest("a")) event.preventDefault();
  };

  const toolButton = "flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-white/15";

  return (
    <div className="pb-32">
      <ContentContext.Provider value={{ content: draft, ui: viewing ? null : editorUi, set }}>
        <div className={viewing ? "" : "site-editor"} onClickCapture={stopLinks} inert={busy ? "" : undefined}>
          <Layout currentPageName="Home">
            <Home />
          </Layout>
        </div>
      </ContentContext.Provider>

      <div dir="rtl" className="fixed inset-x-0 bottom-0 z-[90] border-t border-[#D4AF37]/50 bg-[#1d1b18] text-white shadow-[0_-8px_30px_rgba(0,0,0,0.35)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2">
          <p role="status" className={`w-full text-sm sm:w-auto sm:flex-1 ${status.kind === "error" ? "font-semibold text-red-300" : "text-gray-200"}`}>
            {message}
          </p>
          <button type="button" className={toolButton} onClick={() => setViewing(!viewing)} aria-pressed={viewing}>
            {viewing ? <Pencil className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {viewing ? "חזרה לעריכה" : "תצוגה"}
          </button>
          <button type="button" className={toolButton} onClick={() => setDialog("history")}>
            <History className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">גרסאות קודמות</span>
          </button>
          {changes > 0 && (
            <button type="button" className={toolButton} onClick={() => setDialog("discard")}>
              <Undo2 className="h-4 w-4" />
              ביטול
            </button>
          )}
          <button type="button" className={toolButton} onClick={() => (changes ? setDialog("leave") : signOut(auth))}>
            <LogOut className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">יציאה</span>
          </button>
          <button
            type="button"
            className={`${primaryButton} ms-auto ${changes && !busy ? "" : "opacity-50"}`}
            aria-disabled={!changes || busy}
            onClick={() => changes > 0 && !busy && setDialog("publish")}
          >
            <Upload className="h-4 w-4" />
            פרסום
          </button>
        </div>
      </div>

      {dialog === "publish" && (
        <Dialog title="לפרסם באתר?" onClose={() => setDialog(null)}>
          <p className="mb-5">{changes === 1 ? "השינוי יופיע" : `${changes} השינויים יופיעו`} מיד לכל מי שנכנס לאתר. אפשר לחזור אחורה דרך "גרסאות קודמות".</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primaryButton} onClick={save} autoFocus>כן, לפרסם</button>
            <button type="button" className={plainButton} onClick={() => setDialog(null)}>עוד לא</button>
          </div>
        </Dialog>
      )}
      {(dialog === "discard" || dialog === "leave") && (
        <Dialog title="לבטל את השינויים?" onClose={() => setDialog(null)}>
          <p className="mb-5">כל מה ששיניתם ועוד לא פורסם יימחק. האתר עצמו לא ישתנה.</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-full bg-red-700 px-6 font-bold text-white hover:bg-red-800"
              onClick={() => {
                if (dialog === "leave") return signOut(auth);
                setDraft(published.content);
                setStatus({ kind: "idle" });
                return setDialog(null);
              }}
            >
              {dialog === "leave" ? "כן, לבטל ולצאת" : "כן, לבטל"}
            </button>
            <button type="button" className={plainButton} onClick={() => setDialog(null)}>להמשיך לערוך</button>
          </div>
        </Dialog>
      )}
      {dialog === "history" && (
        <HistoryDialog
          db={db}
          onClose={() => setDialog(null)}
          onRestore={(content) => {
            setDraft(content);
            setStatus({ kind: "idle" });
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}

// העורך: האתר עצמו, עם אפשרות ללחוץ על כל דבר ולשנות אותו
export default function EditorPage() {
  const [session, setSession] = useState({ step: "loading" });

  useEffect(() => {
    document.title = "עריכת האתר – גבאי";
    document.body.classList.add("is-editing");
    const robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex" });
    document.head.append(robots);
    return () => {
      document.body.classList.remove("is-editing");
      robots.remove();
    };
  }, []);

  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;
    connect()
      .then(({ auth, db }) => {
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, async (user) => {
          if (!user) return setSession({ step: "signed-out" });
          try {
            if (!(await isEditor(db, user.email))) return setSession({ step: "no-access", auth, email: user.email });
            return setSession({ step: "ready", auth, db, initial: await loadSite(db) });
          } catch (error) {
            console.error(error);
            return setSession({ step: "failed" });
          }
        });
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setSession({ step: "failed" });
      });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  let screen = null;
  if (session.step === "loading") screen = <Screen title="עריכת האתר"><p>טוען…</p></Screen>;
  if (session.step === "signed-out") screen = <SignInScreen />;
  if (session.step === "failed") {
    screen = (
      <Screen title="העורך לא נטען">
        <p className="mb-6">בדקו את החיבור לאינטרנט ונסו שוב. האתר עצמו ממשיך לעבוד כרגיל.</p>
        <button type="button" className={primaryButton} onClick={() => window.location.reload()}>לנסות שוב</button>
      </Screen>
    );
  }
  if (session.step === "no-access") {
    screen = (
      <Screen title="אין לחשבון הזה הרשאה">
        <p className="mb-2">נכנסתם עם:</p>
        <p dir="ltr" className="mb-4 font-semibold">{session.email}</p>
        <p className="mb-6">שלחו את הכתובת הזו למפתח כדי שיוסיף אתכם, או היכנסו עם חשבון אחר.</p>
        <button type="button" className={plainButton} onClick={() => signOut(session.auth)}>כניסה עם חשבון אחר</button>
      </Screen>
    );
  }

  return (
    <>
      {screen ?? <Workspace {...session} />}
      <div id="editor-layer" />
    </>
  );
}
