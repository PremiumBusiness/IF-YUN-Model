# IF-YUN Model

<div dir="rtl" lang="he">

עורך תרשימי זרימה בעברית לאפיונים עסקיים, מערכתיים ותהליכיים. בכניסה ראשונה ובפתיחת תרשים חדש, שדה האפיון והקנבס ריקים. בכניסה חוזרת נטענת הטיוטה האישית מהדפדפן.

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

1. **מקור האפיון.** כתבו טקסט בעברית או גררו מסמך ללשונית קובץ. העורך מאפשר הדגשות, כתב נטוי ורשימות. הקלט לניתוח הוא טקסט נקי. אפשר לערוך את הטקסט שחולץ לפני השליחה.
2. **מקור חזותי.** בלשונית תמונה בחרו קובץ, גררו שרטוט או הדביקו צילום מסך. אפשר לצרף הנחיות. תמונה נשארת בזיכרון הלשונית עד ליצירת פרויקט אחר או רענון.
3. **יצירה.** לחצו על ״יצירת תרשים״. כברירת מחדל, שורות האפיון הופכות לשלבי תהליך ישירות בדפדפן. הוראות כמו ״הוסף שלב אישור לפני הסיום״, ״שנה אישור לבדיקה״ ו״מחק אישור״ מתבצעות מקומית. אפשר גם לחבר צמתים ולפצל פעולה. בקשה שאינה מזוהה מחזירה עזרה בעורך. לניתוח תמונה אפשר להמשיך בצ׳אט. לעבודה אוטומטית אפשר לחבר מפתח OpenAI API אישי בהגדרות. עריכה ידנית וייצוא זמינים גם ללא חיבור.
4. **עריכה ידנית.** בחרו צומת כדי לפתוח את חלונית המאפיינים משמאל. ערכו כותרת, הערות, תגית, סוג וצבע ולחצו על ״החלת שינויים״. אפשר לשכפל או למחוק. בחרו חיבור או תווית כדי לערוך את התיאור או להגדיר קו מקווקו. כדי לחבר צמתים, גררו מאחת מנקודות החיבור בשוליים לנקודה בצומת היעד.
5. **פריסה ועריכה בעזרת AI.** בחרו כיוון אנכי או אופקי מימין לשמאל, או סדרו מחדש את התרשים. שורת ההנחיה בתחתית הקנבס מכינה בקשת עדכון הכוללת את ההוראה ואת הגרף הקיים. הצמתים הקיימים מזוהים לפי מזהה ושומרים על מיקומם ככל האפשר. אפשר לבטל בקשה פעילה. תשובה שהגיעה אחרי עריכה נוספת אינה דורסת אותה.
6. **ביטול ושחזור.** מחוץ לשדות הכתיבה השתמשו ב־Ctrl+Z לביטול, Ctrl+Y או Ctrl+Shift+Z לביצוע מחדש וב־Delete למחיקה. ב־macOS אפשר להשתמש ב־Command. נשמרים עד 60 צעדי היסטוריה בלשונית. הטיוטה האחרונה נשמרת אוטומטית בדפדפן. לשמירה מחוץ לדפדפן השתמשו בקובץ פרויקט.
7. **ייצוא, הורדה והעתקה.** התפריט בסרגל העליון מייצא את מלוא התרשים, גם רכיבים שנמצאים מחוץ לתצוגה. אפשר להעתיק PNG ללוח, להוריד PNG ברזולוציה כפולה, לבחור רקע שקוף, להוריד SVG עם טקסט וקטורי וגופנים מוטמעים, או PDF בעמוד A4 מותאם לכיוון התרשים. אפשר להעתיק גם קוד Mermaid ולשמור או לטעון פרויקט JSON הכולל את המיקומים, האפיון, הסגנונות והכיוון. PDF משתמש בתמונת תרשים איכותית לשמירת העברית. עבור הגדלה נרחבת והדפסות גדולות השתמשו ב־SVG.

## ניתוח אפיון סיפורי

אפשר להדביק פסקה רציפה וללחוץ על ״יצירת תרשים״. בדפדפן עם WebGPU ניתן לבחור בהורדה חד־פעמית של מודל Qwen2.5 1.5B. המודל רץ במכשיר באמצעות WebLLM ומפיק גרף בעברית גם מהוראות עריכה חופשיות. ההורדה והטעינה תלויות ברשת ובזיכרון הגרפי הזמין. בהגדרות אפשר לשנות את דרך הניתוח. כאשר המודל המקומי אינו זמין, העורך מנסה לנתח את הטקסט לפי כללים. חיבור OpenAI API אישי מקבל עדיפות כשהוא פעיל.

