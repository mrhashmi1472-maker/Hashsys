import { useEffect, useMemo, useRef, useState } from "react";
import {
  RefreshCw, LogOut, Plus, Search, Eye, Pencil, Printer, Check, Undo2, X,
  Trash2, Wallet, Landmark, FileText, ShieldCheck, BookOpen, LayoutDashboard, DollarSign, TrendingUp, CreditCard,
} from "lucide-react";

/* ---------------- types & master data ---------------- */
type VType = "CRV" | "BRV" | "BPV" | "CPV" | "JV";
type Status = "CREATED" | "APPROVED";
interface Line { account: string; narration: string; debit: number; credit: number }
interface Voucher {
  key: string; type: VType; no: string; date: string; branch: string;
  description: string; status: Status; lines: Line[];
  chequeRef?: string; clearingDate?: string; reversalOf?: string; reversedBy?: string;
  preparedBy: string; approvedBy?: string;
}
interface AppUser { key: string; name: string; username: string; password: string; mustChangePassword?: boolean; role: string; branch: string; status: string }
interface Audit { id: string; at: string; user: string; action: string; voucherNo: string; summary: string }

const BRANCHES = ["Kasur Branch", "Lalyani Branch"];
const normBranch = (b: string) => BRANCHES.includes(b) ? b : "Kasur Branch";
const CASH = "50101-0001";
const ABL = "50102-0001";
interface Account { code: string; name: string; type: string; isBank?: boolean; isCash?: boolean; parent?: string; isHead?: boolean; active?: boolean }
const SEED_ACCOUNTS: Account[] = [
  { code: "50000-0000", name: "ASSETS", type: "Asset", isHead: true },
  { code: "50100-0000", name: "Current Assets", type: "Asset", parent: "50000-0000", isHead: true },
  { code: "50101-0000", name: "Checking/Savings", type: "Asset", parent: "50100-0000", isHead: true },
  { code: "50102-0000", name: "Cash & Bank Balances", type: "Asset", parent: "50101-0000", isHead: true },
  { code: CASH, name: "Cash in Hand", type: "Asset", parent: "50102-0000", isCash: true },
  { code: ABL, name: "ABL (0011680777810013)", type: "Asset", parent: "50102-0000", isBank: true },
  { code: "50103-0000", name: "Cash In Hand", type: "Asset", parent: "50102-0000", isHead: true },
  { code: "50103-0001", name: "Petty Cash-Factory", type: "Asset", parent: "50103-0000" },
  { code: "50103-0002", name: "Cash In Hand - Other", type: "Asset", parent: "50103-0000" },
  { code: "50200-0000", name: "Accounts Receivable", type: "Asset", parent: "50100-0000", isHead: true },
  { code: "50201-0001", name: "Account Receiveable", type: "Asset", parent: "50200-0000" },
  { code: "50300-0000", name: "Other Current Assets", type: "Asset", parent: "50100-0000", isHead: true },
  { code: "50301-0000", name: "Adv., Dep. & Prepayment", type: "Asset", parent: "50300-0000", isHead: true },
  { code: "50302-0000", name: "Adv. Directors", type: "Asset", parent: "50301-0000", isHead: true },
  { code: "50302-0001", name: "Dr. Latif Sb. (Advance)", type: "Asset", parent: "50302-0000" },
  { code: "50302-0002", name: "Haji Yasin Sb. (Advance)", type: "Asset", parent: "50302-0000" },
  { code: "50302-0003", name: "Sardar Ali Sb. (Advance)", type: "Asset", parent: "50302-0000" },
  { code: "50301-0001", name: "Adv. To Staff", type: "Asset", parent: "50301-0000" },
  { code: "50301-0002", name: "Security Deposits", type: "Asset", parent: "50301-0000" },
  { code: "50301-0003", name: "Staff Loans", type: "Asset", parent: "50301-0000" },
  { code: "50303-0001", name: "FINISH GOODS", type: "Asset", parent: "50300-0000" },
  { code: "50303-0002", name: "Inventory Asset", type: "Asset", parent: "50300-0000" },
  { code: "50303-0003", name: "Stock & Stores", type: "Asset", parent: "50300-0000" },
  { code: "50400-0000", name: "Fixed Assets", type: "Asset", parent: "50000-0000", isHead: true },
  { code: "50401-0000", name: "Fixed Assets", type: "Asset", parent: "50400-0000", isHead: true },
  { code: "50401-0001", name: "Air Conditioner Installation", type: "Asset", parent: "50401-0000" },
  { code: "50401-0002", name: "Air Conditioner(AC)", type: "Asset", parent: "50401-0000" },
  { code: "50401-0003", name: "Attendance Machine", type: "Asset", parent: "50401-0000" },
  { code: "50401-0004", name: "Boiler", type: "Asset", parent: "50401-0000" },
  { code: "50401-0005", name: "Building", type: "Asset", parent: "50401-0000" },
  { code: "50402-0000", name: "Computer Accessories", type: "Asset", parent: "50401-0000", isHead: true },
  { code: "50402-0001", name: "ERP Software Charges", type: "Asset", parent: "50402-0000" },
  { code: "50402-0002", name: "Computer Accessories - Other", type: "Asset", parent: "50402-0000" },
  { code: "50401-0006", name: "Electric Installation", type: "Asset", parent: "50401-0000" },
  { code: "50401-0007", name: "Electrical Equipment", type: "Asset", parent: "50401-0000" },
  { code: "50401-0008", name: "Elevator Bucket", type: "Asset", parent: "50401-0000" },
  { code: "50401-0009", name: "Factory Building", type: "Asset", parent: "50401-0000" },
  { code: "50401-0010", name: "Factory Land", type: "Asset", parent: "50401-0000" },
  { code: "50401-0011", name: "Furniture & Fixture", type: "Asset", parent: "50401-0000" },
  { code: "50401-0012", name: "Generator (Asset)", type: "Asset", parent: "50401-0000" },
  { code: "50401-0013", name: "Internet Dishes", type: "Asset", parent: "50401-0000" },
  { code: "50401-0014", name: "Labortary Equipments", type: "Asset", parent: "50401-0000" },
  { code: "50401-0015", name: "Loading Trolly", type: "Asset", parent: "50401-0000" },
  { code: "50401-0016", name: "Plant & Machinary", type: "Asset", parent: "50401-0000" },
  { code: "50401-0017", name: "Solar - Asset", type: "Asset", parent: "50401-0000" },
  { code: "50401-0018", name: "WARE HOUSE BUILDING WIP", type: "Asset", parent: "50401-0000" },
  { code: "50403-0001", name: "MECHANICAL ITEMS", type: "Asset", parent: "50400-0000" },
  { code: "50403-0002", name: "Motor Bike", type: "Asset", parent: "50400-0000" },
  { code: "50403-0003", name: "Printers", type: "Asset", parent: "50400-0000" },
  { code: "50403-0004", name: "Security Cameras", type: "Asset", parent: "50400-0000" },
  { code: "50403-0005", name: "UPS & Battery", type: "Asset", parent: "50400-0000" },
  { code: "50403-0006", name: "Weight Scale", type: "Asset", parent: "50400-0000" },
  { code: "50403-0007", name: "WHARE HOUSE BUILDING", type: "Asset", parent: "50400-0000" },
  { code: "50403-0008", name: "Workshop Equipments", type: "Asset", parent: "50400-0000" },
  { code: "40100-0000", name: "Income", type: "Income", isHead: true },
  { code: "40101-0000", name: "Sales", type: "Income", parent: "40100-0000", isHead: true },
  { code: "40101-0001", name: "Discount Allowed/ Received", type: "Income", parent: "40101-0000" },
  { code: "40101-0002", name: "Extra Feed Frieght", type: "Income", parent: "40101-0000" },
  { code: "40101-0003", name: "Feed Freight", type: "Income", parent: "40101-0000" },
  { code: "40101-0004", name: "Other Item Sales", type: "Income", parent: "40101-0000" },
  { code: "40101-0005", name: "PP Bag Sale", type: "Income", parent: "40101-0000" },
  { code: "40101-0006", name: "Sale of Feed", type: "Income", parent: "40101-0000" },
  { code: "40102-0001", name: "Scrap Sale", type: "Income", parent: "40100-0000" },
  { code: "70100-0000", name: "Expense", type: "Expense", isHead: true },
  { code: "70101-0000", name: "Cost of Goods Sold", type: "Expense", parent: "70100-0000", isHead: true },
  { code: "70102-0000", name: "CGS", type: "Expense", parent: "70101-0000", isHead: true },
  { code: "70102-0001", name: "Feed Cost", type: "Expense", parent: "70102-0000" },
  { code: "70102-0002", name: "FREIGHT ON PURCHASE", type: "Expense", parent: "70102-0000" },
  { code: "70102-0003", name: "Oil & Lubricants", type: "Expense", parent: "70102-0000" },
  { code: "70102-0004", name: "Profit to Purchase", type: "Expense", parent: "70102-0000" },
  { code: "70101-0001", name: "Cost of Goods Sold", type: "Expense", parent: "70101-0000" },
  { code: "70200-0000", name: "Adminstrative Expenses", type: "Expense", parent: "70100-0000", isHead: true },
  { code: "70201-0001", name: "Boiler Expense", type: "Expense", parent: "70200-0000" },
  { code: "70201-0002", name: "Charity & Donations", type: "Expense", parent: "70200-0000" },
  { code: "70201-0003", name: "Cleaning & Washing", type: "Expense", parent: "70200-0000" },
  { code: "70201-0004", name: "Computer & IT Expenses", type: "Expense", parent: "70200-0000" },
  { code: "70201-0005", name: "Consultancy Fee", type: "Expense", parent: "70200-0000" },
  { code: "70201-0006", name: "Drinking Water Expense", type: "Expense", parent: "70200-0000" },
  { code: "70201-0007", name: "Electercity Expense", type: "Expense", parent: "70200-0000" },
  { code: "70201-0008", name: "Entertainment Exp.", type: "Expense", parent: "70200-0000" },
  { code: "70201-0009", name: "General Freight", type: "Expense", parent: "70200-0000" },
  { code: "70201-0010", name: "Generator Fuel", type: "Expense", parent: "70200-0000" },
  { code: "70201-0011", name: "Generator Repair & Maint.", type: "Expense", parent: "70200-0000" },
  { code: "70201-0012", name: "Govt. Fees & Charges", type: "Expense", parent: "70200-0000" },
  { code: "70201-0013", name: "Incentive on Sales", type: "Expense", parent: "70200-0000" },
  { code: "70201-0014", name: "Internet Expense", type: "Expense", parent: "70200-0000" },
  { code: "70201-0015", name: "Kitchen Crockery", type: "Expense", parent: "70200-0000" },
  { code: "70201-0016", name: "Lab Exp", type: "Expense", parent: "70200-0000" },
  { code: "70201-0017", name: "Loading & Unloading Material", type: "Expense", parent: "70200-0000" },
  { code: "70201-0018", name: "Medical Exp.", type: "Expense", parent: "70200-0000" },
  { code: "70201-0019", name: "Mess & Kitchen Expense", type: "Expense", parent: "70200-0000" },
  { code: "70201-0020", name: "Misc. Expenses", type: "Expense", parent: "70200-0000" },
  { code: "70201-0021", name: "Overtime Expense", type: "Expense", parent: "70200-0000", isHead: true },
  { code: "70201-0022", name: "Poultry Expo Expenses", type: "Expense", parent: "70200-0000" },
  { code: "70201-0023", name: "Printing & Stationery", type: "Expense", parent: "70200-0000" },
  { code: "70201-0024", name: "Production Expenses", type: "Expense", parent: "70200-0000" },
  { code: "70201-0025", name: "Repair & Maint. Building", type: "Expense", parent: "70200-0000" },
  { code: "70201-0026", name: "Repair & Maint. Electrical", type: "Expense", parent: "70200-0000" },
  { code: "70201-0027", name: "Repair & Maint. Mechanical", type: "Expense", parent: "70200-0000" },
  { code: "70201-0028", name: "Repair & Maint. Vehicle", type: "Expense", parent: "70200-0000" },
  { code: "70201-0029", name: "Repair & Maintenance - AC", type: "Expense", parent: "70200-0000" },
  { code: "70201-0030", name: "Salaries Expense", type: "Expense", parent: "70200-0000", isHead: true },
  { code: "70201-0031", name: "Security Expense", type: "Expense", parent: "70200-0000" },
  { code: "70201-0032", name: "Travelling Exp.", type: "Expense", parent: "70200-0000" },
  { code: "70201-0033", name: "Vehicle Fuel Expense", type: "Expense", parent: "70200-0000" },
  { code: "70201-0034", name: "Utilities Expense", type: "Expense", parent: "70200-0000" },
  { code: "70202-0001", name: "Saeed Ahmad Shan - Accounts Manager", type: "Expense", parent: "70201-0030" },
  { code: "70203-0001", name: "Saeed Ahmad Shan - Accounts Manager", type: "Expense", parent: "70201-0021" },
  { code: "70202-0002", name: "Zunair Hashmi - Account Assistant", type: "Expense", parent: "70201-0030" },
  { code: "70203-0002", name: "Zunair Hashmi - Account Assistant", type: "Expense", parent: "70201-0021" },
  { code: "70202-0003", name: "Hassan Ali - Accounts Assistant", type: "Expense", parent: "70201-0030" },
  { code: "70203-0003", name: "Hassan Ali - Accounts Assistant", type: "Expense", parent: "70201-0021" },
  { code: "70202-0004", name: "Junaid Ali - Accounts Assistant", type: "Expense", parent: "70201-0030" },
  { code: "70203-0004", name: "Junaid Ali - Accounts Assistant", type: "Expense", parent: "70201-0021" },
];
interface UiSettings { erpName: string; erpSuffix: string; company: string; address: string; phone: string; theme: string; font: string; cardScheme: string; cardColors: string[]; cardSolid: boolean; cardText: string; navPos: string }
const DEFAULT_SETTINGS: UiSettings = { erpName: "HashBooks", erpSuffix: "ERP Sys", company: "Hash Feed Mills (Pvt) Ltd", address: "Industrial Estate, Kasur, Punjab", phone: "049-2760000", theme: "Original", font: "Calibri", cardScheme: "Current", cardColors: ["#059669", "#7c3aed", "#2563eb", "#ea580c", "#0284c7"], cardSolid: false, cardText: "white", navPos: "top" };
const CARD_SCHEMES: Record<string, string[]> = {
  Current: ["linear-gradient(135deg,#22c55e,#059669)", "linear-gradient(135deg,#a855f7,#7c3aed)", "linear-gradient(135deg,#3b82f6,#2563eb)", "linear-gradient(135deg,#fb923c,#ea580c)", "linear-gradient(135deg,#06b6d4,#0284c7)"],
  Ocean: ["linear-gradient(135deg,#06b6d4,#0369a1)", "linear-gradient(135deg,#38bdf8,#2563eb)", "linear-gradient(135deg,#2dd4bf,#0f766e)", "linear-gradient(135deg,#60a5fa,#1d4ed8)", "linear-gradient(135deg,#22d3ee,#155e75)"],
  Sunset: ["linear-gradient(135deg,#fb923c,#dc2626)", "linear-gradient(135deg,#f472b6,#db2777)", "linear-gradient(135deg,#facc15,#ea580c)", "linear-gradient(135deg,#c084fc,#7c3aed)", "linear-gradient(135deg,#fb7185,#be123c)"],
  Forest: ["linear-gradient(135deg,#4ade80,#15803d)", "linear-gradient(135deg,#a3e635,#4d7c0f)", "linear-gradient(135deg,#34d399,#065f46)", "linear-gradient(135deg,#d6a419,#92400e)", "linear-gradient(135deg,#2dd4bf,#134e4a)"],
  Royal: ["linear-gradient(135deg,#a855f7,#6d28d9)", "linear-gradient(135deg,#818cf8,#4338ca)", "linear-gradient(135deg,#e879f9,#a21caf)", "linear-gradient(135deg,#60a5fa,#1e3a8a)", "linear-gradient(135deg,#c084fc,#581c87)"],
  Mono: ["linear-gradient(135deg,#3b82f6,#1d4ed8)", "linear-gradient(135deg,#3b82f6,#1d4ed8)", "linear-gradient(135deg,#3b82f6,#1d4ed8)", "linear-gradient(135deg,#3b82f6,#1d4ed8)", "linear-gradient(135deg,#3b82f6,#1d4ed8)"],
  Pastel: ["linear-gradient(135deg,#bbf7d0,#86efac)", "linear-gradient(135deg,#e9d5ff,#c4b5fd)", "linear-gradient(135deg,#bfdbfe,#93c5fd)", "linear-gradient(135deg,#fed7aa,#fdba74)", "linear-gradient(135deg,#a5f3fc,#67e8f9)"],
};
const THEMES: Record<string, [string, string]> = {
  Original: ["#4f46e5", "#1e3a8a"], Blue: ["#2563eb", "#1e3a8a"], Green: ["#059669", "#064e3b"], Emerald: ["#10b981", "#065f46"],
  Purple: ["#7c3aed", "#4c1d95"], Violet: ["#8b5cf6", "#5b21b6"], Fuchsia: ["#c026d3", "#701a75"], Pink: ["#db2777", "#831843"],
  Rose: ["#e11d48", "#881337"], Red: ["#dc2626", "#7f1d1d"], Maroon: ["#991b1b", "#450a0a"], Orange: ["#ea580c", "#7c2d12"],
  Amber: ["#d97706", "#78350f"], Brown: ["#92400e", "#451a03"], Lime: ["#65a30d", "#365314"], Teal: ["#0d9488", "#134e4a"],
  Turquoise: ["#14b8a6", "#115e59"], Cyan: ["#0891b2", "#164e63"], Sky: ["#0284c7", "#0c4a6e"], Navy: ["#1d4ed8", "#172554"],
  Indigo: ["#4338ca", "#312e81"], Slate: ["#475569", "#1e293b"], Dark: ["#334155", "#0f172a"], Black: ["#111827", "#000000"],
};
let ACCOUNTS: Account[] = [...SEED_ACCOUNTS];
const acct = (code: string) => ACCOUNTS.find((a) => a.code === code);
const acctLabel = (code: string) => { const a = acct(code); return a ? `${a.name} (${a.code})` : code; };
const TYPE_LABEL: Record<VType, string> = {
  CRV: "Cash Receipt", BRV: "Bank Receipt", BPV: "Bank Payment", CPV: "Cash Payment", JV: "Journal Voucher",
};
const VTYPES: VType[] = ["CRV", "BRV", "BPV", "CPV", "JV"];
const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const totalOf = (v: Voucher) => v.lines.reduce((s, l) => s + l.debit, 0);
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d: string) => { if (!d) return ""; const [y,m,dd]=d.split("-"); const mon=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(m)-1]; return mon?`${dd}-${mon}-${y}`:d; };

