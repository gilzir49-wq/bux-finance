import {
  ExpenseCategory,
  Treatment,
  IncomeType,
  Frequency,
  PayMethod,
  ExpenseStatus,
  IncomeStatus,
  Receipt,
  Scope,
  BankAccount,
} from './types';

// ── Expense categories: label, financial treatment, default VAT eligibility ──
// `vatDefault` = whether to pre-tick "כולל מע״מ" (still user-overridable). Per
// spec §4: salaries/taxes/insurance/bank/loans/owner/savings have no input VAT.
export interface CatMeta {
  label: string;
  treatment: Treatment;
  vatDefault: boolean;
  icon: string; // key into Icons.tsx
  hint?: string; // short guidance shown in the form
}

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, CatMeta> = {
  salaries: {
    label: 'משכורות',
    treatment: 'operating',
    vatDefault: false,
    icon: 'people',
    hint: 'עובד/עוסק פטור = ללא מע״מ. עוסק מורשה (חשבונית מס) = סמן "כולל מע״מ".',
  },
  rent: { label: 'שכירות', treatment: 'operating', vatDefault: true, icon: 'building' },
  suppliers: { label: 'ספקים', treatment: 'operating', vatDefault: true, icon: 'truck' },
  purchases: { label: 'קניות', treatment: 'operating', vatDefault: true, icon: 'cart' },
  equipment: { label: 'רכישות / ציוד', treatment: 'operating', vatDefault: true, icon: 'dumbbell' },
  marketing: { label: 'שיווק ופרסום', treatment: 'operating', vatDefault: true, icon: 'megaphone' },
  software: { label: 'תוכנות ומנויים', treatment: 'operating', vatDefault: true, icon: 'laptop' },
  insurance: {
    label: 'ביטוחים',
    treatment: 'operating',
    vatDefault: false,
    icon: 'shield',
    hint: 'ביטוחים — ללא מע״מ תשומות.',
  },
  utilities: {
    label: 'חשבונות (חשמל/מים/ארנונה/נט)',
    treatment: 'operating',
    vatDefault: true,
    icon: 'bolt',
    hint: 'חשמל/מים/אינטרנט = מע״מ. ארנונה = ללא מע״מ.',
  },
  vehicle: { label: 'רכב ודלק', treatment: 'operating', vatDefault: true, icon: 'car' },
  bankfees: {
    label: 'עמלות בנק',
    treatment: 'operating',
    vatDefault: false,
    icon: 'bank',
    hint: 'עמלות/ריבית בנק — ללא מע״מ.',
  },
  taxes: {
    label: 'מסים ואגרות',
    treatment: 'tax',
    vatDefault: false,
    icon: 'gov',
    hint: 'מס הכנסה / ביטוח לאומי — אחרי הרווח התפעולי, ללא מע״מ.',
  },
  other: { label: 'אחר', treatment: 'operating', vatDefault: false, icon: 'dots' },
  // ── special (non-operating) ──
  owner_draw: {
    label: 'משיכת בעלים',
    treatment: 'owner_draw',
    vatDefault: false,
    icon: 'wallet',
    hint: 'לא הוצאה תפעולית — חלוקת רווח אליך. הכסף עובר לבית.',
  },
  savings: {
    label: 'חיסכון / השקעה',
    treatment: 'savings',
    vatDefault: false,
    icon: 'piggy',
    hint: 'קרן השתלמות / גמל — בניית הון פרטי, לא הוצאה.',
  },
  loan_principal: {
    label: 'החזר הלוואה (קרן)',
    treatment: 'loan_principal',
    vatDefault: false,
    icon: 'loan',
    hint: 'הקטנת חוב — לא הוצאה. רק הריבית היא הוצאה.',
  },
  loan_interest: {
    label: 'ריבית הלוואה',
    treatment: 'loan_interest',
    vatDefault: false,
    icon: 'percent',
    hint: 'רכיב הריבית בלבד — הוצאה אמיתית.',
  },
  vat_payment: {
    label: 'תשלום מע״מ למדינה',
    treatment: 'vat_payment',
    vatDefault: false,
    icon: 'gov',
    hint: 'העברת המע״מ שגבית — לא הוצאה, רק העברה למדינה.',
  },
};

// Order shown in the expense category picker (business-first, special last).
export const EXPENSE_CATEGORY_ORDER: ExpenseCategory[] = [
  'salaries',
  'rent',
  'suppliers',
  'purchases',
  'equipment',
  'marketing',
  'software',
  'insurance',
  'utilities',
  'vehicle',
  'bankfees',
  'taxes',
  'owner_draw',
  'savings',
  'loan_principal',
  'loan_interest',
  'vat_payment',
  'other',
];

// Categories that make sense for HOME expenses (simpler set).
export const HOME_CATEGORY_ORDER: ExpenseCategory[] = [
  'purchases',
  'utilities',
  'vehicle',
  'insurance',
  'savings',
  'loan_principal',
  'loan_interest',
  'other',
];

export const INCOME_TYPES: Record<IncomeType, { label: string; icon: string }> = {
  subscription: { label: 'מנוי / ריטיינר', icon: 'people' },
  service: { label: 'שירות / ייעוץ', icon: 'handshake' },
  product: { label: 'מכירת מוצר', icon: 'cart' },
  event: { label: 'אירוע / סדנה', icon: 'star' },
  other: { label: 'אחר', icon: 'dots' },
};

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  monthly: 'חודשי קבוע',
  oneoff: 'חד-פעמי',
  quarterly: 'רבעוני',
  yearly: 'שנתי',
  variable: 'משתנה',
};

export const METHOD_LABEL: Record<PayMethod, string> = {
  credit: 'כרטיס אשראי',
  standing: 'הוראת קבע',
  transfer: 'העברה בנקאית',
  cash: 'מזומן',
  check: "צ'ק",
};

export const EXPENSE_STATUS_LABEL: Record<ExpenseStatus, string> = {
  paid: 'שולם',
  planned: 'מתוכנן',
  late: 'באיחור / חורג',
};

export const INCOME_STATUS_LABEL: Record<IncomeStatus, string> = {
  received: 'התקבל',
  expected: 'צפוי',
  late: 'באיחור',
};

export const RECEIPT_LABEL: Record<Receipt, string> = {
  received: 'התקבלה',
  missing: 'חסרה',
  na: 'לא רלוונטי',
};

export const SCOPE_LABEL: Record<Scope, string> = {
  business: 'עסק',
  home: 'בית',
};

export const BANK_LABEL: Record<BankAccount, string> = {
  business: 'עו״ש עסק',
  personal: 'אישי — גל',
  personal2: 'אישי — רחל',
};

export function treatmentOf(cat: ExpenseCategory): Treatment {
  return EXPENSE_CATEGORIES[cat].treatment;
}