## תנאים בתרשים

כתבו למשל ״קבלת בקשה. אם הבקשה תקינה, אשר. אחרת, החזר לתיקון. תעד את התוצאה״. העורך יוצר מעוין עם ענפי כן ולא ומחבר את שניהם לתיעוד. אפשר גם לכתוב שאלה בשורה נפרדת ולסמן את החלופות ב״כן:״ וב״לא:״. כשמוגדרת פעולה רק לענף כן, ענף לא ממשיך לשלב המשותף. להוספת תנאי לתרשים קיים כתבו ״הוסף תנאי לפני ארכוב: אם חסר מסמך, בקש השלמה״. הוספת החלטה מסדרת את התרשים בכיוון הפריסה הנבחר.

## קבצים ומגבלות

| קלט | תמיכה |
|---|---|
| מסמכי טקסט | TXT, Markdown, CSV ו־JSON בקידוד UTF-8 |
| מסמכים עשירים | DOCX בעזרת Mammoth, מסמכי PDF בעלי שכבת טקסט בעזרת PDF.js |
| תמונות | PNG, JPEG ו־WebP, לרבות הדבקה מהלוח |
| פרויקט שמור | טעינה דרך ״ייצוא והעתקה ← טעינת פרויקט JSON״ |
| גודל | עד 12 מ״ב לקובץ מקור, 250 עמודי PDF, ‏80,000 תווים, 160 צמתים ו־400 חיבורים |

ל־PDF סרוק אפשר להעלות תמונה של העמוד לניתוח חזותי. סדר הטקסט המחולץ תלוי במבנה המסמך המקורי. פעולות לוח דורשות HTTPS או localhost והרשאת דפדפן. עבור תרשימים גדולים מאוד הרזולוציה מותאמת למגבלות הקנבס. יצוא וקטורי זמין גם עבור פריסות רחבות במיוחד.

## עבודה עם חשבון ChatGPT