function amountInWords(n: number): string {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x: number): string => x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? " " + ones[x % 10] : "");
  const three = (x: number): string => (x >= 100 ? ones[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " : "") : "") + (x % 100 ? two(x % 100) : "");
  let v = Math.round(n);
  if (v === 0) return "Zero Rupees Only";
  const parts: string[] = [];
  const scales: [number, string][] = [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]];
  // Use international grouping so 100,000 reads "One Hundred Thousand"
  void scales;
  const intl: [number, string][] = [[1000000000, "Billion"], [1000000, "Million"], [1000, "Thousand"]];
  for (const [val, name] of intl) {
    if (v >= val) { parts.push(three(Math.floor(v / val)) + " " + name); v %= val; }
  }
  if (v > 0) parts.push(three(v));
  return parts.join(" ") + " Rupees Only";
}

/* ---------------- master data only: no seed transactions ----------------
   The books start empty. Vouchers and audit entries come solely from saved
   records, so numbering begins at 00001 per type + branch. */
const L = (account: string, narration: string, debit = 0, credit = 0): Line => ({ account, narration, debit, credit });
const MASTER_USERS: AppUser[] = [
  { key: "master-u1", name: "Zunair", username: "zunair", password: "", mustChangePassword: false, role: "Admin", branch: "Kasur Branch", status: "Active" },
];

/* Backend: Vercel Function /api/records -> Neon Postgres.
   Passwords hashed server-side (scrypt), session in HttpOnly cookie. */
