import {
  type FlowNode,
  type FlowEdge,
  type Project,
  type Kind,
} from '../types/flowchart'
import { layout } from '../utils/layoutEngine'

type SampleNode = [string, Kind, string, string?, string?, string?]
type SampleEdge = [string, string, string?]
export interface Example {
  id: string
  title: string
  category: string
  synopsis: string
  specification: string
  nodes: SampleNode[]
  edges: SampleEdge[]
}
export const examples: Example[] = [
  {
    id: 'service',
    title: 'טיפול בפניית לקוח',
    category: 'שירות לקוחות',
    synopsis: 'מקליטת הפנייה ועד למענה ולסגירת הטיפול.',
    specification:
      'עם קבלת פניית לקוח, נציג השירות מתעד את פרטי הפנייה במערכת CRM.\n\nהנציג בודק אם נדרש טיפול מקצועי. אם כן, הפנייה מועברת לצוות המומחה להשלמת הבירור ומתן מענה. אחרת, הנציג משיב ישירות ללקוח.\n\nלאחר מסירת המענה הפנייה נסגרת במערכת.',
    nodes: [
      ['start', 'start', 'התחלה'],
      ['intake', 'process', 'קליטת הפנייה', 'תיעוד במערכת CRM'],
      ['check', 'decision', 'נדרש טיפול מקצועי?'],
      [
        'expert',
        'process',
        'העברה לצוות מקצועי',
        'בירור ומתן מענה ללקוח',
        '',
        '#8b66b0',
      ],
      [
        'reply',
        'process',
        'מענה ישיר ללקוח',
        'טיפול על ידי נציג השירות',
        '',
        '#148777',
      ],
      ['end', 'end', 'סגירת הפנייה'],
    ],
    edges: [
      ['start', 'intake'],
      ['intake', 'check'],
      ['check', 'expert', 'כן'],
      ['check', 'reply', 'לא'],
      ['expert', 'end'],
      ['reply', 'end'],
    ],
  },
  {
    id: 'sla',
    title: 'אישור חריגת SLA',
    category: 'בקרת שירות',
    synopsis: 'בדיקת עמידה ביעד והסלמת חריגות לאישור מנהל.',
    specification:
      'מערכת הניטור פותחת בדיקה לקריאה פתוחה בכל שעה. אם זמן הטיפול עבר את יעד ה־SLA, המערכת מתריעה למנהל השירות. המנהל בוחן בקשת הארכה. באישורו מעדכנים את מועד היעד ומיידעים את הלקוח, ובדחייה מעבירים לטיפול מיידי. אם לא הייתה חריגה, מתעדים עמידה ביעד. כל מסלול מסתיים ברישום ביומן הבקרה.',
    nodes: [
      ['s', 'start', 'תחילת בדיקה'],
      ['read', 'process', 'בדיקת זמני טיפול', 'מערכת הניטור', 'בדיקה שעתית'],
      ['over', 'decision', 'נרשמה חריגה מהיעד?'],
      [
        'alert',
        'process',
        'התראה למנהל השירות',
        'צירוף פרטי הקריאה',
        '',
        '#b16e28',
      ],
      ['ok', 'decision', 'אושרה הארכה?'],
      ['extend', 'process', 'עדכון יעד והודעה ללקוח'],
      ['rush', 'process', 'העברה לטיפול מיידי', '', 'דחוף', '#bd5c66'],
      ['log', 'process', 'תיעוד עמידה ביעד'],
      ['e', 'end', 'רישום ביומן הבקרה'],
    ],
    edges: [
      ['s', 'read'],
      ['read', 'over'],
      ['over', 'alert', 'חריגה'],
      ['over', 'log', 'תקין'],
      ['alert', 'ok'],
      ['ok', 'extend', 'כן'],
      ['ok', 'rush', 'לא'],
      ['extend', 'e'],
      ['rush', 'e'],
      ['log', 'e'],
    ],
  },
  {
    id: 'onboarding',
    title: 'קליטת עובד חדש',
    category: 'משאבי אנוש',
    synopsis: 'אימות מסמכים, הקמת משתמש והשלמת קליטה.',
    specification:
      'משאבי אנוש פותחים בקשת קליטה ומצרפים מסמכי עובד. רכזת הקליטה בודקת את המסמכים. כאשר חסר מסמך מבקשים השלמה וחוזרים לבדיקה. לאחר אישור המסמכים, צוות התקשוב מקים משתמש והרשאות לפי תפקיד. לבסוף נשלח לעובד מייל עם פרטי היום הראשון והקליטה מסתיימת.',
    nodes: [
      ['s', 'start', 'פתיחת בקשת קליטה'],
      ['verify', 'process', 'בדיקת מסמכי העובד', 'רכזת הקליטה'],
      ['full', 'decision', 'כל המסמכים תקינים?'],
      [
        'fix',
        'process',
        'בקשת השלמה מהעובד',
        'צירוף מסמכים חסרים',
        '',
        '#b47934',
      ],
      ['account', 'process', 'הקמת משתמש והרשאות', 'צוות התקשוב', 'לפי תפקיד'],
      [
        'mail',
        'process',
        'שליחת מייל לעובד',
        'פרטי היום הראשון',
        '',
        '#148777',
      ],
      ['e', 'end', 'השלמת הקליטה'],
    ],
    edges: [
      ['s', 'verify'],
      ['verify', 'full'],
      ['full', 'account', 'כן'],
      ['full', 'fix', 'לא'],
      ['fix', 'verify', 'הוגשה השלמה'],
      ['account', 'mail'],
      ['mail', 'e'],
    ],
  },
]
export function makeExample(id: string): Project {
  const item = examples.find((e) => e.id === id) ?? examples[0]
  const nodes: FlowNode[] = item.nodes.map(
    ([id, type, label, details = '', tag = '', accent]) => ({
      id,
      type,
      label,
      details,
      tag,
      accent,
      position: { x: 0, y: 0 },
    }),
  )
  const edges: FlowEdge[] = item.edges.map(
    ([source, target, label = ''], i) => ({
      id: 'e' + i,
      source,
      target,
      label,
      dashed: false,
    }),
  )
  return {
    version: 1,
    title: item.title,
    direction: 'TB',
    nodes: layout(nodes, edges, 'TB'),
    edges,
    specification: item.specification,
    exampleId: item.id,
    transparent: false,
  }
}
export function blankProject(): Project {
  return {
    version: 1,
    title: 'תרשים ללא שם',
    direction: 'TB',
    nodes: [],
    edges: [],
    specification: '',
    transparent: false,
  }
}
