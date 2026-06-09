// ── Core domain types for the BUX financial tool ──────────────────────────
// One source of truth: everything is an income or an expense, tagged with a
// scope (business / home), an activity-month (YYYY-MM) and — for expenses —
// a "treatment" that drives the CFO logic (what is a real operating cost vs.
// owner draw / savings / loan principal / VAT transfer).

export const VAT_RATE = 0.18; // מע״מ 18%

export type Scope = 'business' | 'home'; // עסק | בית
// (A "shared" expense is split by the user into two rows; we keep the model
//  binary so every number lands cleanly in exactly one of the two worlds.)

export type Frequency =
  | 'monthly' // חודשי קבוע
  | 'oneoff' // חד-פעמי
  | 'quarterly' // רבעוני
  | 'yearly' // שנתי
  | 'variable'; // משתנה

export type PayMethod =
  | 'credit' // כרטיס אשראי
  | 'standing' // הוראת קבע
  | 'transfer' // העברה בנקאית
  | 'cash' // מזומן
  | 'check'; // צ'ק

export type ExpenseStatus = 'paid' | 'planned' | 'late'; // שולם | מתוכנן | באיחור
export type IncomeStatus = 'received' | 'expected' | 'late'; // התקבל | צפוי | באיחור
export type Receipt = 'received' | 'missing' | 'na'; // קבלה: התקבלה | חסרה | לא רלוונטי

export type IncomeType =
  | 'subscription' // מנוי / ריטיינר
  | 'service' // שירות / ייעוץ
  | 'product' // מכירת מוצר
  | 'event' // אירוע / סדנה
  | 'other'; // אחר

// How an expense flows through the P&L → cash bridge. This is the heart of
// the CFO logic (spec §4–§5). Most categories map to 'operating'; special
// ones break out so they DON'T reduce operating profit.
export type Treatment =
  | 'operating' // עלות תפעולית (מקטינה רווח תפעולי)
  | 'tax' // מסים ורשויות (אחרי הרווח התפעולי)
  | 'loan_interest' // ריבית הלוואה (הוצאה)
  | 'loan_principal' // קרן הלוואה (הקטנת חוב — לא הוצאה)
  | 'owner_draw' // משיכת בעלים (חלוקת רווח — לא הוצאה)
  | 'savings' // חיסכון / השקעה (הון פרטי — לא הוצאה)
  | 'vat_payment'; // העברת מע״מ למדינה (לא הוצאה)

// The visible category list. Each maps to a Treatment in categories.ts.
export type ExpenseCategory =
  | 'salaries' // משכורות
  | 'rent' // שכירות
  | 'suppliers' // ספקים
  | 'purchases' // קניות
  | 'equipment' // רכישות / ציוד
  | 'marketing' // שיווק ופרסום
  | 'software' // תוכנות ומנויים
  | 'insurance' // ביטוחים
  | 'utilities' // חשבונות (חשמל/מים/ארנונה/אינטרנט)
  | 'vehicle' // רכב ודלק
  | 'bankfees' // עמלות בנק
  | 'taxes' // מסים ואגרות
  | 'other' // אחר
  // ── special (non-operating) ──
  | 'owner_draw' // משיכת בעלים
  | 'savings' // חיסכון / השקעה
  | 'loan_principal' // החזר הלוואה (קרן)
  | 'loan_interest' // ריבית הלוואה
  | 'vat_payment'; // תשלום מע״מ למדינה

export interface Expense {
  id: string;
  kind: 'expense';
  name: string;
  amount: number; // ₪ ברוטו (כולל מע״מ אם יש)
  hasVat: boolean; // האם הסכום כולל מע״מ תשומות לקיזוז
  vatInput: number; // ₪ מע״מ תשומות (מחושב; 0 אם אין)
  category: ExpenseCategory;
  scope: Scope;
  frequency: Frequency;
  payDate: string; // YYYY-MM-DD — תאריך תשלום בפועל
  month: string; // YYYY-MM — חודש פעילות (כלכלי)
  vendor: string; // ספק / למי משלמים
  method: PayMethod;
  status: ExpenseStatus;
  receipt: Receipt;
  notes: string;
  createdAt: number;
}

export interface Income {
  id: string;
  kind: 'income';
  name: string; // שם / מקור
  amount: number; // ₪ ברוטו (כולל מע״מ)
  type: IncomeType;
  scope: Scope; // כמעט תמיד 'business'
  payDate: string; // YYYY-MM-DD — תאריך תקבול
  month: string; // YYYY-MM — חודש פעילות
  status: IncomeStatus;
  method: PayMethod;
  isOwnerCashDraw: boolean; // מזומן שנמשך ישירות לבעלים (רישום שקוף §4)
  notes: string;
  createdAt: number;
}

export type Tx = Expense | Income;

export type BankAccount = 'business' | 'personal' | 'personal2';

export interface BankSnapshot {
  id: string;
  account: BankAccount; // עסק | אישי | אישי-2
  balance: number; // ₪ (יכול להיות שלילי = מינוס בעו״ש)
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: number;
}

// ── Assets / net worth (savings, pension, study funds) — the "💎 הון פרטי" ──
// A current snapshot of accumulated wealth, separate from monthly cash flow.
export type AssetType =
  | 'pension' // קרן פנסיה
  | 'provident' // קופת גמל
  | 'study' // קרן השתלמות
  | 'investment' // גמל להשקעה / השקעות
  | 'risk'; // ביטוח / סיכון טהור

export interface AssetAccount {
  id: string;
  type: AssetType;
  company: string; // הפניקס / אלטשולר שחם ...
  policy: string; // מספר פוליסה
  balance: number; // ₪ יתרת חיסכון נוכחית
  active: boolean; // פעיל / לא פעיל (מוקפא)
  source: string; // עצמאי / שם מעסיק
  yearDeposit: number; // הופקד השנה (₪)
  hasLoan: boolean; // נלקחה הלוואה כנגד
  notes: string;
  asOf: string; // YYYY-MM-DD נכונות
  createdAt: number;
}

export interface AppData {
  expenses: Expense[];
  income: Income[];
  banks: BankSnapshot[];
  assets: AssetAccount[];
  isDemo: boolean; // true עד שהמשתמש מתחיל מאפס / מזין נתון ראשון
}