async function api(action: string, args: Record<string, unknown>): Promise<any> {
  const res = await fetch("/api/records", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ action, args }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

interface Entry { account: string; narration: string; amount: string }
interface JvLine { account: string; narration: string; debit: string; credit: string }
interface FormState {
  date: string; branch: string; description: string; bank: string;
  chequeRef: string; clearingDate: string; entries: Entry[]; jvLines: JvLine[];
}
const blankForm = (): FormState => ({
  date: today(), branch: "Kasur Branch", description: "", bank: ABL, chequeRef: "", clearingDate: "",
  entries: [{ account: "40101-0001", narration: "", amount: "" }],
  jvLines: [
    { account: "30101-0001", narration: "", debit: "", credit: "" },
    { account: "40101-0001", narration: "", debit: "", credit: "" },
  ],
});

export default function App() {
  const [module, setModule] = useState<"Dashboard" | "Accounting" | "Security" | "UI Settings">("Dashboard");
  const [acctTab, setAcctTab] = useState<"Dashboard" | "Accounts Ledger" | "Vouchers" | "Financial Reports" | "Chart of Accounts">("Vouchers");
  const [vType, setVType] = useState<VType>("CPV");
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [accounts, setAccountsState] = useState<Account[]>(SEED_ACCOUNTS);
  const setAccounts = (list: Account[]) => { ACCOUNTS = list; setAccountsState(list); };
  const [acctForm, setAcctForm] = useState<null | { original?: string; code: string; name: string; type: string; parent: string; isHead: boolean; isBank: boolean }>(null);
  const [coaSearch, setCoaSearch] = useState("");
  const [settings, setSettings] = useState<UiSettings>(() => { try { const c = localStorage.getItem("hb-ui-settings"); return c ? { ...DEFAULT_SETTINGS, ...JSON.parse(c) } : DEFAULT_SETTINGS; } catch { return DEFAULT_SETTINGS; } });
  const settingsRecId = useRef<string>("");
  const [users, setUsers] = useState<AppUser[]>(MASTER_USERS);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bootDone, setBootDone] = useState(() => { try { return !!localStorage.getItem("hb-ui-settings"); } catch { return false; } });
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [resetUser, setResetUser] = useState<AppUser | null>(null);
  const [resetPw, setResetPw] = useState({ next: "", confirm: "" });
  const [gFrom, setGFrom] = useState(`${new Date().getFullYear()}-01-01`);
  const [gTo, setGTo] = useState(`${new Date().getFullYear()}-12-31`);

  const [statusFilter, setStatusFilter] = useState("All Status");
  const [search, setSearch] = useState("");
  const [fFrom, setFFrom] = useState(today()); const [fTo, setFTo] = useState(today());
  const [aFrom, setAFrom] = useState(today()); const [aTo, setATo] = useState(today());
  const [selected, setSelected] = useState<string[]>([]);

  const [modal, setModal] = useState<null | { mode: "create" | "edit" | "view" | "print"; type: VType; voucher?: Voucher }>(null);
  const [form, setForm] = useState<FormState>(blankForm());
  const [confirm, setConfirm] = useState<null | { kind: "approve" | "reverse"; voucher: Voucher }>(null);
  const [printCopies, setPrintCopies] = useState<1 | 2>(2);

  const [ledgerAccount, setLedgerAccount] = useState(CASH);
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerAcctText, setLedgerAcctText] = useState("");
  const [ledgerAcctOpen, setLedgerAcctOpen] = useState(false);
  const [ledgerTick, setLedgerTick] = useState(0);
  const [ledgerFrom, setLedgerFrom] = useState(`${new Date().getFullYear()}-01-01`);
  const [ledgerTo, setLedgerTo] = useState(`${new Date().getFullYear()}-12-31`);
  const [hideZero, setHideZero] = useState(true);
  const [reportTab, setReportTab] = useState<"Trial Balance" | "Profit & Loss" | "Balance Sheet">("Trial Balance");
  const [newUser, setNewUser] = useState({ name: "", username: "", password: "", role: "Accountant", branch: "Kasur Branch" });

  const voucherRecIds = useRef<Record<string, string>>({});
  const accountRecIds = useRef<Record<string, string>>({});
  const userRecIds = useRef<Record<string, string>>({});

  const showToast = (m: string) => { setToast(m); window.setTimeout(() => setToast(""), 4200); };

  async function loadData() {
    try {
      const [v, u, a, ac, st] = await Promise.all([
        api("records.list", { collection: "vouchers", limit: 100 }),
        api("records.list", { collection: "users", limit: 100 }),
        api("records.list", { collection: "audit", limit: 100 }),
        api("records.list", { collection: "accounts", limit: 100 }),
        api("records.list", { collection: "settings", limit: 10 }),
      ]);
      const vRecs = (v.records || []) as { id: string; value: Voucher }[];
      vRecs.forEach((r) => { voucherRecIds.current[r.value.key] = r.id; });
      const merged: Voucher[] = [];
      vRecs.forEach((r) => {
        const i = merged.findIndex((x) => x.key === r.value.key);
        if (i >= 0) merged[i] = r.value; else merged.push({ ...r.value, branch: normBranch(r.value.branch) });
      });
      setVouchers(merged);
      const acRecs = (ac.records || []) as { id: string; value: Account }[];
      if (acRecs.length) {
        const byCode = new Map<string, Account>();
        acRecs.forEach((r) => { accountRecIds.current[r.value.code] = r.id; byCode.set(r.value.code, r.value); });
        const seedCodes = new Set(SEED_ACCOUNTS.map((x) => x.code));
        const usedCodes = new Set(merged.flatMap((v) => v.lines.map((l) => l.account)));
        for (const seed of SEED_ACCOUNTS) {
          const existing = byCode.get(seed.code);
          if (!existing) {
            byCode.set(seed.code, seed);
            try { const rec = await api("records.create", { collection: "accounts", value: seed, idempotency_key: `hb-acct-${seed.code}` }); accountRecIds.current[seed.code] = rec.id; } catch {}
          } else if (existing.name !== seed.name || existing.parent !== seed.parent || !!existing.isHead !== !!seed.isHead || existing.active === false) {
            const upd = { ...existing, ...seed, active: true }; byCode.set(seed.code, upd);
            try { await api("records.replace", { collection: "accounts", id: accountRecIds.current[seed.code], value: upd }); } catch {}
          }
        }
        for (const [code, existing] of [...byCode.entries()]) {
          if (!seedCodes.has(code) && usedCodes.has(code) && existing.active === false) {
            const upd = { ...existing, active: true }; byCode.set(code, upd);
            try { await api("records.replace", { collection: "accounts", id: accountRecIds.current[code], value: upd }); } catch {}
          } else if (!seedCodes.has(code) && !usedCodes.has(code) && existing.active !== false) {
            const upd = { ...existing, active: false }; byCode.set(code, upd);
            try { await api("records.replace", { collection: "accounts", id: accountRecIds.current[code], value: upd }); } catch {}
          }
        }
        setAccounts([...byCode.values()].sort((x, y) => x.code.localeCompare(y.code)));
      } else {
        for (const seed of SEED_ACCOUNTS) {
          try { const rec = await api("records.create", { collection: "accounts", value: seed, idempotency_key: `hb-acct-${seed.code}` }); accountRecIds.current[seed.code] = rec.id; } catch {}
        }
        setAccounts([...SEED_ACCOUNTS]);
      }
      const stRecs = (st.records || []) as { id: string; value: UiSettings }[];
      if (stRecs.length) { settingsRecId.current = stRecs[stRecs.length - 1].id; { const loaded = { ...DEFAULT_SETTINGS, ...stRecs[stRecs.length - 1].value }; setSettings(loaded); try { localStorage.setItem("hb-ui-settings", JSON.stringify(loaded)); } catch {} } }
      const uRecs = (u.records || []) as { id: string; value: AppUser }[];
      uRecs.forEach((r) => { userRecIds.current[r.value.key] = r.id; });
      const mergedU = [...MASTER_USERS];
      uRecs.forEach((r) => {
        const val: AppUser = { ...r.value, username: (r.value.username || r.value.name || "").toLowerCase(), password: "", mustChangePassword: !!r.value.mustChangePassword, branch: normBranch(r.value.branch) };
        const i = mergedU.findIndex((x) => x.key === val.key);
        if (i >= 0) mergedU[i] = val; else mergedU.push(val);
      });
      setUsers(mergedU);
      const aRecs = ((a.records || []) as { value: Audit }[]).map((r) => r.value);
      setAudits([...aRecs].sort((x, y) => y.at.localeCompare(x.at)));
      setOffline(false);
    } catch (e: any) {
      if (!String(e?.message || "").includes("Not signed in")) setOffline(true);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    (async () => {
      try {
        try {
          const st = await api("records.list", { collection: "settings", limit: 10 });
          const recs = (st.records || []) as { id: string; value: UiSettings }[];
          if (recs.length) { settingsRecId.current = recs[recs.length - 1].id; const loaded = { ...DEFAULT_SETTINGS, ...recs[recs.length - 1].value }; setSettings(loaded); try { localStorage.setItem("hb-ui-settings", JSON.stringify(loaded)); } catch {} }
        } catch { /* settings need login; cache/default used after gate */ }
        const me = await api("auth.me", {});
        if (me.user) { setCurrentUser(me.user); await loadData(); }
      } catch { /* not signed in */ }
      setLoading(false); setBootDone(true);
    })();
  }, []);

  async function persistVoucher(v: Voucher): Promise<boolean> {
    if (offline) return false;
    try {
      const existing = voucherRecIds.current[v.key];
      if (existing) {
        await api("records.replace", { collection: "vouchers", id: existing, value: v });
      } else {
        const rec = await api("records.create", { collection: "vouchers", value: v, idempotency_key: `hb-voucher-${v.key}` });
        voucherRecIds.current[v.key] = rec.id;
      }
      return true;
    } catch { setOffline(true); return false; }
  }
  async function addAudit(action: string, voucherNo: string, summary: string) {
    const entry: Audit = {
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      at: new Date().toISOString().slice(0, 16).replace("T", " "),
      user: currentUser?.name || "Zunair", action, voucherNo, summary,
    };
    setAudits((prev) => [entry, ...prev]);
    if (!offline) {
      try { await api("records.create", { collection: "audit", value: entry, idempotency_key: `hb-audit-${entry.id}` }); }
      catch { setOffline(true); }
    }
  }
  const savedMsg = (ok: boolean, what: string) =>
    showToast(ok ? what : `${what} (could not save to database)`);

  /* ---------------- derived ---------------- */
  const approved = useMemo(() => vouchers.filter((v) => v.status === "APPROVED"), [vouchers]);
  const balanceOf = (code: string, upto = gTo) =>
    approved.filter((v) => v.date <= upto).reduce((s, v) =>
      s + v.lines.filter((l) => l.account === code).reduce((x, l) => x + l.debit - l.credit, 0), 0);
  const inRange = (v: Voucher) => v.date >= gFrom && v.date <= gTo;
  const receipts = approved.filter((v) => inRange(v) && (v.type === "CRV" || v.type === "BRV")).reduce((s, v) => s + totalOf(v), 0);
  const payments = approved.filter((v) => inRange(v) && (v.type === "CPV" || v.type === "BPV")).reduce((s, v) => s + totalOf(v), 0);
  const bankBalance = ACCOUNTS.filter((a) => a.isBank).reduce((s, a) => s + balanceOf(a.code), 0);

  const filtered = useMemo(() => vouchers
    .filter((v) => v.type === vType)
    .filter((v) => statusFilter === "All Status" || v.status === statusFilter.toUpperCase())
    .filter((v) => !aFrom || v.date >= aFrom)
    .filter((v) => !aTo || v.date <= aTo)
    .filter((v) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return [v.no, v.description, ...v.lines.flatMap((l) => [acctLabel(l.account), acct(l.account)?.name || "", l.account, l.narration])]
        .join(" ").toLowerCase().includes(q);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no)),
  [vouchers, vType, statusFilter, aFrom, aTo, search]);

  const nextNo = (type: VType, branch: string, list: Voucher[]) => {
    const max = list.filter((v) => v.type === type && v.branch === branch)
      .reduce((m, v) => Math.max(m, parseInt(v.no.split("-")[1] || "0", 10) || 0), 0);
    return `${type}-${String(max + 1).padStart(5, "0")}`;
  };

  /* ---------------- voucher actions ---------------- */
  function openCreate() { setForm(blankForm()); setModal({ mode: "create", type: vType }); }
  function openEdit(v: Voucher) {
    const f = blankForm();
    f.date = v.date; f.branch = v.branch; f.description = v.description;
    f.chequeRef = v.chequeRef || ""; f.clearingDate = v.clearingDate || "";
    if (v.type === "JV") {
      f.jvLines = v.lines.map((l) => ({ account: l.account, narration: l.narration, debit: l.debit ? String(l.debit) : "", credit: l.credit ? String(l.credit) : "" }));
    } else {
      const isReceipt = v.type === "CRV" || v.type === "BRV";
      const locked = v.lines.find((l) => (isReceipt ? l.debit > 0 : l.credit > 0));
      if (locked && acct(locked.account)?.isBank) f.bank = locked.account;
      f.entries = v.lines
        .filter((l) => l !== locked)
        .map((l) => ({ account: l.account, narration: l.narration, amount: String(isReceipt ? l.credit : l.debit) }));
      if (!f.entries.length) f.entries = [{ account: "40101-0001", narration: "", amount: "" }];
    }
    setForm(f); setModal({ mode: "edit", type: v.type, voucher: v });
  }

  const lockedAccount = (type: VType) => (type === "CRV" || type === "CPV" ? CASH : form.bank);
  const entryTotal = form.entries.reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
  const jvDebit = form.jvLines.reduce((s, l) => s + (parseFloat(l.debit) || 0), 0);
  const jvCredit = form.jvLines.reduce((s, l) => s + (parseFloat(l.credit) || 0), 0);
  const jvActive = form.jvLines.filter((l) => (parseFloat(l.debit) || 0) > 0 || (parseFloat(l.credit) || 0) > 0);
  const jvBothSides = form.jvLines.some((l) => (parseFloat(l.debit) || 0) > 0 && (parseFloat(l.credit) || 0) > 0);
  const isJV = modal?.type === "JV";
  const formValid = !!modal && !!form.branch && !!form.date && form.description.trim().length > 0 && (
    isJV
      ? jvDebit === jvCredit && jvDebit > 0 && jvActive.length >= 2 && !jvBothSides
      : entryTotal > 0 && form.entries.length >= 1 && form.entries.every((e) => e.account && (parseFloat(e.amount) || 0) > 0)
  );

  async function saveForm() {
    if (!modal || !formValid || busy) return;
    setBusy(true);
    const type = modal.type;
    let lines: Line[];
    if (type === "JV") {
      lines = jvActive.map((l) => L(l.account, l.narration || acct(l.account)?.name || "", parseFloat(l.debit) || 0, parseFloat(l.credit) || 0));
    } else if (type === "CRV" || type === "BRV") {
      lines = [L(lockedAccount(type), acct(lockedAccount(type))?.name || "", entryTotal),
        ...form.entries.map((e) => L(e.account, e.narration || acct(e.account)?.name || "", 0, parseFloat(e.amount)))];
    } else {
      lines = [...form.entries.map((e) => L(e.account, e.narration || acct(e.account)?.name || "", parseFloat(e.amount))),
        L(lockedAccount(type), acct(lockedAccount(type))?.name || "", 0, entryTotal)];
    }
    const editing = modal.mode === "edit" ? modal.voucher : undefined;
    const v: Voucher = {
      key: editing ? editing.key : `v-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      no: editing ? editing.no : nextNo(type, form.branch, vouchers),
      date: form.date, branch: form.branch, description: form.description.trim(),
      status: editing ? editing.status : "CREATED", lines,
      chequeRef: form.chequeRef || undefined, clearingDate: form.clearingDate || undefined,
      preparedBy: editing ? editing.preparedBy : "Zunair",
      approvedBy: editing?.approvedBy, reversalOf: editing?.reversalOf, reversedBy: editing?.reversedBy,
    };
    const ok = await persistVoucher(v);
    setVouchers((prev) => editing ? prev.map((x) => (x.key === v.key ? v : x)) : [v, ...prev]);
    await addAudit(editing ? "EDIT" : "CREATE", v.no,
      editing
        ? `Before: ${editing.description} · Rs. ${fmt(totalOf(editing))} → After: ${v.description} · Rs. ${fmt(totalOf(v))}`
        : `Created · Rs. ${fmt(totalOf(v))} · ${v.branch}`);
    setBusy(false); setModal(null);
    savedMsg(ok, editing ? `${v.no} updated.` : `${v.no} created.`);
  }

  async function doApprove(v: Voucher) {
    setBusy(true);
    const updated: Voucher = { ...v, status: "APPROVED", approvedBy: currentUser?.name || "Zunair" };
    const ok = await persistVoucher(updated);
    setVouchers((prev) => prev.map((x) => (x.key === v.key ? updated : x)));
    await addAudit("APPROVE", v.no, `CREATED → APPROVED · Rs. ${fmt(totalOf(v))} posted to ledger`);
    setBusy(false); setConfirm(null);
    savedMsg(ok, `${v.no} approved and posted to ledger.`);
  }
  async function doReverse(v: Voucher) {
    setBusy(true);
    const rev: Voucher = {
      key: `v-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: v.type, no: nextNo(v.type, v.branch, vouchers), date: today(), branch: v.branch,
      description: `Reversal of ${v.no} — ${v.description}`, status: "APPROVED",
      lines: v.lines.map((l) => L(l.account, `Reversal: ${l.narration}`, l.credit, l.debit)),
      chequeRef: v.chequeRef, reversalOf: v.no, preparedBy: currentUser?.name || "Zunair", approvedBy: currentUser?.name || "Zunair",
    };
    const updated: Voucher = { ...v, reversedBy: rev.no };
    const ok1 = await persistVoucher(rev);
    const ok2 = await persistVoucher(updated);
    setVouchers((prev) => [rev, ...prev.map((x) => (x.key === v.key ? updated : x))]);
    await addAudit("REVERSE", v.no, `Reversed by ${rev.no} · offsetting Rs. ${fmt(totalOf(v))} posted`);
    setBusy(false); setConfirm(null);
    savedMsg(ok1 && ok2, `Reversal ${rev.no} created for ${v.no}.`);
  }
  async function bulkApprove() {
    const targets = filtered.filter((v) => selected.includes(v.key) && v.status === "CREATED");
    if (!targets.length) { showToast("Select at least one CREATED voucher to approve."); return; }
    setBusy(true);
    let allOk = true;
    for (const v of targets) {
      const updated: Voucher = { ...v, status: "APPROVED", approvedBy: currentUser?.name || "Zunair" };
      if (!(await persistVoucher(updated))) allOk = false;
      setVouchers((prev) => prev.map((x) => (x.key === v.key ? updated : x)));
      await addAudit("APPROVE", v.no, `CREATED → APPROVED (batch) · Rs. ${fmt(totalOf(v))} posted to ledger`);
    }
    setSelected([]); setBusy(false);
    savedMsg(allOk, `${targets.length} voucher(s) approved.`);
  }
  async function bulkUnapprove() {
    const targets = filtered.filter((v) => selected.includes(v.key) && v.status === "APPROVED");
    if (!targets.length) { showToast("Select at least one APPROVED voucher to unapprove."); return; }
    setBusy(true); let allOk = true;
    for (const v of targets) {
      const updated: Voucher = { ...v, status: "CREATED", approvedBy: undefined };
      if (!(await persistVoucher(updated))) allOk = false;
      setVouchers((prev) => prev.map((x) => (x.key === v.key ? updated : x)));
      await addAudit("UNAPPROVE", v.no, `APPROVED → CREATED (batch) · Rs. ${fmt(totalOf(v))} removed from ledger`);
    }
    setSelected([]); setBusy(false);
    savedMsg(allOk, `${targets.length} voucher(s) unapproved.`);
  }


  async function persistAccount(a: Account): Promise<boolean> {
    try {
      const existing = accountRecIds.current[a.code];
      if (existing) await api("records.replace", { collection: "accounts", id: existing, value: a });
      else { const rec = await api("records.create", { collection: "accounts", value: a, idempotency_key: `hb-acct-${a.code}-${Date.now()}` }); accountRecIds.current[a.code] = rec.id; }
      return true;
    } catch { setOffline(true); return false; }
  }
  async function saveAccount() {
    if (!acctForm) return;
    let code = acctForm.code.trim(); const name = acctForm.name.trim();
    if (!name) { showToast("Account name is required."); return; }
    if (!code && acctForm.original) code = acctForm.original;
    if (!code) {
      if (acctForm.parent) {
        const prefix = acctForm.parent.split("-")[0];
        const usedSuffix = accounts.filter((a) => a.code.startsWith(prefix + "-")).map((a) => parseInt(a.code.split("-")[1] || "0", 10)).filter((n) => !isNaN(n));
        code = `${prefix}-${String((usedSuffix.length ? Math.max(...usedSuffix) : 0) + 1).padStart(4, "0")}`;
      } else {
        const prefixes = accounts.filter((a) => a.type === acctForm.type).map((a) => parseInt(a.code.split("-")[0], 10)).filter((n) => !isNaN(n));
        const base = { Asset: 30101, Liability: 20101, Equity: 10101, Income: 40101, Expense: 70101 }[acctForm.type] || 70101;
        code = `${(prefixes.length ? Math.max(...prefixes) : base - 1) + 1}-0001`;
      }
    }
    const dup = accounts.find((a) => a.code === code && a.code !== acctForm.original);
    if (dup) { showToast(`Code ${code} already exists (${dup.name}).`); return; }
    if (acctForm.parent === code) { showToast("Account cannot be under itself."); return; }
    const used = acctForm.original ? vouchers.some((v) => v.lines.some((l) => l.account === acctForm.original)) : false;
    if (acctForm.original && code !== acctForm.original && used) { showToast("Code cannot change: vouchers already posted on this account. Rename/move is allowed."); return; }
    const parentAcct = acctForm.parent ? acct(acctForm.parent) : undefined;
    const prev = acctForm.original ? acct(acctForm.original) : undefined;
    const updated: Account = { ...prev, code, name, type: parentAcct ? parentAcct.type : acctForm.type, parent: acctForm.parent || undefined, isHead: acctForm.isHead || undefined, isBank: acctForm.isBank || undefined, active: prev?.active };
    if (prev?.isCash) updated.isCash = true;
    if (code === CASH || code === ABL) { updated.isHead = undefined; }
    const ok = await persistAccount(updated);
    let list = acctForm.original ? accounts.map((a) => a.code === acctForm.original ? updated : (a.parent === acctForm.original && code !== acctForm.original ? { ...a, parent: code } : a)) : [...accounts, updated];
    if (acctForm.original && code !== acctForm.original) {
      for (const child of list.filter((a) => a.parent === code)) await persistAccount(child);
      const old = { ...prev!, active: false }; await persistAccount(old);
    }
    list = [...list].sort((x, y) => x.code.localeCompare(y.code));
    setAccounts(list); setAcctForm(null);
    await addAudit("ACCOUNT", code, `${acctForm.original ? "Edited" : "Created"} account ${code} ${name}${parentAcct ? ` under ${parentAcct.name}` : ""}`);
    savedMsg(ok, `Account ${code} saved.`);
  }
  async function deleteAccount(a: Account) {
    if (a.code === CASH || a.code === ABL) { showToast("Cash/Bank locked accounts cannot be deleted."); return; }
    if (accounts.some((x) => x.parent === a.code && x.active !== false)) { showToast("Move/delete its sub-accounts first."); return; }
    const used = vouchers.some((v) => v.lines.some((l) => l.account === a.code));
    const updated = { ...a, active: false };
    const ok = await persistAccount(updated);
    setAccounts(accounts.map((x) => x.code === a.code ? updated : x));
    await addAudit("ACCOUNT", a.code, `Deleted (deactivated) account ${a.code} ${a.name}${used ? " — history kept" : ""}`);
    savedMsg(ok, used ? "Account deactivated. Old vouchers/ledger history kept." : "Account deleted.");
  }
  async function reactivateAccount(a: Account) {
    const updated = { ...a, active: true }; await persistAccount(updated);
    setAccounts(accounts.map((x) => x.code === a.code ? updated : x)); showToast(`Account ${a.code} reactivated.`);
  }
  async function saveSettings(next: UiSettings) {
    setSettings(next); try { localStorage.setItem("hb-ui-settings", JSON.stringify(next)); } catch {}
    try {
      if (settingsRecId.current) await api("records.replace", { collection: "settings", id: settingsRecId.current, value: next });
      else { const rec = await api("records.create", { collection: "settings", value: next, idempotency_key: "hb-settings-main" }); settingsRecId.current = rec.id; }
      showToast("User Interface Settings saved for all users.");
    } catch { showToast("Settings applied here, but saving to database failed."); }
  }
  async function persistUser(u: AppUser): Promise<boolean> {
    try {
      const existing = userRecIds.current[u.key];
      if (existing) await api("records.replace", { collection: "users", id: existing, value: u });
      else {
        const rec = await api("records.create", { collection: "users", value: u, idempotency_key: `hb-user-${u.key}` });
        userRecIds.current[u.key] = rec.id;
      }
      return true;
    } catch { return false; }
  }
  async function doLogin(e: any) {
    e.preventDefault();
    try {
      const { user } = await api("auth.login", { username: loginForm.username.trim(), password: loginForm.password });
      setLoginError(""); setCurrentUser(user);
      if (user.mustChangePassword) window.history.replaceState(null, "", "#/change-password");
      setLoginForm({ username: "", password: "" });
      if (!user.mustChangePassword) await loadData();
    } catch (err: any) {
      setLoginError(err?.message || "Invalid username or password.");
    }
  }
  function doLogout() {
    api("auth.logout", {}).catch(() => {});
    setCurrentUser(null); setModule("Dashboard");
  }
  async function changeMyPassword() {
    if (!currentUser) return;
    if (pwForm.next.length < 6) { showToast("New password must be at least 6 characters."); return; }
    if (pwForm.next === pwForm.current) { showToast("New password cannot be the same as the temporary/current password."); return; }
    if (pwForm.next !== pwForm.confirm) { showToast("New password and confirm password do not match."); return; }
    try {
      const { user } = await api("auth.changePassword", { current: pwForm.current, next: pwForm.next });
      if (window.location.hash === "#/change-password") window.history.replaceState(null, "", window.location.pathname);
      setUsers((prev) => prev.map((u) => u.key === user.key ? user : u));
      setCurrentUser(user); setPwForm({ current: "", next: "", confirm: "" });
      await loadData();
      await addAudit("PASSWORD_CHANGED", "—", `PASSWORD_CHANGED for ${user.name} (${user.username})`);
      showToast("Password changed successfully.");
    } catch (err: any) { showToast(err?.message || "Could not change password."); }
  }
  function adminResetPassword(u: AppUser) { setResetUser(u); setResetPw({ next: "", confirm: "" }); }
  async function submitAdminResetPassword() {
    if (!resetUser) return;
    const u = resetUser; const np = resetPw.next;
    if (np.length < 6) { showToast("Password must be at least 6 characters."); return; }
    if (np !== resetPw.confirm) { showToast("New password and confirm password do not match."); return; }
    const updated = { ...u, password: np, mustChangePassword: true };
    await persistUser(updated);
    setUsers((prev) => prev.map((x) => x.key === u.key ? { ...updated, password: "" } : x));
    if (currentUser?.key === u.key) setCurrentUser({ ...updated, password: "" });
    await addAudit("USER", "—", `Password reset for ${u.name} by ${currentUser?.name || "Admin"}`);
    setResetUser(null); setResetPw({ next: "", confirm: "" });
    showToast(`Temporary password set for ${u.name}. They must change it on next login.`);
  }
  async function toggleUserStatus(u: AppUser) {
    if (u.key === "master-u1") { showToast("Main admin cannot be deactivated."); return; }
    const updated = { ...u, status: u.status === "Active" ? "Inactive" : "Active" };
    await persistUser(updated);
    setUsers((prev) => prev.map((x) => x.key === u.key ? updated : x));
    showToast(`${u.name} is now ${updated.status}.`);
  }
  async function addUser() {
    if (!newUser.name.trim() || !newUser.username.trim() || newUser.password.length < 6 || busy) return;
    if (users.some((u) => u.username.toLowerCase() === newUser.username.trim().toLowerCase())) {
      showToast("Username already exists. Choose another."); return;
    }
    setBusy(true);
    const u: AppUser = { key: `u-${Date.now()}`, name: newUser.name.trim(), username: newUser.username.trim().toLowerCase(), password: newUser.password, mustChangePassword: true, role: newUser.role, branch: newUser.branch, status: "Active" };
    let ok = false;
    if (!offline) {
      try {
        const rec = await api("records.create", { collection: "users", value: u, idempotency_key: `hb-user-${u.key}` });
        userRecIds.current[u.key] = rec.id; ok = true;
      } catch { setOffline(true); }
    }
    setUsers((prev) => [...prev, { ...u, password: "" }]);
    await addAudit("USER", "—", `User added: ${u.name} (${u.role}, ${u.branch})`);
    setNewUser({ name: "", username: "", password: "", role: "Accountant", branch: "Kasur Branch" });
    setBusy(false);
    savedMsg(ok, `User ${u.name} added.`);
  }

  /* ---------------- shared bits ---------------- */
  const badge = (s: Status) => (
    <span className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold"
      style={{ background: "#e5e7eb", color: "#374151" }}>
      {s}
    </span>
  );
  const heading = !currentUser ? "Login"
    : module === "Dashboard" ? "Dashboard"
     : module === "Security" ? "Security" : module === "UI Settings" ? "User Interface Settings"
    : "Accounting & Finance";

  function renderDashboard() {
    const recent = [...vouchers].sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no)).slice(0, 6);
    const byType = VTYPES.map((t) => ({
      t, total: approved.filter((v) => v.type === t && inRange(v)).reduce((s, v) => s + totalOf(v), 0),
    }));
    const maxBar = Math.max(1, ...byType.map((x) => x.total));
    const pending = vouchers.filter((v) => v.status === "CREATED").length;
    const kpis = [
      { label: "Cash Balance", value: `Rs. ${fmt(balanceOf(CASH))}`, sub: "Cash in Hand", badge: "Live", icon: <Wallet size={20} />, bg: "linear-gradient(135deg,#22c55e,#059669)" },
      { label: "Bank Balance", value: `Rs. ${fmt(bankBalance)}`, sub: "All bank accounts", badge: "Live", icon: <Landmark size={20} />, bg: "linear-gradient(135deg,#a855f7,#7c3aed)" },
      { label: "Receipts", value: `Rs. ${fmt(receipts)}`, sub: "Approved, this year", badge: "CRV + BRV", icon: <Plus size={20} />, bg: "linear-gradient(135deg,#3b82f6,#2563eb)" },
      { label: "Payments", value: `Rs. ${fmt(payments)}`, sub: "Approved, this year", badge: "CPV + BPV", icon: <Undo2 size={20} />, bg: "linear-gradient(135deg,#fb923c,#ea580c)" },
      { label: "Total Vouchers", value: String(vouchers.length), sub: `${approved.length} approved`, badge: "All types", icon: <FileText size={20} />, bg: "linear-gradient(135deg,#06b6d4,#0284c7)" },
    ];
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-extrabold text-gray-900">Dashboard Overview</h2>
          <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">Live data</span>
          <button className="btn btn-ghost btn-sm ml-auto" onClick={loadData}><RefreshCw size={14} /> Refresh</button>
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-xl px-3 py-2 text-white shadow" style={{ background: settings.cardScheme === "Custom" ? (settings.cardSolid ? settings.cardColors[kpis.indexOf(k)] : `linear-gradient(135deg, ${settings.cardColors[kpis.indexOf(k)]}, ${settings.cardColors[kpis.indexOf(k)]}cc)`) : (CARD_SCHEMES[settings.cardScheme] || CARD_SCHEMES.Current)[kpis.indexOf(k)], fontFamily: "Calibri, Arial, sans-serif", color: settings.cardScheme === "Pastel" ? "#111827" : settings.cardText }}>
              <div className="text-[14px] font-bold">{k.label}</div>
              <div className="break-words text-center text-[20px] font-bold leading-tight">{k.value}</div>
            </div>
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-5">
          <section className="card p-4 lg:col-span-2">
            <h2 className="mb-3 font-bold">Approved value by voucher type</h2>
            <div className="space-y-3">
              {byType.map(({ t, total }) => (
                <div key={t}>
                  <div className="flex justify-between text-sm"><span className="font-semibold">{t} · {TYPE_LABEL[t]}</span>
                    <span className="mono">Rs. {fmt(total)}</span></div>
                  <div className="mt-1 h-2.5 rounded-full bg-[var(--surface2)]">
                    <div className="h-2.5 rounded-full" style={{ width: `${(total / maxBar) * 100}%`, background: "var(--primary)" }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="card lg:col-span-3 overflow-x-auto">
            <h2 className="p-4 pb-2 font-bold">Recent vouchers</h2>
            <table className="w-full min-w-[520px]">
              <thead><tr><th className="th">Date</th><th className="th">Voucher No</th><th className="th">Branch</th><th className="th">Status</th><th className="th num">Total Amount</th></tr></thead>
              <tbody>
                {recent.map((v) => (
                  <tr key={v.key} className="rowline">
                    <td className="td mono">{v.date}</td><td className="td mono font-semibold">{v.no}</td>
                    <td className="td">{v.branch}</td><td className="td">{badge(v.status)}</td>
                    <td className="td mono num">{fmt(totalOf(v))}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr className="rowline"><td className="td py-8 text-center text-[var(--muted)]" colSpan={5}>
                    No vouchers yet — click + New Entry to enter your first voucher.
                    <div className="mt-3">
                      <button className="btn btn-primary btn-sm"
                        onClick={() => { setModule("Accounting"); setAcctTab("Vouchers"); openCreate(); }}>
                        <Plus size={14} /> New Entry
                      </button>
                    </div>
                  </td></tr>
                )}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    );
  }

  function renderVouchers() {
    const accountCol = vType === "JV" ? "Accounts" : (vType === "CRV" || vType === "BRV") ? "Credit Account(s)" : "Debit Account(s)";
    const accountNames = (v: Voucher) => {
      const lines = vType === "JV" ? v.lines
        : (vType === "CRV" || vType === "BRV") ? v.lines.filter((l) => l.credit > 0)
        : v.lines.filter((l) => l.debit > 0);
      return lines.map((l) => acct(l.account)?.name || l.account).join(", ");
    };
    const allChecked = filtered.length > 0 && filtered.every((v) => selected.includes(v.key));

    return (
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-[15px] text-gray-600">Manage your Companies,Branches and Departments</p>
          <div className="pillbar grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" role="tablist" aria-label="Voucher types">
            {VTYPES.map((t) => (
              <button key={t} role="tab" aria-selected={vType === t}
                className={vType === t ? "pilltab pilltab-active" : "pilltab pilltab-blue"}
                onClick={() => { setVType(t); setSelected([]); }}>
                <CreditCard size={16} /> {TYPE_LABEL[t]}
              </button>
            ))}
          </div>
        </div>

        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="text-[26px] font-bold text-gray-900">{TYPE_LABEL[vType]} Vouchers</h2>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <select id="status-filter" aria-label="Status" className="inp w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option>All Status</option><option>Created</option><option>Approved</option>
              </select>
              {filtered.some((v) => selected.includes(v.key) && v.status === "CREATED") && (
                <button className="btn text-white" style={{ background: "#16a34a" }} disabled={busy} onClick={bulkApprove}>
                  Approve ({filtered.filter((v) => selected.includes(v.key) && v.status === "CREATED").length})
                </button>
              )}
              {filtered.some((v) => selected.includes(v.key) && v.status === "APPROVED") && (
                <button className="btn text-white" style={{ background: "#7c3aed" }} disabled={busy} onClick={bulkUnapprove}>
                  UnApprove ({filtered.filter((v) => selected.includes(v.key) && v.status === "APPROVED").length})
                </button>
              )}
              <button className="btn text-white" style={{ background: "linear-gradient(135deg,#34d399,#059669 60%,#0d9488)", boxShadow: "0 12px 26px -10px rgba(5,150,105,.85)" }} onClick={openCreate}><Plus size={16} /> New Entry</button>
            </div>
          </div>
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-3 text-gray-400" />
            <input id="voucher-search" className="inp pl-9" placeholder="Search journal entries..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="lbl" htmlFor="f-from">From *</label>
              <input id="f-from" type="date" className="inp" value={fFrom} onChange={(e) => setFFrom(e.target.value)} />
            </div>
            <div>
              <label className="lbl" htmlFor="f-to">To *</label>
              <input id="f-to" type="date" className="inp" value={fTo} onChange={(e) => setFTo(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={() => { setAFrom(fFrom); setATo(fTo); showToast("Date filter applied."); }}>Apply Filter</button>
            <button className="btn btn-ghost" onClick={() => { setFFrom(""); setFTo(""); setAFrom(""); setATo(""); showToast("Dates cleared."); }}>Clear Dates</button>
          </div>
        </section>

        <section className="card overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead><tr>
              <th className="th"><input type="checkbox" aria-label="Select all vouchers" checked={allChecked}
                onChange={(e) => setSelected(e.target.checked ? filtered.map((v) => v.key) : [])} /></th>
              <th className="th">Date</th><th className="th">Voucher No</th>
              <th className="th">Status</th><th className="th">{accountCol}</th><th className="th">Description</th>
              <th className="th num">Total Amount</th><th className="th">Actions</th>
            </tr></thead>
            <tbody>
              {filtered.map((v) => (
                <tr key={v.key} className="rowline">
                  <td className="td"><input type="checkbox" aria-label={`Select ${v.no}`}
                    checked={selected.includes(v.key)}
                    onChange={(e) => setSelected(e.target.checked ? [...selected, v.key] : selected.filter((k) => k !== v.key))} /></td>
                  <td className="td mono whitespace-nowrap">{fmtDate(v.date)}</td>
                  <td className="td mono font-semibold whitespace-nowrap">{v.no}
                    {v.reversalOf && <div className="text-[11px] font-normal text-[var(--muted)]">reverses {v.reversalOf}</div>}
                    {v.reversedBy && <div className="text-[11px] font-normal text-[var(--muted)]">reversed by {v.reversedBy}</div>}
                  </td>
                  <td className="td">{badge(v.status)}</td>
                  <td className="td [overflow-wrap:anywhere]">{accountNames(v)}</td>
                  <td className="td [overflow-wrap:anywhere]">{v.description}</td>
                  <td className="td mono num whitespace-nowrap">{fmt(totalOf(v))}</td>
                  <td className="td">
                    <div className="flex flex-wrap gap-1">
                      {v.status === "CREATED" && (
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(v)}><Pencil size={15} /></button>
                      )}
                      <button className="btn btn-sm text-white" style={{ background: "#334155" }} title="View" onClick={() => setModal({ mode: "view", type: v.type, voucher: v })}><Eye size={15} /></button>
                      <button className="btn btn-sm text-white" style={{ background: "#2563eb" }} title="Print" onClick={() => printVoucher(v)}><Printer size={15} /></button>
                      
                      {v.status === "APPROVED" && !v.reversedBy && !v.reversalOf && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setConfirm({ kind: "reverse", voucher: v })}><Undo2 size={15} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr className="rowline"><td className="td py-8 text-center text-[var(--muted)]" colSpan={8}>
                  {vouchers.length === 0
                    ? "No vouchers yet — click + New Entry to enter your first voucher."
                    : `No ${TYPE_LABEL[vType]} vouchers match the current filters.`}
                </td></tr>
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot><tr style={{ borderTop: "2px solid var(--line)", background: "var(--surface2)" }}>
                <td className="td font-bold" colSpan={6}>Total Amount:</td>
                <td className="td mono num font-bold">{fmt(filtered.reduce((s, v) => s + totalOf(v), 0))}</td>
                <td className="td" />
              </tr></tfoot>
            )}
          </table>
        </section>
      </div>
    );
  }

  function renderLedger() {
    void ledgerTick;
    const dFmt = (d: string) => { const x = new Date(d + "T00:00:00"); const m = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][x.getMonth()]; return `${String(x.getDate()).padStart(2,"0")}-${m}-${x.getFullYear()}`; };
    const balFmt = (n: number) => `${fmt(Math.abs(n))} ${n >= 0 ? "DR" : "CR"}`;
    const entries = approved
      .filter((v) => v.date >= ledgerFrom && v.date <= ledgerTo)
      .flatMap((v) => v.lines.filter((l) => l.account === ledgerAccount).map((l) => ({ v, l })))
      .sort((a, b) => a.v.date.localeCompare(b.v.date) || a.v.no.localeCompare(b.v.no));
    let running = approved.filter((v) => v.date < ledgerFrom)
      .reduce((s, v) => s + v.lines.filter((l) => l.account === ledgerAccount).reduce((x, l) => x + l.debit - l.credit, 0), 0);
    const opening = running;
    const allRows = entries.map(({ v, l }) => { running += l.debit - l.credit; return { v, l, bal: running }; });
    const q = ledgerSearch.trim().toLowerCase();
    const rows = allRows.filter(({ v, l }) => !q || `${v.no} ${v.type} ${ledgerAccount} ${l.narration} ${v.description}`.toLowerCase().includes(q));
    const totD = entries.reduce((s, e) => s + e.l.debit, 0);
    const totC = entries.reduce((s, e) => s + e.l.credit, 0);
    const acctName = acct(ledgerAccount)?.name || ledgerAccount;
    const exportLedger = () => {
      const head = ["Date","Voucher Type","Voucher No","Description","Debit","Credit","Balance"];
      const data = [[dFmt(ledgerFrom),"Opening Balance","OPENING","Opening Balance Entry","-","-",balFmt(opening)],
        ...allRows.map(({v,l,bal})=>[dFmt(v.date),v.type,v.no,`${l.narration} ${v.description}`.trim(),String(l.debit),String(l.credit),balFmt(bal)])];
      const html = `<html><head><meta charset="utf-8"></head><body><h2 style="text-align:center">Hash Feed Mills (Pvt) Ltd</h2><h3 style="text-align:center">Account Ledger</h3><p>Account: ${acctName} (${ledgerAccount}) &nbsp; Date Range: ${dFmt(ledgerFrom)} to ${dFmt(ledgerTo)}</p><table border="1" style="border-collapse:collapse;font-family:Calibri"><tr>${head.map((h)=>`<th>${h}</th>`).join("")}</tr>${data.map((r)=>`<tr>${r.map((c)=>`<td>${c}</td>`).join("")}</tr>`).join("")}</table><p>Debit: ${fmt(totD)} &nbsp; Credit: ${fmt(totC)} &nbsp; Balance: ${balFmt(running)}</p></body></html>`;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff"+html],{type:"application/vnd.ms-excel"}));
      a.download = `Ledger_${ledgerAccount}_${ledgerTo}.xls`; a.click(); URL.revokeObjectURL(a.href);
    };
    const printLedger = () => {
      const el = document.getElementById("ledger-print-area"); if (!el) return;
      const w = window.open("","_blank"); if (!w) return;
      w.document.write(`<html><head><title>Account Ledger</title><style>body{font-family:Calibri,Arial,sans-serif;color:#111;padding:20px}h1{font-size:18px;text-align:center;margin:0}h2{font-size:15px;text-align:center;margin:4px 0 12px}.meta{display:flex;justify-content:space-between;margin-bottom:8px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #000;padding:4px 6px;font-size:11px;text-align:left}.num{text-align:right}@page{size:A4;margin:10mm}</style></head><body><h1>Hash Feed Mills (Pvt) Ltd</h1><h2>Account Ledger</h2><div class="meta"><span>Account: ${acctName} (${ledgerAccount})</span><span>Date Range: ${dFmt(ledgerFrom)} to ${dFmt(ledgerTo)}</span></div>${el.innerHTML}<script>window.onload=()=>window.print()<\/script></body></html>`);
      w.document.close();
    };
    return (
      <div className="space-y-4">
        <section className="card p-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold">Accounts Ledger</h2>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <div className="relative" style={{ width: 300 }}>
                <button type="button" className="inp w-full text-left font-semibold" style={{ background: "var(--surface2)" }}
                  onClick={() => { setLedgerAcctText(""); setLedgerAcctOpen(!ledgerAcctOpen); }}>
                  {acctName} ({ledgerAccount}) ▾
                </button>
                {ledgerAcctOpen && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border bg-white shadow-xl" style={{ borderColor: "var(--line)" }}>
                    <div className="p-2">
                      <input autoFocus className="inp w-full" placeholder="Search account name / code..."
                        value={ledgerAcctText} onChange={(e) => setLedgerAcctText(e.target.value)} />
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {accounts.filter((a) => !a.isHead && a.active !== false)
                        .filter((a) => !ledgerAcctText.trim() || `${a.code} ${a.name}`.toLowerCase().includes(ledgerAcctText.trim().toLowerCase()))
                        .slice(0, 100)
                        .map((a) => (
                          <button key={a.code} type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-blue-50"
                            onClick={() => { setLedgerAccount(a.code); setLedgerAcctText(""); setLedgerAcctOpen(false); }}>
                            {a.code} - {a.name}
                          </button>
                        ))}
                      {accounts.filter((a) => !a.isHead && a.active !== false && `${a.code} ${a.name}`.toLowerCase().includes(ledgerAcctText.trim().toLowerCase())).length === 0 && (
                        <div className="px-3 py-2 text-sm text-[var(--muted)]">No account found</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <input type="date" className="inp" style={{ width: 160 }} value={ledgerFrom} onChange={(e) => setLedgerFrom(e.target.value)} />
              <input type="date" className="inp" style={{ width: 160 }} value={ledgerTo} onChange={(e) => setLedgerTo(e.target.value)} />
              <button className="btn btn-primary" onClick={() => setLedgerTick(ledgerTick + 1)}>Load</button>
              <button className="btn" style={{ background: "#16a34a", color: "#fff" }} onClick={exportLedger}>Export</button>
              <button className="btn" onClick={printLedger}>Print</button>
            </div>
          </div>
          <input className="inp mt-3" placeholder="Search by Voucher No, Type, Account Code..." value={ledgerSearch} onChange={(e) => setLedgerSearch(e.target.value)} />
          <div id="ledger-print-area" className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[820px]" style={{ fontFamily: "Calibri, Arial, sans-serif" }}>
              <thead><tr><th className="th">Date</th><th className="th">Voucher Type</th><th className="th">Voucher No</th><th className="th">Description</th>
                <th className="th num">Debit</th><th className="th num">Credit</th><th className="th num">Balance</th></tr></thead>
              <tbody>
                <tr className="rowline"><td className="td mono">{dFmt(ledgerFrom)}</td><td className="td">Opening Balance</td>
                  <td className="td mono">OPENING</td><td className="td">Opening Balance Entry</td>
                  <td className="td mono num">-</td><td className="td mono num">-</td>
                  <td className="td mono num font-semibold">{balFmt(opening)}</td></tr>
                {rows.map(({ v, l, bal }, i) => (
                  <tr key={i} className="rowline">
                    <td className="td mono">{dFmt(v.date)}</td><td className="td">{v.type}</td>
                    <td className="td mono font-semibold">{v.no}</td>
                    <td className="td [overflow-wrap:anywhere]">{l.narration} {v.description}</td>
                    <td className="td mono num">{fmt(l.debit)}</td>
                    <td className="td mono num">{fmt(l.credit)}</td>
                    <td className="td mono num">{balFmt(bal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end gap-6 pt-3 text-sm font-semibold">
              <span>Debit: {fmt(totD)}</span><span>Credit: {fmt(totC)}</span><span>Balance: {balFmt(running)}</span>
            </div>
          </div>
        </section>
      </div>
    );
  }

  function renderChartOfAccounts() {
    const isAdmin = currentUser?.role === "Admin";
    const q = coaSearch.trim().toLowerCase();
    const depth = (a: Account): number => { let d = 0, cur = a; const seen = new Set<string>(); while (cur.parent && !seen.has(cur.parent)) { seen.add(cur.parent); const par = acct(cur.parent); if (!par) break; d++; cur = par; } return d; };
    const ordered: Account[] = [];
    const walk = (parent?: string) => { accounts.filter((a) => (a.parent || undefined) === parent).sort((x, y) => x.code.localeCompare(y.code)).forEach((a) => { ordered.push(a); walk(a.code); }); };
    walk(undefined);
    accounts.forEach((a) => { if (!ordered.includes(a)) ordered.push(a); });
    const shown = ordered.filter((a) => a.active !== false).filter((a) => !q || `${a.code} ${a.name} ${a.type}`.toLowerCase().includes(q));
    return (
      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div><h2 className="text-[26px] font-bold text-gray-900">Chart of Accounts</h2>
          <p className="text-sm text-gray-500">{isAdmin ? "Admin can add heads/sub-accounts, edit, rename, change code (if unused), move under another head, delete." : "View only. Only Admin can change accounts."}</p></div>
          {isAdmin && <button className="btn ml-auto text-white" style={{ background: "linear-gradient(135deg,#34d399,#059669 60%,#0d9488)" }}
            onClick={() => setAcctForm({ code: "", name: "", type: "Expense", parent: "", isHead: false, isBank: false })}>+ New Account</button>}
        </div>
        <input className="inp mb-4" placeholder="Search code, account name, type..." value={coaSearch} onChange={(e) => setCoaSearch(e.target.value)} />
        <div className="overflow-x-auto"><table className="w-full min-w-[820px]">
          <thead><tr><th className="th">Code</th><th className="th" style={{ border: "1px solid #000", textAlign: "center" }}>Account Name</th><th className="th" style={{ border: "1px solid #000", textAlign: "center" }}>Type</th><th className="th">Under Head / Sub-Head</th><th className="th num">Balance</th><th className="th">Status</th>{isAdmin && <th className="th">Actions</th>}</tr></thead>
          <tbody>{shown.map((a) => (
            <tr key={a.code} className="rowline" style={a.active === false ? { opacity: 0.45 } : undefined}>
              <td className="td mono whitespace-nowrap">{a.code}</td>
              <td className="td" style={{ paddingLeft: 12 + depth(a) * 26 }}><span className={a.isHead ? "font-extrabold" : "font-medium"}>{depth(a) > 0 ? "↳ " : ""}{a.name}</span>{a.isHead && <span className="ml-2 rounded bg-indigo-100 px-1.5 py-0.5 text-[11px] font-bold text-indigo-700">HEAD</span>}{a.isBank && <span className="ml-2 rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-bold text-sky-700">BANK</span>}{a.isCash && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">CASH</span>}</td>
              <td className="td">{a.type}</td>
              <td className="td">{a.parent ? acctLabel(a.parent) : "—"}</td>
              <td className="td mono num">{a.isHead ? "—" : fmt(balanceOf(a.code))}</td>
              <td className="td">{a.active === false ? "Deleted" : "Active"}</td>
              {isAdmin && <td className="td"><div className="flex flex-wrap gap-1">
                <button className="btn btn-ghost btn-sm" onClick={() => setAcctForm({ original: a.code, code: a.code, name: a.name, type: a.type, parent: a.parent || "", isHead: !!a.isHead, isBank: !!a.isBank })}>Edit</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setAcctForm({ code: "", name: "", type: a.type, parent: a.code, isHead: false, isBank: false })}>+ Sub</button>
                {a.active === false
                  ? <button className="btn btn-ghost btn-sm" onClick={() => reactivateAccount(a)}>Reactivate</button>
                  : <button className="btn btn-ghost btn-sm" style={{ color: "#dc2626" }} onClick={() => deleteAccount(a)}>Delete</button>}
              </div></td>}
            </tr>))}
            {shown.length === 0 && <tr className="rowline"><td className="td py-8 text-center text-[var(--muted)]" colSpan={7}>No accounts match search.</td></tr>}
          </tbody></table></div>
      </section>
    );
  }

  function renderReports() {
    const balances = ACCOUNTS.map((a) => ({ a, bal: balanceOf(a.code) })).filter((x) => x.bal !== 0);
    const tbD = balances.filter((x) => x.bal > 0).reduce((s, x) => s + x.bal, 0);
    const tbC = balances.filter((x) => x.bal < 0).reduce((s, x) => s - x.bal, 0);
    const plBal = (code: string) => approved.filter(inRange)
      .reduce((s, v) => s + v.lines.filter((l) => l.account === code).reduce((x, l) => x + l.debit - l.credit, 0), 0);
    const income = ACCOUNTS.filter((a) => a.type === "Income").map((a) => ({ a, amt: -plBal(a.code) })).filter((x) => x.amt !== 0);
    const expenses = ACCOUNTS.filter((a) => a.type === "Expense").map((a) => ({ a, amt: plBal(a.code) })).filter((x) => x.amt !== 0);
    const totIncome = income.reduce((s, x) => s + x.amt, 0);
    const totExp = expenses.reduce((s, x) => s + x.amt, 0);
    const netProfitAllTime = -ACCOUNTS.filter((a) => a.type === "Income" || a.type === "Expense")
      .reduce((s, a) => s + balanceOf(a.code), 0);
    const assets = balances.filter((x) => x.a.type === "Asset");
    const liabs = balances.filter((x) => x.a.type === "Liability");
    const equity = balances.filter((x) => x.a.type === "Equity");
    const totAssets = assets.reduce((s, x) => s + x.bal, 0);
    const totLE = liabs.reduce((s, x) => s - x.bal, 0) + equity.reduce((s, x) => s - x.bal, 0) + netProfitAllTime;


    const fmtR = (n: number) => n === 0 ? "-" : Math.round(Math.abs(n)).toLocaleString("en-US");
    const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    const dTo = new Date(gTo + "T00:00:00"); const dFrom = new Date(gFrom + "T00:00:00");
    const sheetSubtitle = reportTab === "Profit & Loss"
      ? (dFrom.getMonth() === dTo.getMonth() && dFrom.getFullYear() === dTo.getFullYear() ? `${monthNames[dTo.getMonth()]} ${dTo.getFullYear()}` : `${gFrom} to ${gTo}`)
      : reportTab === "Balance Sheet" ? "All Transactions"
      : `As of ${monthNames[dTo.getMonth()]} ${dTo.getDate()}, ${dTo.getFullYear()}`;
    const colDate = reportTab === "Profit & Loss"
      ? `${monthNames[dTo.getMonth()].slice(0,3)} ${String(dTo.getFullYear()).slice(2)}`
      : `${monthNames[dTo.getMonth()].slice(0,3)} ${dTo.getDate()}, ${String(dTo.getFullYear()).slice(2)}`;
    type QRow = { label: string; amt?: number; level: number; bold?: boolean; total?: boolean };
    const childrenOf = (code: string) => ACCOUNTS.filter((x) => x.parent === code && x.active !== false).sort((x, y) => Number(!!y.isHead) - Number(!!x.isHead) || x.code.localeCompare(y.code));
    const treeRows = (rootCode: string, amtFn: (code: string) => number, level = 0): QRow[] => {
      const root = ACCOUNTS.find((x) => x.code === rootCode); if (!root) return [];
      const kids = childrenOf(rootCode);
      if (!kids.length) { const v = amtFn(rootCode); return hideZero && v === 0 ? [] : [{ label: root.name, amt: v, level }]; }
      const rows: QRow[] = [{ label: root.name, level, bold: true }];
      let total = 0;
      for (const k of kids) { const kr = treeRows(k.code, amtFn, level + 1); rows.push(...kr); }
      total = ACCOUNTS.filter((x) => !x.isHead).reduce((t, x) => {
        let cur: typeof x | undefined = x; let under = false;
        while (cur) { if (cur.code === rootCode) { under = true; break; } cur = ACCOUNTS.find((y) => y.code === cur?.parent); }
        return under ? t + amtFn(x.code) : t;
      }, 0);
      if (hideZero && total === 0) return [];
      rows.push({ label: `Total ${root.name}`, amt: total, level, bold: true, total: true });
      return rows;
    };
    const plAmt = (code: string) => { const a = ACCOUNTS.find((x) => x.code === code); return a?.type === "Income" ? -plBal(code) : plBal(code); };
    const bsAmt = (code: string) => { const a = ACCOUNTS.find((x) => x.code === code); return a?.type === "Asset" ? balanceOf(code) : -balanceOf(code); };
    const qbRows = (): QRow[] => {
      if (reportTab === "Profit & Loss") {
        const cogs = treeRows("70101-0000", plAmt, 0);
        const cogsTotal = cogs.length ? (cogs[cogs.length - 1].amt || 0) : 0;
        return [
          ...treeRows("40100-0000", plAmt, 0),
          { label: "Cost of Goods Sold", level: 0, bold: true },
          ...cogs.slice(1),
          { label: "Gross Profit", amt: totIncome - cogsTotal, level: 0, bold: true, total: true },
          { label: "Expense", level: 0, bold: true },
          ...treeRows("70200-0000", plAmt, 1),
          { label: "Total Expense", amt: totExp - cogsTotal, level: 0, bold: true, total: true },
          { label: "Net Income", amt: totIncome - totExp, level: 0, bold: true, total: true },
        ];
      }
      const liabRows = ACCOUNTS.filter((a) => a.type === "Liability" && !a.parent).flatMap((a) => treeRows(a.code, bsAmt, 2));
      const eqRows = ACCOUNTS.filter((a) => a.type === "Equity" && !a.parent).flatMap((a) => treeRows(a.code, bsAmt, 2));
      const totLiab = liabs.reduce((t, x) => t - x.bal, 0);
      const totEq = equity.reduce((t, x) => t - x.bal, 0) + netProfitAllTime;
      return [
        ...treeRows("50000-0000", bsAmt, 0),
        { label: "TOTAL ASSETS", amt: totAssets, level: 0, bold: true, total: true },
        { label: "LIABILITIES & EQUITY", level: 0, bold: true },
        { label: "Liabilities", level: 1, bold: true },
        { label: "Current Liabilities", level: 2, bold: true },
        ...liabRows,
        { label: "Total Current Liabilities", amt: totLiab, level: 2, bold: true, total: true },
        { label: "Total Liabilities", amt: totLiab, level: 1, bold: true, total: true },
        { label: "Equity", level: 1, bold: true },
        ...eqRows,
        { label: "Net Income", amt: netProfitAllTime, level: 2 },
        { label: "Total Equity", amt: totEq, level: 1, bold: true, total: true },
        { label: "TOTAL LIABILITIES & EQUITY", amt: totLE, level: 0, bold: true, total: true },
        { label: "Difference :", amt: totAssets - totLE, level: 0, bold: true, total: true },
      ];
    };
    const qbTable = (rows: QRow[]) => (
      <table className="w-full" style={{ fontFamily: "Calibri, Arial, sans-serif", borderCollapse: "collapse" }}>
        <thead><tr><th className="th" style={{ border: "1px solid #000", textAlign: "center" }}>Account Name</th><th className="th num" style={{ border: "1px solid #000", textAlign: "center" }}>{colDate}</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={r.total ? { borderTop: "1px solid #9ca3af" } : undefined}>
              <td className="td" style={{ paddingLeft: 12 + r.level * 24, fontWeight: r.bold ? 700 : 400, border: "1px solid #000", background: (r.label === "Net Income" || r.label === "Difference :") ? "#ffff00" : undefined }}>{r.label}</td>
              <td className="td mono num" style={{ fontWeight: r.bold ? 700 : 400, border: "1px solid #000", background: (r.label === "Net Income" || r.label === "Difference :") ? "#ffff00" : undefined }}>{r.amt === undefined ? "" : fmtR(r.amt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
    const reportRows = (): string[][] => {
      if (reportTab === "Trial Balance") return [["Account Code","Account Name","Type","Debit (Rs.)","Credit (Rs.)"],
        ...balances.map(({a,bal})=>[a.code,a.name,a.type,bal>0?String(bal):"",bal<0?String(-bal):""]),
        ["","","TOTALS :",String(tbD),String(tbC)],["","","Difference :",String(tbD-tbC),""]];
      return [["", colDate], ...qbRows().map((r) => ["    ".repeat(r.level) + r.label, r.amt === undefined ? "" : String(r.amt)])];
    };
    const exportExcel = () => {
      const rows = reportRows();
      const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><h2 style="text-align:center">Hash Feed Mills (Pvt) Ltd</h2><h3 style="text-align:center">${reportTab}</h3><p style="text-align:center">${sheetSubtitle}</p><table border="1" style="border-collapse:collapse;font-family:Calibri">${rows.map((r)=>`<tr>${r.map((c)=>`<td>${c}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff"+html],{type:"application/vnd.ms-excel"}));
      a.download = `${reportTab.replace(/[^A-Za-z]+/g,"_")}_${gTo}.xls`; a.click(); URL.revokeObjectURL(a.href);
    };
    const printReport = () => {
      const el = document.getElementById("report-print-area"); if (!el) return;
      const w = window.open("","_blank"); if (!w) return;
      w.document.write(`<html><head><title>${reportTab}</title><style>body{font-family:Calibri,Arial,sans-serif;color:#111;padding:24px}h1{font-size:20px;margin:0;text-align:center}h2{font-size:16px;margin:4px 0;text-align:center}.sub{color:#555;margin-bottom:16px;text-align:center}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}.num,.mono{text-align:right}button{display:none}@page{size:A4;margin:10mm}@media print{body{padding:0;font-size:10px}td,th{padding:2px 6px !important;font-size:10px}}</style></head><body>${el.innerHTML}<script>window.onload=()=>window.print()<\/script></body></html>`);
      w.document.close();
    };

    const downloadPdf = () => {
      const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      type Line = { text: string; x: number; bold?: boolean; size?: number; amt?: string; rule?: boolean; center?: boolean };
      const lines: Line[] = [
        { text: "Hash Feed Mills (Pvt) Ltd", x: 297, bold: true, size: 14, center: true },
        { text: reportTab, x: 297, bold: true, size: 12, center: true },
        { text: sheetSubtitle, x: 297, size: 10, center: true },
        { text: "", x: 40 },
      ];
      if (reportTab === "Trial Balance") {
        lines.push({ text: "Account", x: 40, bold: true, amt: "Debit          Credit", rule: true });
        for (const { a, bal } of balances) lines.push({ text: `${a.code} - ${a.name}`, x: 40, amt: bal > 0 ? fmtR(bal) : fmtR(-bal) });
        lines.push({ text: "TOTAL", x: 40, bold: true, amt: `${fmtR(tbD)}    ${fmtR(tbC)}`, rule: true });
      } else {
        lines.push({ text: "", x: 40, amt: colDate, bold: true, rule: true });
        for (const r of qbRows()) lines.push({ text: r.label, x: 40 + r.level * 18, bold: r.bold, amt: r.amt === undefined ? undefined : fmtR(r.amt), rule: r.total });
      }
      const pages: Line[][] = [lines]; const lineH = Math.min(15, 740 / Math.max(lines.length, 1)); const scale = lineH / 15;
      let pdf = "%PDF-1.4\n"; const offsets: number[] = [];
      const addObj = (body: string) => { offsets.push(pdf.length); pdf += `${offsets.length} 0 obj\n${body}\nendobj\n`; };
      const fontId = 3 + pages.length * 2; const boldId = fontId + 1;
      const objs: string[] = []; const pageIds: number[] = [];
      objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
      pages.forEach((pg, pi) => {
        let content = ""; let y = 800;
        for (const l of pg) {
          const size = Math.max(6.5, (l.size || 10) * Math.min(1, scale + 0.15)); const font = l.bold ? "/F2" : "/F1";
          const x = l.center ? Math.max(40, 297 - l.text.length * size * 0.28) : l.x;
          if (l.text) content += `BT ${font} ${size} Tf ${x} ${y} Td (${esc(l.text)}) Tj ET\n`;
          if (l.amt) { const ax = 540 - l.amt.length * 5.6; content += `BT ${font} ${size} Tf ${ax} ${y} Td (${esc(l.amt)}) Tj ET\n`; }
          if (l.rule) content += `0.5 w 40 ${y + 12} m 545 ${y + 12} l S\n`;
          y -= lineH;
        }
        content += `BT /F1 8 Tf 280 30 Td (Page ${pi + 1}) Tj ET\n`;
        objs[3 + pi * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${4 + pi * 2} 0 R /Resources << /Font << /F1 ${fontId} 0 R /F2 ${boldId} 0 R >> >> >>`;
        objs[4 + pi * 2] = `<< /Length ${content.length} >>\nstream\n${content}endstream`;
        pageIds.push(3 + pi * 2);
      });
      objs[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
      objs[fontId] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
      objs[boldId] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
      for (let i = 1; i <= boldId; i++) addObj(objs[i] || "<<>>");
      const xref = pdf.length;
      pdf += `xref\n0 ${boldId + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
      pdf += `trailer << /Size ${boldId + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
      a.download = `${reportTab.replace(/[^A-Za-z]+/g, "_")}_${gTo}.pdf`; a.click(); URL.revokeObjectURL(a.href);
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(["Trial Balance", "Profit & Loss", "Balance Sheet"] as const).map((t) => (
            <button key={t} className="subtab"
              style={reportTab === t
                ? { background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" }
                : { background: "var(--surface)", borderColor: "var(--line)" }}
              onClick={() => setReportTab(t)}>{t}</button>
          ))}
          <span className="ml-auto flex items-center gap-2 self-center text-sm">
            <label className="font-semibold">From</label>
            <input type="date" className="inp" style={{ width: 160 }} value={gFrom} onChange={(e) => setGFrom(e.target.value)} />
            <label className="font-semibold">To</label>
            <input type="date" className="inp" style={{ width: 160 }} value={gTo} onChange={(e) => setGTo(e.target.value)} />
          </span>
          <span className="self-center text-sm text-[var(--muted)]">
            {reportTab === "Profit & Loss" ? `${gFrom} to ${gTo}` : `As of ${gTo}`}
          </span>
          <button className="btn" onClick={() => setHideZero(!hideZero)}>{hideZero ? "Show Zero Balances" : "Hide Zero Balances"}</button>
          <button className="btn" onClick={printReport}><Printer size={15} /> Print</button>
          <button className="btn" onClick={exportExcel}>Excel Export</button>
          <button className="btn btn-primary" onClick={downloadPdf}>PDF Download</button>
        </div>
        <section id="report-print-area" className="card overflow-x-auto p-4">
          <div className="mb-3 text-center" style={{ fontFamily: "Calibri, Arial, sans-serif" }}>
            <div className="text-lg font-bold">Hash Feed Mills (Pvt) Ltd</div>
            <div className="font-bold">{reportTab}</div>
            <div className="text-sm">{sheetSubtitle}</div>
          </div>
          {reportTab === "Trial Balance" && (
            <table className="w-full min-w-[560px]" style={{ borderCollapse: "collapse", fontFamily: "Calibri, Arial, sans-serif" }}>
              <thead><tr><th className="th" style={{ border: "1px solid #000", textAlign: "center" }}>Account Code</th><th className="th">Account Name</th><th className="th">Type</th>
                <th className="th num">Debit (Rs.)</th><th className="th num">Credit (Rs.)</th></tr></thead>
              <tbody>
                {balances.map(({ a, bal }) => (
                  <tr key={a.code} className="rowline">
                    <td className="td mono" style={{ border: "1px solid #000", textAlign: "center" }}>{a.code}</td><td className="td" style={{ border: "1px solid #000" }}>{a.name}</td><td className="td" style={{ border: "1px solid #000", textAlign: "center" }}>{a.type}</td>
                    <td className="td mono num" style={{ border: "1px solid #000" }}>{bal > 0 ? fmtR(bal) : "-"}</td>
                    <td className="td mono num" style={{ border: "1px solid #000" }}>{bal < 0 ? fmtR(-bal) : "-"}</td>
                  </tr>
                ))}
                {balances.length === 0 && <tr className="rowline"><td className="td py-6 text-center text-[var(--muted)]" colSpan={5}>No approved activity yet — reports will populate once vouchers are approved.</td></tr>}
              </tbody>
              <tfoot><tr style={{ borderTop: "2px solid var(--line)", background: "var(--surface2)" }}>
                <td className="td font-bold" colSpan={3} style={{ border: "1px solid #000", textAlign: "right" }}>TOTALS :</td>
                <td className="td mono num font-bold" style={{ border: "1px solid #000" }}>{fmtR(tbD)}</td>
                <td className="td mono num font-bold" style={{ border: "1px solid #000" }}>{fmtR(tbC)}</td>
              </tr></tfoot>
            </table>
          )}
          {reportTab !== "Trial Balance" && <div className="max-w-3xl">{qbTable(qbRows())}</div>}
        </section>
      </div>
    );
  }

  function renderUiSettings() {
    const set = (patch: Partial<UiSettings>) => setSettings({ ...settings, ...patch });
    return (
      <div className="space-y-5">
        <section className="card p-5">
          <h2 className="text-lg font-bold">User Interface Settings</h2>
          <p className="mb-4 text-sm text-[var(--muted)]">Admin only. Saved in database, applies for all users.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="lbl">ERP First Name</label><input className="inp" value={settings.erpName} onChange={(e) => set({ erpName: e.target.value })} placeholder="HashBooks" /></div>
            <div><label className="lbl">ERP Suffix</label><input className="inp" value={settings.erpSuffix} onChange={(e) => set({ erpSuffix: e.target.value })} placeholder="ERP Sys" /></div>
            <div><label className="lbl">Navigation Position</label>
              <select className="inp" value={settings.navPos} onChange={(e) => set({ navPos: e.target.value })}><option value="top">Top Panel</option><option value="side">Side Panel</option></select></div>
            <div><label className="lbl">Company Name (print)</label><input className="inp" value={settings.company} onChange={(e) => set({ company: e.target.value })} /></div>
            <div><label className="lbl">Company Address (print)</label><input className="inp" value={settings.address} onChange={(e) => set({ address: e.target.value })} /></div>
            <div><label className="lbl">Company Phone (print)</label><input className="inp" value={settings.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
            <div><label className="lbl">Theme Color</label>
              <select className="inp" value={settings.theme} onChange={(e) => set({ theme: e.target.value })}>{Object.keys(THEMES).map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="lbl">Font</label>
              <select className="inp" value={settings.font} onChange={(e) => set({ font: e.target.value })}>{["Calibri", "Arial", "Verdana", "Tahoma"].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="lbl">Cards Color Scheme</label>
              <select className="inp" value={settings.cardScheme} onChange={(e) => set({ cardScheme: e.target.value })}>{[...Object.keys(CARD_SCHEMES), "Custom"].map((t) => <option key={t}>{t}</option>)}</select></div>
          </div>
          {settings.cardScheme === "Custom" && (
            <div className="mt-4 flex flex-wrap items-end gap-4">
              {["Cash", "Bank", "Receipts", "Payments", "Total Vouchers"].map((label, idx) => (
                <label key={label} className="text-sm font-medium">{label}<br />
                  <input type="color" className="h-10 w-16 cursor-pointer" value={settings.cardColors[idx]}
                    onChange={(e) => { const c = [...settings.cardColors]; c[idx] = e.target.value; set({ cardColors: c }); }} /></label>
              ))}
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.cardSolid} onChange={(e) => set({ cardSolid: e.target.checked })} /> Solid (no gradient)</label>
              <div><label className="lbl">Card Text</label>
                <select className="inp" value={settings.cardText} onChange={(e) => set({ cardText: e.target.value })}><option value="white">White</option><option value="black">Black</option></select></div>
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <button className="btn btn-primary" onClick={() => saveSettings(settings)}>Save UI Settings</button>
            <button className="btn btn-ghost" onClick={() => { setSettings(DEFAULT_SETTINGS); }}>Reset to Default</button>
          </div>
        </section>
      </div>
    );
  }

  function renderSecurity() {
    const matrix: [string, boolean, boolean, boolean][] = [
      ["Create / edit vouchers", true, true, false],
      ["Approve vouchers", true, false, false],
      ["Reverse vouchers", true, false, false],
      ["View ledger & reports", true, true, true],
      ["Manage users & roles", true, false, false],
      ["View audit log", true, true, false],
    ];
    const yn = (b: boolean) => b
      ? <Check size={16} className="inline text-[var(--green-ink)]" />
      : <X size={16} className="inline text-[var(--muted)]" />;
    return (
      <div className="space-y-5">
        <section className="card overflow-x-auto">
          <h2 className="p-4 pb-2 font-bold">Users</h2>
          <table className="w-full min-w-[560px]">
            <thead><tr><th className="th">Name</th><th className="th">Username</th><th className="th">Role</th><th className="th">Branch</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.key} className="rowline">
                  <td className="td font-semibold [overflow-wrap:anywhere]">{u.name}</td>
                  <td className="td mono">{u.username}{u.mustChangePassword ? <span className="ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "var(--amber-bg)", color: "var(--amber-ink)" }}>MUST CHANGE PW</span> : null}</td>
                  <td className="td">{u.role}</td><td className="td">{u.branch}</td>
                  <td className="td"><span className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold"
                    style={u.status === "Active" ? { background: "var(--green-bg)", color: "var(--green-ink)" } : { background: "var(--amber-bg)", color: "var(--amber-ink)" }}>{u.status}</span></td>
                  <td className="td"><div className="flex flex-wrap gap-1">
                    <button className="btn btn-ghost btn-sm" onClick={() => adminResetPassword(u)}>Change Password</button>
                    {u.key !== "master-u1" && <button className="btn btn-ghost btn-sm" onClick={() => toggleUserStatus(u)}>{u.status === "Active" ? "Deactivate" : "Activate"}</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-end gap-3 border-t p-4" style={{ borderColor: "var(--line)" }}>
            <div className="min-w-[180px] flex-1">
              <label className="lbl" htmlFor="new-user-name">New user name</label>
              <input id="new-user-name" className="inp" value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="Full name" />
            </div>
            <div className="min-w-[150px]">
              <label className="lbl" htmlFor="new-user-username">Username</label>
              <input id="new-user-username" className="inp" value={newUser.username} autoComplete="off"
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} placeholder="e.g. ali" />
            </div>
            <div className="min-w-[150px]">
              <label className="lbl" htmlFor="new-user-password">Temporary password</label>
              <input id="new-user-password" type="password" className="inp" value={newUser.password} autoComplete="new-password"
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="Temporary, min 6 chars" />
            </div>
            <div>
              <label className="lbl" htmlFor="new-user-role">Role</label>
              <select id="new-user-role" className="inp" value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                <option>Admin</option><option>Accountant</option><option>Viewer</option>
              </select>
            </div>
            <div>
              <label className="lbl" htmlFor="new-user-branch">Branch</label>
              <select id="new-user-branch" className="inp" value={newUser.branch}
                onChange={(e) => setNewUser({ ...newUser, branch: e.target.value })}>
                {BRANCHES.map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" disabled={!newUser.name.trim() || !newUser.username.trim() || newUser.password.length < 6 || busy} onClick={addUser}>
              <Plus size={16} /> Add User
            </button>
          </div>
        </section>

        <section className="card p-4">
          <h2 className="pb-2 font-bold">Change my password ({currentUser?.name})</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[170px] flex-1"><label className="lbl">Current password</label>
              <input type="password" className="inp" value={pwForm.current} autoComplete="current-password" onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })} /></div>
            <div className="min-w-[170px] flex-1"><label className="lbl">New password</label>
              <input type="password" className="inp" value={pwForm.next} autoComplete="new-password" onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })} placeholder="Min 6 characters" /></div>
            <div className="min-w-[170px] flex-1"><label className="lbl">Confirm new password</label>
              <input type="password" className="inp" value={pwForm.confirm} autoComplete="new-password" onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} /></div>
            <button className="btn btn-primary" onClick={changeMyPassword}>Change Password</button>
          </div>
        </section>

        <section className="card overflow-x-auto">
          <h2 className="p-4 pb-2 font-bold">Role matrix</h2>
          <table className="w-full min-w-[520px]">
            <thead><tr><th className="th">Permission</th><th className="th">Admin</th><th className="th">Accountant</th><th className="th">Viewer</th></tr></thead>
            <tbody>
              {matrix.map(([perm, a, ac, v]) => (
                <tr key={perm} className="rowline">
                  <td className="td">{perm}</td><td className="td">{yn(a)}</td><td className="td">{yn(ac)}</td><td className="td">{yn(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card overflow-x-auto">
          <h2 className="flex items-center gap-2 p-4 pb-2 font-bold"><ShieldCheck size={18} /> Audit log</h2>
          <table className="w-full min-w-[680px]">
            <thead><tr><th className="th">Timestamp</th><th className="th">User</th><th className="th">Action</th>
              <th className="th">Voucher</th><th className="th">Before / After Summary</th></tr></thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id} className="rowline">
                  <td className="td mono whitespace-nowrap">{a.at}</td><td className="td">{a.user}</td>
                  <td className="td font-semibold">{a.action}</td><td className="td mono">{a.voucherNo}</td>
                  <td className="td [overflow-wrap:anywhere]">{a.summary}</td>
                </tr>
              ))}
              {audits.length === 0 && <tr className="rowline"><td className="td py-6 text-center text-[var(--muted)]" colSpan={5}>No audit entries yet — voucher activity will be logged here.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    );
  }

  /* ---------------- modal pieces ---------------- */
  const overlayCls = "fixed inset-0 z-40 overflow-y-auto bg-black/50 px-3 pb-6 pt-[max(1rem,var(--safe-area-inset-top))]";

  function renderFormModal() {
    if (!modal || (modal.mode !== "create" && modal.mode !== "edit")) return null;
    const type = modal.type;
    const isReceipt = type === "CRV" || type === "BRV";
    const entrySide = isReceipt ? "Credit" : "Debit";
    const entryAccounts = accounts.filter((a) => !a.isHead && a.active !== false && a.code !== lockedAccount(type));
    const setEntry = (i: number, patch: Partial<Entry>) =>
      setForm((f) => ({ ...f, entries: f.entries.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
    const setJv = (i: number, patch: Partial<JvLine>) =>
      setForm((f) => ({ ...f, jvLines: f.jvLines.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
    return (
      <div className={overlayCls} role="dialog" aria-modal="true">
        <div className="flex min-h-full items-center justify-center">
          <div className="card w-full max-w-3xl p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold">
                {modal.mode === "edit" ? `Edit ${modal.voucher?.no}` : `New ${TYPE_LABEL[type]} Entry`}
              </h2>
              <button className="btn btn-ghost btn-sm" aria-label="Close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="lbl" htmlFor="f-date">Date</label>
                <input id="f-date" type="date" className="inp" value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div><label className="lbl" htmlFor="f-type">Voucher Type</label>
                <input id="f-type" className="inp mono" value={type} disabled /></div>
              <div><label className="lbl" htmlFor="f-branch">Branch *</label>
                <select id="f-branch" className="inp" value={form.branch}
                  onChange={(e) => setForm({ ...form, branch: e.target.value })}>
                  <option value="">Select branch</option>
                  {BRANCHES.map((b) => <option key={b}>{b}</option>)}
                </select></div>
            </div>

            {type !== "JV" && (
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="lbl" htmlFor="f-locked">{isReceipt ? "Debit Account (locked)" : "Credit Account (locked)"}</label>
                  {(type === "BRV" || type === "BPV") ? (
                    <select id="f-locked" className="inp" value={form.bank}
                      onChange={(e) => setForm({ ...form, bank: e.target.value })}>
                      {ACCOUNTS.filter((a) => a.isBank).map((a) => (
                        <option key={a.code} value={a.code}>{a.name} ({a.code})</option>
                      ))}
                    </select>
                  ) : (
                    <input id="f-locked" className="inp" value={acctLabel(CASH)} disabled />
                  )}
                </div>
                {(type === "BRV" || type === "BPV") && (
                  <>
                    <div><label className="lbl" htmlFor="f-cheque">Cheque / Instrument Ref</label>
                      <input id="f-cheque" className="inp" value={form.chequeRef} placeholder="Optional"
                        onChange={(e) => setForm({ ...form, chequeRef: e.target.value })} /></div>
                    <div><label className="lbl" htmlFor="f-clearing">Clearing Date</label>
                      <input id="f-clearing" type="date" className="inp" value={form.clearingDate}
                        onChange={(e) => setForm({ ...form, clearingDate: e.target.value })} /></div>
                  </>
                )}
              </div>
            )}

            <div className="mt-3">
              <label className="lbl" htmlFor="f-desc">Description *</label>
              <input id="f-desc" className="inp" value={form.description} placeholder="Narration for this voucher"
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            {type !== "JV" ? (
              <div className="mt-4">
                <h3 className="mb-2 font-bold">{entrySide} Entries</h3>
                <div className="space-y-2">
                  {form.entries.map((e, i) => (
                    <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1.4fr_1fr_140px_auto]">
                      <select aria-label={`${entrySide} account ${i + 1}`} className="inp" value={e.account}
                        onChange={(ev) => setEntry(i, { account: ev.target.value })}>
                        {entryAccounts.map((a) => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
                      </select>
                      <input aria-label="Entry description" className="inp col-span-2 sm:col-span-1" placeholder="Description"
                        value={e.narration} onChange={(ev) => setEntry(i, { narration: ev.target.value })} />
                      <input aria-label={`${entrySide} amount`} className="inp mono num" type="number" min="0" step="0.01"
                        placeholder="0.00" value={e.amount} onChange={(ev) => setEntry(i, { amount: ev.target.value })} />
                      <button className="btn btn-ghost btn-sm self-center" aria-label="Delete entry"
                        disabled={form.entries.length <= 1}
                        onClick={() => setForm((f) => ({ ...f, entries: f.entries.filter((_, j) => j !== i) }))}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button className="btn btn-ghost btn-sm mt-2"
                  onClick={() => setForm((f) => ({ ...f, entries: [...f.entries, { account: entryAccounts[0].code, narration: "", amount: "" }] }))}>
                  <Plus size={14} /> Add {entrySide} Entry
                </button>
                <div className="mono mt-4 flex flex-wrap justify-end gap-6 border-t pt-3 text-sm font-bold" style={{ borderColor: "var(--line)" }}>
                  <span>Total Debit: {fmt(entryTotal)}</span>
                  <span>Total Credit: {fmt(entryTotal)}</span>
                  <span style={{ color: entryTotal > 0 ? "var(--green-ink)" : "var(--amber-ink)" }}>
                    {entryTotal > 0 ? "Balanced" : "Not Balanced"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <h3 className="mb-2 font-bold">Journal Lines</h3>
                <div className="space-y-2">
                  {form.jvLines.map((l, i) => (
                    <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_1fr_120px_120px_auto]">
                      <select aria-label={`Account ${i + 1}`} className="inp col-span-2 sm:col-span-1" value={l.account}
                        onChange={(ev) => setJv(i, { account: ev.target.value })}>
                        {accounts.filter((a) => !a.isHead && a.active !== false).map((a) => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
                      </select>
                      <input aria-label="Line description" className="inp col-span-2 sm:col-span-1" placeholder="Description"
                        value={l.narration} onChange={(ev) => setJv(i, { narration: ev.target.value })} />
                      <input aria-label="Debit" className="inp mono num" type="number" min="0" step="0.01" placeholder="Debit"
                        value={l.debit} onChange={(ev) => setJv(i, { debit: ev.target.value })} />
                      <input aria-label="Credit" className="inp mono num" type="number" min="0" step="0.01" placeholder="Credit"
                        value={l.credit} onChange={(ev) => setJv(i, { credit: ev.target.value })} />
                      <button className="btn btn-ghost btn-sm self-center" aria-label="Delete line"
                        disabled={form.jvLines.length <= 2}
                        onClick={() => setForm((f) => ({ ...f, jvLines: f.jvLines.filter((_, j) => j !== i) }))}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button className="btn btn-ghost btn-sm mt-2"
                  onClick={() => setForm((f) => ({ ...f, jvLines: [...f.jvLines, { account: ACCOUNTS[0].code, narration: "", debit: "", credit: "" }] }))}>
                  <Plus size={14} /> Add Line
                </button>
                {jvBothSides && <p className="mt-2 text-sm font-semibold" style={{ color: "var(--red)" }}>
                  A line cannot have both Debit and Credit.</p>}
                <div className="mono mt-4 flex flex-wrap justify-end gap-6 border-t pt-3 text-sm font-bold" style={{ borderColor: "var(--line)" }}>
                  <span>Total Debit: {fmt(jvDebit)}</span>
                  <span>Total Credit: {fmt(jvCredit)}</span>
                  <span style={{ color: jvDebit === jvCredit && jvDebit > 0 && !jvBothSides ? "var(--green-ink)" : "var(--red)" }}>
                    {jvDebit === jvCredit && jvDebit > 0 && !jvBothSides ? "Balanced" : "Not Balanced"}
                  </span>
                </div>
              </div>
            )}

            {!formValid && (
              <p className="mt-3 text-sm text-[var(--muted)]">
                {isJV
                  ? "Save needs a branch, description, at least 2 active lines, and equal debit/credit totals above zero."
                  : "Save needs a branch, description, and at least one entry with an amount above zero."}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={!formValid || busy} onClick={saveForm}>
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function voucherLinesTable(v: Voucher) {
    return (
      <table className="w-full min-w-[560px]">
        <thead><tr><th className="th">Account Code</th><th className="th">Account Name</th><th className="th">Narration</th>
          <th className="th num">Debit (Rs.)</th><th className="th num">Credit (Rs.)</th></tr></thead>
        <tbody>
          {v.lines.map((l, i) => (
            <tr key={i} className="rowline">
              <td className="td mono">{l.account}</td><td className="td">{acct(l.account)?.name || l.account}</td>
              <td className="td [overflow-wrap:anywhere]">{l.narration}</td>
              <td className="td mono num">{l.debit ? fmt(l.debit) : "—"}</td>
              <td className="td mono num">{l.credit ? fmt(l.credit) : "—"}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr style={{ borderTop: "2px solid var(--line)", background: "var(--surface2)" }}>
          <td className="td font-bold" colSpan={3}>TOTALS:</td>
          <td className="td mono num font-bold">{fmt(v.lines.reduce((s, l) => s + l.debit, 0))}</td>
          <td className="td mono num font-bold">{fmt(v.lines.reduce((s, l) => s + l.credit, 0))}</td>
        </tr></tfoot>
      </table>
    );
  }

  function renderViewModal() {
    if (!modal || modal.mode !== "view" || !modal.voucher) return null;
    const v = vouchers.find((x) => x.key === modal.voucher!.key) || modal.voucher;
    const related = audits.filter((a) => a.voucherNo === v.no);
    return (
      <div className={overlayCls} role="dialog" aria-modal="true">
        <div className="flex min-h-full items-center justify-center">
          <div className="card w-full max-w-3xl p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold">{TYPE_LABEL[v.type]} · <span className="mono">{v.no}</span></h2>
              <button className="btn btn-ghost btn-sm" aria-label="Close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="mb-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><span className="lbl">Date</span><span className="mono">{v.date}</span></div>
              <div><span className="lbl">Branch</span>{v.branch}</div>
              <div><span className="lbl">Status</span>{badge(v.status)}</div>
              <div><span className="lbl">Total Amount</span><span className="mono font-bold">Rs. {fmt(totalOf(v))}</span></div>
              <div className="col-span-2"><span className="lbl">Description</span>
                <span className="[overflow-wrap:anywhere]">{v.description}</span></div>
              {v.chequeRef && <div><span className="lbl">Cheque / Instrument Ref</span>{v.chequeRef}</div>}
              {v.clearingDate && <div><span className="lbl">Clearing Date</span><span className="mono">{v.clearingDate}</span></div>}
              <div><span className="lbl">Prepared By</span>{v.preparedBy}</div>
              <div><span className="lbl">Approved By</span>{v.status === "APPROVED" ? (v.approvedBy || "—") : "—"}</div>
            </div>
            <div className="overflow-x-auto">{voucherLinesTable(v)}</div>
            <p className="mt-3 text-sm"><strong>Amount in Words:</strong> {amountInWords(totalOf(v))}</p>
            <h3 className="mb-2 mt-5 font-bold">Audit history</h3>
            {related.length ? (
              <ul className="space-y-1 text-sm">
                {related.map((a) => (
                  <li key={a.id} className="[overflow-wrap:anywhere]">
                    <span className="mono text-[var(--muted)]">{a.at}</span> · <strong>{a.action}</strong> by {a.user} — {a.summary}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-[var(--muted)]">No audit entries for this voucher yet.</p>}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {v.status === "CREATED" && (
                <button className="btn btn-ghost" onClick={() => openEdit(v)}><Pencil size={15} /> Edit</button>
              )}
              <button className="btn btn-ghost" onClick={() => setModal({ mode: "print", type: v.type, voucher: v })}>
                <Printer size={15} /> Print/Export</button>
              <button className="btn btn-primary" onClick={() => setModal(null)}>Close</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function printVoucher(v: Voucher) {
    setPrintCopies(2); setModal({ mode: "print", type: v.type, voucher: v });
    window.setTimeout(() => { window.print(); }, 350);
    window.onafterprint = () => { setModal(null); window.onafterprint = null; };
  }
  function printCopy(v: Voucher, label: string) {
    return (
      <div key={label} className="print-copy border p-5" style={{ borderColor: "var(--line)" }}>
        <div className="border-b pb-2 text-center" style={{ borderColor: "var(--line)" }}>
          <div className="text-xl font-extrabold uppercase tracking-wide">{settings.company}</div>
          <div className="text-xs text-[var(--muted)]">{settings.address} · Phone: {settings.phone}</div>
          <div className="mt-1 text-base font-bold uppercase underline">{TYPE_LABEL[v.type]} Voucher</div>
        </div>
        <div className="py-2 text-sm">
          <div>Date: <span className="mono">{fmtDate(v.date)}</span></div>
          <div>Voucher No: <span className="mono font-bold">{v.no}</span></div>
          <div>Branch: {v.branch}</div>
          <div>Status: {v.status}</div>
          {v.chequeRef && <div>Cheque / Instrument Ref: {v.chequeRef}</div>}
          {v.clearingDate && <div>Clearing Date: <span className="mono">{fmtDate(v.clearingDate)}</span></div>}
        </div>
        <div className="overflow-x-auto">{voucherLinesTable(v)}</div>
        <p className="mt-3 text-sm"><strong>Amount in Words:</strong> {amountInWords(totalOf(v))}</p>
        <div className="mt-8 grid grid-cols-3 gap-4 text-sm">
          <div><div className="border-t pt-1" style={{ borderColor: "var(--ink)" }}>Prepared By</div>
            <div className="font-semibold">{v.preparedBy}</div></div>
          <div><div className="border-t pt-1" style={{ borderColor: "var(--ink)" }}>Approved By</div>
            <div className="font-semibold">{v.status === "APPROVED" ? (v.approvedBy || "") : ""}</div></div>
          <div><div className="border-t pt-1" style={{ borderColor: "var(--ink)" }}>Received By</div></div>
        </div>
        <p className="mt-5 text-[11px] text-[var(--muted)]">
          **This is a system generated voucher and does not require a signature or stamp.**<br />Printed on: {new Date().toLocaleString()} ({label})
        </p>
      </div>
    );
  }

  function renderPrintModal() {
    if (!modal || modal.mode !== "print" || !modal.voucher) return null;
    const v = vouchers.find((x) => x.key === modal.voucher!.key) || modal.voucher;
    return (
      <div className={`${overlayCls} print-overlay`} role="dialog" aria-modal="true">
        <div className="flex min-h-full items-start justify-center">
          <div className="print-sheet card w-full max-w-3xl bg-white p-4 sm:p-5">
            <div className="space-y-4">
              {printCopy(v, "Copy 1 of 2")}
              {printCopies === 2 && printCopy(v, "Copy 2 of 2")}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- shell ---------------- */
  return (
    <div data-safe-area-inset-root="true" className="shell min-h-screen overflow-x-clip" data-theme={settings.theme}
      style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", background: "var(--bg)", fontFamily: `${settings.font}, Arial, sans-serif`, ["--primary" as any]: THEMES[settings.theme]?.[0] || "#2563eb", ["--primary-dark" as any]: THEMES[settings.theme]?.[1] || "#1e3a8a" }}>
      <header data-safe-area-sticky-top className="sticky z-30 border-b"
        style={{ top: "var(--safe-area-inset-top)", background: "var(--primary-dark)", borderColor: "var(--primary-dark)" }}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-gray-900">
          <div className="flex items-center gap-2">
            <BookOpen size={28} />
            <span className="text-2xl font-extrabold tracking-tight">{settings.erpName} <span style={{ background: "linear-gradient(90deg,#4f46e5,#9333ea,#0891b2)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{settings.erpSuffix}</span></span>
          </div>
          {currentUser && !currentUser.mustChangePassword && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button className="btn btn-sm bg-white/15 text-white hover:bg-white/25"
              onClick={async () => { setLoading(true); await loadData(); showToast(offline ? "Backend unavailable." : "Data refreshed."); }}>
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
          )}
          {currentUser && (
          <div className="ml-auto flex items-center gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <span className="flex h-8 w-8 items-center justify-center rounded-full font-bold"
                style={{ background: "#93c5fd", color: "#04211d" }}>{(currentUser?.name || "U").charAt(0).toUpperCase()}</span>
              {currentUser?.name} <span className="hidden font-normal text-gray-500 sm:inline">({currentUser?.role})</span>
            </span>
            <button className="btn btn-sm bg-white/15 text-white hover:bg-white/25" onClick={doLogout}>
              <LogOut size={15} /> Logout
            </button>
          </div>
          )}
        </div>
        {currentUser && !currentUser.mustChangePassword && settings.navPos === "top" && (
        <nav className="mx-auto max-w-7xl px-4 pb-3" aria-label="Modules">
          <div className="pillbar grid grid-cols-2 lg:grid-cols-4">
            {(["Dashboard", "Accounting", "Security", "UI Settings"] as const).filter((m) => (m !== "Security" && m !== "UI Settings") || currentUser?.role === "Admin").map((m) => (
              <button key={m}
                className={module === m ? "pilltab pilltab-cyan" : m === "Dashboard" ? "pilltab pilltab-blue" : "pilltab"}
                onClick={() => setModule(m)}>
                {m === "Dashboard" ? <LayoutDashboard size={16} /> : m === "Accounting" ? <DollarSign size={16} /> : <ShieldCheck size={16} />} {m}
              </button>
            ))}
          </div>
        </nav>
        )}
      </header>

      {currentUser && !currentUser.mustChangePassword && settings.navPos === "side" && (
        <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-52 flex-col gap-2 p-3 md:flex" style={{ background: "var(--primary-dark)" }} aria-label="Main pages">
          {(["Dashboard", "Accounting", "Security", "UI Settings"] as const).filter((m) => (m !== "Security" && m !== "UI Settings") || currentUser?.role === "Admin").map((m) => (
            <button key={m} onClick={() => setModule(m)}
              className="flex items-center gap-2 rounded-xl px-4 py-3 text-left font-bold text-white"
              style={module === m ? { background: "linear-gradient(135deg,#06b6d4,#2563eb)" } : { background: "rgba(255,255,255,.12)" }}>
              {m === "Dashboard" ? <LayoutDashboard size={18} /> : m === "Accounting" ? <DollarSign size={18} /> : <ShieldCheck size={18} />} {m === "Dashboard" ? "Main Dashboard" : m}
            </button>
          ))}
        </aside>
      )}
      <main className="mx-auto max-w-7xl px-4 py-5" style={currentUser && settings.navPos === "side" ? { marginLeft: "13rem" } : undefined}>
        {!currentUser ? (
          <form onSubmit={doLogin} className="card mx-auto mt-10 max-w-md p-8">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-extrabold text-white" style={{ background: "var(--primary)" }}>{settings.erpName.charAt(0).toUpperCase()}</div>
              <h1 className="text-2xl font-extrabold">{settings.erpName} {settings.erpSuffix}</h1>
              <p className="mt-1 text-sm text-[var(--muted)]">Login to continue</p>
            </div>
            <div className="mt-6 space-y-4">
              <div><label className="lbl" htmlFor="login-username">Username</label>
                <input id="login-username" className="inp" autoFocus autoComplete="username" value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} placeholder="Enter username" /></div>
              <div><label className="lbl" htmlFor="login-password">Password</label>
                <input id="login-password" type="password" className="inp" autoComplete="current-password" value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} placeholder="Enter password" /></div>
              {loginError && <p className="rounded-lg px-3 py-2 text-sm font-semibold" style={{ background: "#fee4e2", color: "var(--red)" }}>{loginError}</p>}
              <button type="submit" className="btn btn-primary w-full justify-center py-2.5" disabled={loading || !loginForm.username.trim() || !loginForm.password}>
                {loading ? "Loading…" : "Login"}
              </button>
            </div>
          </form>
        ) : currentUser.mustChangePassword ? (
          <div className="card mx-auto mt-10 max-w-md p-8">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-extrabold text-white" style={{ background: "#2563eb" }}>H</div>
              <h1 className="text-2xl font-extrabold">Change Password</h1>
              <p className="mt-1 text-sm text-[var(--muted)]">HashBooks ERP Sys — you are logged in with a temporary password. Set a new password to continue. ERP access is blocked until this is done.</p>
            </div>
            <div className="mt-6 space-y-4">
              <div><label className="lbl">Current (temporary) password</label>
                <input type="password" className="inp" autoFocus autoComplete="current-password" value={pwForm.current} onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })} /></div>
              <div><label className="lbl">New password</label>
                <input type="password" className="inp" autoComplete="new-password" value={pwForm.next} onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })} placeholder="Min 6 characters, not the temporary one" /></div>
              <div><label className="lbl">Confirm new password</label>
                <input type="password" className="inp" autoComplete="new-password" value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} /></div>
              <button className="btn w-full justify-center py-2.5 text-white" style={{ background: "#2563eb" }} onClick={changeMyPassword}>Set New Password</button>
              <button className="btn btn-ghost w-full justify-center" onClick={doLogout}>Logout</button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[clamp(26px,4vw,36px)] font-bold tracking-tight text-gray-900">{heading}</h1>
              {offline && !loading && (
                <span className="rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={{ background: "var(--amber-bg)", color: "var(--amber-ink)" }}>
                  Backend connection problem — check Vercel/Neon
                </span>
              )}
              {loading && <span className="text-sm text-[var(--muted)]">Loading records…</span>}
              </div>
              {module === "Accounting" && <p className="mt-1 text-[15px] text-gray-600">Manage your complete financial lifecycle with comprehensive accounting tools</p>}
            </div>

            {module === "Accounting" && (
              <div className="pillbar mb-6 grid grid-cols-2 lg:grid-cols-5" role="tablist" aria-label="Accounting sections">
                {(["Dashboard", "Accounts Ledger", "Vouchers", "Financial Reports", "Chart of Accounts"] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={acctTab === t}
                    className={acctTab === t ? "pilltab pilltab-active" : t === "Accounts Ledger" ? "pilltab pilltab-green" : t === "Financial Reports" ? "pilltab pilltab-amber" : "pilltab pilltab-blue"}
                    onClick={() => setAcctTab(t)}>
                    {t === "Dashboard" ? <LayoutDashboard size={16} /> : t === "Accounts Ledger" ? <Wallet size={16} /> : t === "Vouchers" ? <CreditCard size={16} /> : <TrendingUp size={16} />} {t}
                  </button>
                ))}
              </div>
            )}

            {module === "Dashboard" && renderDashboard()}
            {module === "Security" && renderSecurity()}
            {module === "UI Settings" && currentUser?.role === "Admin" && renderUiSettings()}
            {module === "Accounting" && acctTab === "Dashboard" && renderDashboard()}
            {module === "Accounting" && acctTab === "Vouchers" && renderVouchers()}
            {module === "Accounting" && acctTab === "Accounts Ledger" && renderLedger()}
            {module === "Accounting" && acctTab === "Financial Reports" && renderReports()}
            {module === "Accounting" && acctTab === "Chart of Accounts" && renderChartOfAccounts()}
          </>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-lg px-4 py-3 text-center text-sm font-semibold text-white shadow-lg"
          style={{ background: "var(--ink)" }} role="status">{toast}</div>
      )}

      {acctForm && (
        <div className={overlayCls} role="dialog" aria-modal="true"><div className="flex min-h-full items-center justify-center">
          <div className="card w-full max-w-md p-5">
            <h2 className="text-lg font-bold">{acctForm.original ? "Edit Account" : "New Account"}</h2>
            <div className="mt-4 space-y-3">
              <div><label className="lbl">Account Code (empty = auto)</label><input className="inp mono" autoFocus placeholder="Leave empty to auto-generate related code" value={acctForm.code} onChange={(e) => setAcctForm({ ...acctForm, code: e.target.value })} /></div>
              <div><label className="lbl">Account Name</label><input className="inp" placeholder="e.g. Diesel Expense" value={acctForm.name} onChange={(e) => setAcctForm({ ...acctForm, name: e.target.value })} /></div>
              <div><label className="lbl">Under Head / Sub-Head (move)</label>
                <select className="inp" value={acctForm.parent} onChange={(e) => setAcctForm({ ...acctForm, parent: e.target.value })}>
                  <option value="">— Top level (no head) —</option>
                  {accounts.filter((a) => a.active !== false && a.code !== acctForm.original).map((a) => <option key={a.code} value={a.code}>{a.code} — {a.name} ({a.type})</option>)}
                </select></div>
              {!acctForm.parent && <div><label className="lbl">Type</label>
                <select className="inp" value={acctForm.type} onChange={(e) => setAcctForm({ ...acctForm, type: e.target.value })}>
                  {["Asset", "Liability", "Equity", "Income", "Expense"].map((t) => <option key={t}>{t}</option>)}
                </select></div>}
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={acctForm.isHead} onChange={(e) => setAcctForm({ ...acctForm, isHead: e.target.checked })} /> Head / Sub-Head only (no direct posting in vouchers)</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={acctForm.isBank} onChange={(e) => setAcctForm({ ...acctForm, isBank: e.target.checked })} /> Bank account</label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setAcctForm(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveAccount}>Save Account</button>
            </div>
          </div></div></div>
      )}
      {resetUser && (
        <div className={overlayCls} role="dialog" aria-modal="true">
          <div className="flex min-h-full items-center justify-center">
            <div className="card w-full max-w-md p-5">
              <h2 className="text-lg font-bold">Change Password</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">Set temporary password for {resetUser.name} ({resetUser.username}). User must change it on next login.</p>
              <div className="mt-4 space-y-3">
                <div><label className="lbl" htmlFor="reset-pw">Temporary Password</label>
                  <input id="reset-pw" type="password" className="inp" autoFocus placeholder="Min 6 characters" value={resetPw.next} onChange={(e) => setResetPw({ ...resetPw, next: e.target.value })} /></div>
                <div><label className="lbl" htmlFor="reset-pw2">Confirm Password</label>
                  <input id="reset-pw2" type="password" className="inp" placeholder="Repeat password" value={resetPw.confirm} onChange={(e) => setResetPw({ ...resetPw, confirm: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") submitAdminResetPassword(); }} /></div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={() => setResetUser(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={submitAdminResetPassword}>Set Password</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {confirm && (
        <div className={overlayCls} role="dialog" aria-modal="true">
          <div className="flex min-h-full items-center justify-center">
            <div className="card w-full max-w-md p-5">
              <h2 className="text-lg font-bold">{confirm.kind === "approve" ? "Approve" : "Reverse"} {confirm.voucher.no}?</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {confirm.kind === "approve"
                  ? `This locks the voucher against edits and posts Rs. ${fmt(totalOf(confirm.voucher))} to the accounts ledger.`
                  : `This creates an offsetting reversal voucher for Rs. ${fmt(totalOf(confirm.voucher))}. The original stays APPROVED.`}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
                <button className="btn btn-primary" disabled={busy}
                  onClick={() => (confirm.kind === "approve" ? doApprove(confirm.voucher) : doReverse(confirm.voucher))}>
                  {busy ? "Working…" : confirm.kind === "approve" ? "Approve" : "Create reversal"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {renderFormModal()}
      {renderViewModal()}
      {renderPrintModal()}
    </div>
  );
}
