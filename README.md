# IF-YUN Model

<div dir="rtl" lang="he">

עורך תרשימי זרימה בעברית לאפיונים עסקיים, מערכתיים ותהליכיים. האפליקציה נפתחת עם תרשים טיפול בפניית לקוח שאפשר להזיז, לערוך ולייצא מיד. אפשר לעבוד גם עם אפיון חריגת SLA או קליטת עובד.

## התקנה והרצה

נדרש Node.js בגרסה 22.13 ומעלה. סביבת הבנייה המומלצת היא Node.js 24.

</div>

```sh
npm ci
npm run dev
```

<div dir="rtl" lang="he">

פתחו את הכתובת שמדפיס Vite. לבדיקת גרסת ההפצה הריצו את הפקודות הבאות.

</div>

```sh
npm test
npm run build
npm run preview
```

<div dir="rtl" lang="he">

## עבודה בעורך

1. **מקור האפיון.** כתבו טקסט בעברית, טענו אפיון לדוגמה או גררו מסמך ללשונית קובץ. העורך מאפשר הדגשות, כתב נטוי ורשימות. הקלט לניתוח הוא טקסט נקי. אפשר לערוך את הטקסט שחולץ לפני השליחה.
2. **מקור חזותי.** בלשונית תמונה בחרו קובץ, גררו שרטוט או הדביקו צילום מסך. אפשר לצרף הנחיות. תמונה נשארת בזיכרון הלשונית עד ליצירת פרויקט אחר או רענון.
3. **יצירה.** עם מפתח אישי, לחיצה על ״יצירת תרשים״ שולחת את הקלט ל־Gemini. במצב הדגמה בוחרים אחת משלוש הדוגמאות המוכנות. הקנבס, העריכה והייצוא פועלים גם ללא מפתח.
4. **עריכה ידנית.** בחרו צומת כדי לפתוח את חלונית המאפיינים משמאל. ערכו כותרת, הערות, תגית, סוג וצבע ולחצו על ״החלת שינויים״. אפשר לשכפל או למחוק. בחרו חיבור או תווית כדי לערוך את התיאור או להגדיר קו מקווקו. כדי לחבר צמתים, גררו מאחת מנקודות החיבור בשוליים לנקודה בצומת היעד.
5. **פריסה ועריכה בעזרת AI.** בחרו כיוון אנכי או אופקי מימין לשמאל, או סדרו מחדש את התרשים. שורת ההנחיה בתחתית הקנבס שולחת את ההוראה ואת הגרף הקיים. הצמתים הקיימים מזוהים לפי מזהה ושומרים על מיקומם ככל האפשר. אפשר לבטל בקשה פעילה. תשובה שהגיעה אחרי עריכה נוספת אינה דורסת אותה.
6. **ביטול ושחזור.** מחוץ לשדות הכתיבה השתמשו ב־Ctrl+Z לביטול, Ctrl+Y או Ctrl+Shift+Z לביצוע מחדש וב־Delete למחיקה. ב־macOS אפשר להשתמש ב־Command. נשמרים עד 60 צעדי היסטוריה בלשונית. הטיוטה האחרונה נשמרת אוטומטית בדפדפן. לשמירה מחוץ לדפדפן השתמשו בקובץ פרויקט.
7. **ייצוא, הורדה והעתקה.** התפריט בסרגל העליון מייצא את מלוא התרשים, גם רכיבים שנמצאים מחוץ לתצוגה. אפשר להעתיק PNG ללוח, להוריד PNG ברזולוציה כפולה, לבחור רקע שקוף, להוריד SVG עם טקסט וקטורי וגופנים מוטמעים, או PDF בעמוד A4 מותאם לכיוון התרשים. אפשר להעתיק גם קוד Mermaid ולשמור או לטעון פרויקט JSON הכולל את המיקומים, האפיון, הסגנונות והכיוון. PDF משתמש בתמונת תרשים איכותית לשמירת העברית. עבור הגדלה נרחבת והדפסות גדולות השתמשו ב־SVG.