לחצו על ״העתקת הבקשה״ ועל ״פתיחת ChatGPT״. הדביקו את הבקשה בשיחה בחשבון שלכם ובחרו את המודל הרצוי בצ׳אט. לשרטוט או צילום מסך, צרפו להודעה גם את התמונה. בתום השיחה העתיקו את קוד ה־JSON לעורך ולחצו על ״החלת התרשים״. בעדכון תרשים הבקשה כוללת את הצמתים והחיבורים הקיימים. האתר נפתח בלשונית נפרדת והטקסט מועבר באמצעות הלוח. [תיעוד OpenAI על שימוש במנוי ChatGPT ביישומים](https://developers.openai.com/siwc/token-sharing-open-source/)

## חיבור אוטומטי ל־OpenAI ושמירת נתונים

בהגדרות אפשר להפעיל עבודה ישירה באמצעות מפתח **OpenAI API אישי**. יצירה מטקסט, מטקסט שחולץ ממסמך, מתמונה או הנחיה לעדכון משתמשות ב־Responses API. מודל ברירת המחדל הוא `gpt-6.2-sol` ברמת חשיבה בינונית. הבקשות נשלחות עם `store: false`. החיוב לפי פרויקט ה־API של בעל המפתח. [תיעוד המודל](https://developers.openai.com/api/docs/models/gpt-6.2-sol/)

המפתח נמצא בזיכרון הלשונית ונמחק ברענון, בסגירת הלשונית או בניתוק דרך ההגדרות. הטיוטה והטקסט שחולץ נשמרים ב־localStorage במפתח `if-yun.project.v2`. המפתח וקובצי המקור אינם נכללים בקובץ הפרויקט. לשינוי המודל אפשר להעתיק את `.env.example` ל־`.env.local` ולהגדיר את `VITE_OPENAI_MODEL` למודל התומך בתמונות, בפלט מובנה וברמת חשיבה בינונית. פריסה עם מפתח ארגוני משותף דורשת שירות צד שרת מאומת. משתני `VITE_*` גלויים בדפדפן.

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

**IF-YUN Model** is a Hebrew-first, right-to-left specification-to-flowchart editor. First visits and new projects open with an empty specification and canvas. Returning users resume their saved draft.

### Install, run and build

Use Node.js 22.13+ (24 recommended). Run `npm ci`, then `npm run dev`. Run `npm test` for regression tests, `npm run typecheck` for strict TypeScript checks and `npm run build` to generate `dist/`. Serve the production output with `npm run preview`. Development and production builds copy PDF character maps and standard font resources from the installed package.

### Workflow

- Write or paste rich text, extract editable text from TXT/MD/CSV/JSON/DOCX/PDF, or provide an image with optional context. Scans can be supplied as images. Parsing happens in the browser.
- Create a chart or refine an existing graph through a ChatGPT conversation or automatically with the OpenAI Responses API. Responses are checked for node types, unique IDs, valid endpoints and bounded text. Transient rate limits and server errors are retried up to twice. Automatic requests can be cancelled. Concurrent edits take precedence over late responses.
- Drag nodes and connect their ports, or use the left inspector for node and edge properties. Dagre handles vertical and right-to-left ranks. The orthogonal router uses node bounds to avoid obstacles in separated nodes. Manually overlapping nodes can obstruct a port; automatic layout separates them again.
- Export the full graph independently of viewport, pan and zoom. Clipboard image copying, transparent or white high-resolution PNGs, native vector SVG, A4 PDF, Mermaid and versioned project JSON are available. SVG remains editable as vector text and paths. The PDF embeds a rendered chart to preserve Hebrew shaping.
- The recent graph autosaves to localStorage; undo/redo is session-local. Formatting is a drafting aid; specification text is persisted as plain text. Screenshots stay in memory. No server database or account is required.

### AI configuration and deployment

**Use your ChatGPT account.** Create or refine a graph, copy the prepared request, open ChatGPT and paste it into a conversation in your account. Choose the model in ChatGPT. Attach the original image for a visual request. Copy the returned JSON into the editor and apply the graph. The ChatGPT link contains no document or application data. Text creation and supported insert, rename and delete commands run locally without authentication. Text commands also support connecting nodes and splitting a process. Unrecognized instructions show guidance in the editor. Images support a ChatGPT handoff.

**Enable automatic generation.** In Settings, enter a personal OpenAI API project key. Text, extracted documents, images and edits use `gpt-6.2-sol` with medium reasoning, strict structured output and `store: false`. API use is billed to that project. The key lives in tab memory until refresh, close or disconnect. It is sent only to OpenAI. Keep shared credentials on an authenticated server. To override the model, copy `.env.example` to `.env.local` and set the public `VITE_OPENAI_MODEL` identifier to a model supporting images, structured outputs and medium reasoning.

Import the repository into Vercel or Netlify with build command `npm run build` and output directory `dist`. For GitHub Pages, enable the GitHub Actions source in repository settings and push to main. The workflow also supports a manual run from the Actions tab. Pages availability for private repositories depends on the account plan. All assets use a relative base. Clipboard APIs require a secure context and browser permission.

### Source map

| Path | Responsibility |
|---|---|
| `src/types/flowchart.ts` | Versioned project model, graph types and validation limits |
| `src/components/nodes/` | Terminal, process and decision nodes, editable edge artwork and shared ports |
| `src/components/workspace/` | Input, canvas, inspector, ChatGPT handoff, AI settings, refinement and export menus |
| `src/services/openaiService.ts` | Structured generation and vision, retry, abort and refinement |
| `src/services/graphRequest.ts` | Shared graph schema, prompts and validated replies for chat and API |
| `src/utils/layoutEngine.ts`, `routing.ts` | Text-aware sizing, Dagre layout and orthogonal routing |
| `src/utils/fileParser.ts` | Client-side file parsing and image decoding |
| `src/utils/exportUtils.ts` | Full-graph SVG scene, rasterization, PDF, clipboard, JSON and Mermaid |
| `src/utils/validate.ts` | Runtime checks for generated graphs and imported or persisted projects |
| `src/store/useFlowchartStore.ts` | Zustand state, atomic edits, persistence and undo/redo |
| `tests/` | Layout, routing, round trip, state, input and mocked OpenAI integration regressions |

Built with React, TypeScript, Vite, Tailwind CSS, React Flow, Dagre, Zustand, PDF.js, Mammoth, html-to-image, jsPDF and Lucide. Fonts are served locally.