## קבצים ומגבלות

| קלט | תמיכה |
|---|---|
| מסמכי טקסט | TXT, Markdown, CSV ו־JSON בקידוד UTF-8 |
| מסמכים עשירים | DOCX בעזרת Mammoth, מסמכי PDF בעלי שכבת טקסט בעזרת PDF.js |
| תמונות | PNG, JPEG ו־WebP, לרבות הדבקה מהלוח |
| פרויקט שמור | טעינה דרך ״ייצוא והעתקה ← טעינת פרויקט JSON״ |
| גודל | עד 12 מ״ב לקובץ מקור, 250 עמודי PDF, ‏80,000 תווים, 160 צמתים ו־400 חיבורים |

ל־PDF סרוק אפשר להעלות תמונה של העמוד לניתוח חזותי. סדר הטקסט המחולץ תלוי במבנה המסמך המקורי. פעולות לוח דורשות HTTPS או localhost והרשאת דפדפן. עבור תרשימים גדולים מאוד הרזולוציה מותאמת למגבלות הקנבס. יצוא וקטורי זמין גם עבור פריסות רחבות במיוחד.

## הגדרת Gemini ושמירת נתונים

בהגדרות אפשר להזין מפתח API אישי של Gemini. המפתח נשמר ב־sessionStorage של הלשונית וניתן להסרה. הנתונים נשלחים ל־Google רק ביצירה או בעדכון בעזרת AI. הטיוטה נמצאת ב־localStorage במפתח `if-yun.project.v1`. מפתח Gemini וקובצי המקור אינם נכללים ב־JSON של הפרויקט. טקסט האפיון המחולץ כן נכלל בו.

להרצה מקומית אפשר להעתיק את `.env.example` לקובץ `.env.local` ולהגדיר `VITE_GEMINI_API_KEY`. המשתנה `VITE_GEMINI_MODEL` מאפשר לבחור מודל חלופי. ברירת המחדל היא `gemini-2.5-flash`. לפי תיעוד Google, החל ב־1 בדצמבר 2026 המזהה הזה מופנה ל־`gemini-3.5-flash-lite`. [תיעוד המודלים של Google](https://ai.google.dev/gemini-api/docs/deprecations)

**בפריסה משותפת השאירו את משתנה המפתח ריק.** Vite מטמיע ערכי `VITE_*` בחבילה המועברת לדפדפן. המהדורה הסטטית מיועדת למפתח אישי לכל משתמש. מפתח ארגוני משותף דורש שירות צד שרת מאומת. אין להוסיף קובצי סודות למאגר.

## פריסה

| יעד | הגדרה |
|---|---|
| Vercel | ייבוא המאגר ובחירת Vite. פקודת הבנייה ותיקיית הפלט מוגדרות ב־`vercel.json`. |
| Netlify | חיבור המאגר ובנייה לפי `netlify.toml`, או העלאת תוכן התיקייה `dist` לאחר בנייה. |
| GitHub Pages | במאגר שתומך ב־Pages בחרו Settings → Pages → Source → GitHub Actions. התהליך ״Check and deploy IF-YUN Model״ בודק ובונה את הקוד ומפרסם בכל דחיפה ל־main. ניתן גם להפעיל אותו ידנית בלשונית Actions. |
| שרת סטטי | הגישו ב־HTTPS את מלוא התוכן של `dist`, לרבות הנכסים, משאבי PDF והגופנים. |

נתיבי הנכסים יחסיים. אותה בנייה מתאימה גם לנתיב משנה כגון `/IF-YUN-Model/`. קובץ `.nojekyll` נכלל בתוצר הבנייה. מקור, תרשים ונתוני משתמש אינם נכתבים ל־GitHub בעת שימוש באתר.

</div>

## English

**IF-YUN Model** is a Hebrew-first, right-to-left specification-to-flowchart editor. The initial workspace contains an editable customer-service workflow. Two additional blueprints cover SLA exceptions and employee onboarding.

### Install, run and build

Use Node.js 22.13+ (24 recommended). Run `npm ci`, then `npm run dev`. Run `npm test` for regression tests, `npm run typecheck` for strict TypeScript checks and `npm run build` to generate `dist/`. Serve the production output with `npm run preview`. Development and production builds copy PDF character maps and standard font resources from the installed package.

### Workflow

- Write or paste rich text, extract editable text from TXT/MD/CSV/JSON/DOCX/PDF, or provide an image with optional context. Scans can be supplied as images. Parsing happens in the browser.
- Create a chart or refine an existing graph with Gemini structured output and multimodal input. Responses are checked for node types, unique IDs, valid endpoints and bounded text. Transient rate limits and server errors are retried up to twice. In-flight requests can be cancelled. Concurrent edits take precedence over late responses.
- Drag nodes and connect their ports, or use the left inspector for node and edge properties. Dagre handles vertical and right-to-left ranks. The orthogonal router uses node bounds to avoid obstacles in separated nodes. Manually overlapping nodes can obstruct a port; automatic layout separates them again.
- Export the full graph independently of viewport, pan and zoom. Clipboard image copying, transparent or white high-resolution PNGs, native vector SVG, A4 PDF, Mermaid and versioned project JSON are available. SVG remains editable as vector text and paths. The PDF embeds a rendered chart to preserve Hebrew shaping.
- The recent graph autosaves to localStorage; undo/redo is session-local. Formatting is a drafting aid; specification text is persisted as plain text. Screenshots stay in memory. No server database or account is required.

### AI configuration and deployment

The default model ID is `gemini-2.5-flash`. Set `VITE_GEMINI_MODEL` to override it. Google documents automatic routing of this deprecated ID to `gemini-3.5-flash-lite` from December 1, 2026. [Google model lifecycle](https://ai.google.dev/gemini-api/docs/deprecations)

For a static hosting deployment, leave `VITE_GEMINI_API_KEY` empty and let each user enter their own key in Settings. Session keys remain in the current tab's sessionStorage. Vite exposes build-time `VITE_*` variables to browser clients. Use an authenticated server-side integration if deploying with a shared service credential. Local development can use a git-ignored `.env.local` copied from `.env.example`.

Import the repository into Vercel or Netlify with build command `npm run build` and output directory `dist`. For GitHub Pages, enable the GitHub Actions source in repository settings and push to main. The workflow also supports a manual run from the Actions tab. Pages availability for private repositories depends on the account plan. All assets use a relative base. Clipboard APIs require a secure context and browser permission.

### Source map

| Path | Responsibility |
|---|---|
| `src/types/flowchart.ts` | Versioned project model, graph types and validation limits |
| `src/components/nodes/` | Terminal, process and decision nodes, editable edge artwork and shared ports |
| `src/components/workspace/` | Input, canvas, inspector, examples, AI settings, refinement and export menus |
| `src/services/geminiService.ts` | Structured generation and vision, retry, abort and refinement |
| `src/utils/layoutEngine.ts`, `routing.ts` | Text-aware sizing, Dagre layout and orthogonal routing |
| `src/utils/fileParser.ts` | Client-side file parsing and image decoding |
| `src/utils/exportUtils.ts` | Full-graph SVG scene, rasterization, PDF, clipboard, JSON and Mermaid |
| `src/utils/validate.ts` | Runtime checks for generated graphs and imported or persisted projects |
| `src/store/useFlowchartStore.ts` | Zustand state, atomic edits, persistence and undo/redo |
| `tests/` | Layout, routing, round trip, state, input and mocked Gemini integration regressions |

Built with React, TypeScript, Vite, Tailwind CSS, React Flow, Dagre, Zustand, the Google Gen AI SDK, PDF.js, Mammoth, html-to-image, jsPDF and Lucide. Fonts are served locally.
