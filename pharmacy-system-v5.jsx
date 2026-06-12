import { useState, useEffect, useRef } from "react";

// ─── LOCAL STORAGE ────────────────────────────────────────────────────────────
const LS = {
  get: (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set: (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} },
};

// ─── PERMISSIONS ──────────────────────────────────────────────────────────────
const ROLE_PERMISSIONS = {
  Admin:      ["all"],
  Pharmacist: ["sales","inventory","edit_medicine","suppliers","customers","reports"],
  Cashier:    ["sales"],
};

const ALL_PERMISSIONS = ["sales","inventory","edit_medicine","suppliers","customers","reports","settings","users_management"];
const PERM_LABELS = { all: "كل الصلاحيات", sales: "البيع", inventory: "المخزون", edit_medicine: "تعديل الأدوية", suppliers: "الموردون", customers: "العملاء", reports: "التقارير", settings: "الإعدادات", users_management: "إدارة المستخدمين" };

const hasPermission = (user, perm) => {
  if (!user) return false;
  const perms = user.permissions || ROLE_PERMISSIONS[user.role] || [];
  if (perms.includes("all")) return true;
  if (perm === "all") return false;
  return perms.includes(perm);
};

// ─── INITIAL DATA ─────────────────────────────────────────────────────────────
const INITIAL_DRUGS = [
  { id: 1, name: "بانادول",     active: "باراسيتامول",  price: 25,  cost: 15, qty: 120, minQty: 20, expiry: "2026-08-01", company: "GSK",         barcode: "6001234567890", category: "مسكنات",         supplierId: 1 },
  { id: 2, name: "أموكسيل",    active: "أموكسيسيلين",  price: 55,  cost: 32, qty: 8,   minQty: 15, expiry: "2025-06-15", company: "Pfizer",       barcode: "6001234567891", category: "مضادات حيوية",  supplierId: 2 },
  { id: 3, name: "كونكور",     active: "بيسوبرولول",   price: 78,  cost: 45, qty: 45,  minQty: 10, expiry: "2026-12-01", company: "Merck",        barcode: "6001234567892", category: "قلب وضغط",      supplierId: 1 },
  { id: 4, name: "زيثروماكس",  active: "أزيثروميسين",  price: 120, cost: 70, qty: 30,  minQty: 10, expiry: "2026-05-20", company: "Pfizer",       barcode: "6001234567893", category: "مضادات حيوية",  supplierId: 2 },
  { id: 5, name: "فولتارين",   active: "ديكلوفيناك",   price: 40,  cost: 22, qty: 60,  minQty: 15, expiry: "2027-03-10", company: "Novartis",     barcode: "6001234567894", category: "مسكنات",         supplierId: 3 },
  { id: 6, name: "أوميبرازول", active: "أوميبرازول",   price: 35,  cost: 18, qty: 90,  minQty: 20, expiry: "2026-09-01", company: "AstraZeneca", barcode: "6001234567895", category: "جهاز هضمي",     supplierId: 3 },
  { id: 7, name: "سيتامول",   active: "باراسيتامول",  price: 20,  cost: 12, qty: 200, minQty: 30, expiry: "2027-01-01", company: "EIPICO",       barcode: "6001234567896", category: "مسكنات",         supplierId: 1 },
  { id: 8, name: "أوغمنتين",  active: "أموكسيسيلين",  price: 95,  cost: 55, qty: 25,  minQty: 10, expiry: "2026-11-15", company: "GSK",          barcode: "6001234567897", category: "مضادات حيوية",  supplierId: 2 },
];

const INITIAL_SALES = [
  { id: 1, date: "2025-04-20", items: [{ name: "بانادول",    qty: 2, price: 25,  cost: 15 }], total: 50,  profit: 20,  payment: "cash", cashier: "أحمد", discount: 0 },
  { id: 2, date: "2025-04-21", items: [{ name: "كونكور",    qty: 1, price: 78,  cost: 45 }, { name: "أوميبرازول", qty: 1, price: 35, cost: 18 }], total: 113, profit: 50, payment: "visa", cashier: "منى", discount: 0 },
  { id: 3, date: "2025-04-22", items: [{ name: "فولتارين",  qty: 3, price: 40,  cost: 22 }], total: 120, profit: 54,  payment: "cash", cashier: "أحمد", discount: 0 },
  { id: 4, date: "2025-04-23", items: [{ name: "بانادول",   qty: 5, price: 25,  cost: 15 }, { name: "زيثروماكس", qty: 1, price: 120, cost: 70 }], total: 245, profit: 100, payment: "cash", cashier: "منى", discount: 0 },
];

const INITIAL_CUSTOMERS = [
  { id: 1, name: "محمد علي",      phone: "01012345678", chronic: ["ضغط","سكر"], lastVisit: "2025-04-23" },
  { id: 2, name: "فاطمة حسن",    phone: "01123456789", chronic: ["ضغط"],         lastVisit: "2025-04-21" },
  { id: 3, name: "خالد إبراهيم", phone: "01234567890", chronic: [],              lastVisit: "2025-04-18" },
];

const INITIAL_SUPPLIERS = [
  { id: 1, name: "شركة النيل للأدوية",            phone: "0225551234", address: "القاهرة، شارع التحرير 12",   company: "النيل فارما",          notes: "توريد أسبوعي كل ثلاثاء",   totalPaid: 5000, totalPurchases: 6500,  purchases: [{ id: 1, date: "2025-04-10", items: [{ name: "بانادول", qty: 100, cost: 15 }, { name: "كونكور", qty: 50, cost: 45 }], total: 3750, paid: 2500, note: "دفعة أولى" }, { id: 2, date: "2025-04-15", items: [{ name: "سيتامول", qty: 200, cost: 12 }], total: 2400, paid: 2500, note: "" }] },
  { id: 2, name: "الشركة المصرية للمستحضرات",     phone: "0235552345", address: "الجيزة، ميدان الهرم 5",      company: "EIPICO",               notes: "أسعار تنافسية - دفع 30 يوم", totalPaid: 4800, totalPurchases: 4800,  purchases: [{ id: 3, date: "2025-04-12", items: [{ name: "أموكسيل", qty: 30, cost: 32 }, { name: "أوغمنتين", qty: 20, cost: 55 }], total: 2060, paid: 2060, note: "مدفوع بالكامل" }] },
  { id: 3, name: "موردون نوفارتس الدولية",         phone: "0245553456", address: "الإسكندرية، كورنيش البحر 8", company: "Novartis Int.",        notes: "توريد شهري",                 totalPaid: 2000, totalPurchases: 3200,  purchases: [{ id: 4, date: "2025-04-18", items: [{ name: "فولتارين", qty: 60, cost: 22 }, { name: "أوميبرازول", qty: 80, cost: 18 }], total: 2760, paid: 2000, note: "دفعة جزئية" }] },
];

const INITIAL_USERS = [
  { id: 1, name: "د. سارة محمود",  role: "Admin",      username: "admin", password: "1234", avatar: "سم", permissions: ["all"],                                                                              isDefault: true },
  { id: 2, name: "أحمد صالح",      role: "Cashier",    username: "ahmed", password: "1234", avatar: "أص", permissions: ["sales"],                                                                            isDefault: false },
  { id: 3, name: "منى عبدالله",    role: "Pharmacist", username: "mona",  password: "1234", avatar: "مع", permissions: ["sales","inventory","edit_medicine","suppliers","customers","reports"],              isDefault: false },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const today = new Date().toISOString().split("T")[0];
const daysBefore = (d, days) => { const diff = (new Date(d) - new Date()) / 86400000; return diff <= days && diff >= 0; };
const isExpired = (d) => new Date(d) < new Date();
const fmt = (n) => Number(n || 0).toLocaleString("ar-EG");

// ─── TOAST ────────────────────────────────────────────────────────────────────
let _toastFn = null;
const toast = (msg, type = "success") => _toastFn?.(msg, type);
const ToastContainer = () => {
  const [toasts, setToasts] = useState([]);
  useEffect(() => { _toastFn = (msg, type) => { const id = Date.now(); setToasts(t => [...t, { id, msg, type }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200); }; }, []);
  const C = { success: "#00c97f", error: "#ef4444", warning: "#f59e0b", info: "#3b82f6" };
  const E = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  return <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
    {toasts.map(t => <div key={t.id} style={{ background: C[t.type], color: "#fff", borderRadius: 12, padding: "12px 22px", fontSize: 14, fontWeight: 600, boxShadow: "0 8px 24px rgba(0,0,0,.2)", animation: "slideDown .3s ease", fontFamily: "inherit", whiteSpace: "nowrap" }}>{E[t.type]} {t.msg}</div>)}
  </div>;
};

// ─── CONFIRM MODAL ────────────────────────────────────────────────────────────
const ConfirmModal = ({ msg, onConfirm, onCancel }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9000 }}>
    <div style={{ background: "#fff", borderRadius: 18, padding: "30px 28px", width: 340, textAlign: "center", boxShadow: "0 16px 48px rgba(0,0,0,.2)" }}>
      <div style={{ fontSize: 38, marginBottom: 12 }}>🗑️</div>
      <p style={{ margin: "0 0 22px", fontSize: 15, fontWeight: 600, color: "#1a2535" }}>{msg}</p>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onConfirm} style={{ flex: 1, background: "linear-gradient(135deg,#ef4444,#dc2626)", border: "none", borderRadius: 10, padding: 12, color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}>تأكيد الحذف</button>
        <button onClick={onCancel} style={{ flex: 1, background: "#f0f0f0", border: "none", borderRadius: 10, padding: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}>إلغاء</button>
      </div>
    </div>
  </div>
);

// ─── ICON ─────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 20, color = "currentColor" }) => {
  const P = {
    home:      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>,
    pos:       <><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></>,
    inventory: <><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></>,
    reports:   <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
    customers: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></>,
    suppliers: <><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></>,
    users:     <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="23" y1="11" x2="17" y2="11"/><line x1="20" y1="8" x2="20" y2="14"/></>,
    bell:      <><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></>,
    search:    <><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></>,
    plus:      <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
    trash:     <><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></>,
    printer:   <><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></>,
    logout:    <><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>,
    alert:     <><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
    check:     <polyline points="20 6 9 17 4 12"/>,
    x:         <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
    edit:      <><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
    cash:      <><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></>,
    profit:    <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></>,
    download:  <><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>,
    upload:    <><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></>,
    phone:     <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 012 1.18 2 2 0 014 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>,
    history:   <><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></>,
    lock:      <><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></>,
    shield:    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>,
    eye:       <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>,
    tag:       <><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{P[name]||null}</svg>;
};

// ─── STAT CARD ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, color, icon }) => (
  <div style={{ background: "#fff", borderRadius: 16, padding: "20px 18px", boxShadow: "0 2px 12px rgba(0,0,0,.06)", borderTop: `4px solid ${color}`, flex: 1, minWidth: 150 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div>
        <p style={{ color: "#888", fontSize: 12, margin: 0 }}>{label}</p>
        <p style={{ color: "#1a2535", fontSize: 20, fontWeight: 800, margin: "4px 0" }}>{value}</p>
        {sub && <p style={{ color, fontSize: 11, margin: 0 }}>{sub}</p>}
      </div>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={20} color={color} />
      </div>
    </div>
  </div>
);

// ─── RECEIPT MODAL ────────────────────────────────────────────────────────────
// ─── RECEIPT MODAL ────────────────────────────────────────────────────────────
const ReceiptModal = ({ sale, onClose }) => {
  const iframeRef = useRef(null);
  if (!sale) return null;

  // Build receipt HTML — works for both thermal 80mm and A4
  const buildReceiptHTML = () => `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8"/>
<title>فاتورة #${sale.id}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Tajawal', 'Arial', sans-serif; width: 72mm; font-size: 12px; direction: rtl; color: #000; }
  .center { text-align: center; }
  .logo { font-size: 22px; font-weight: 900; margin-bottom: 2px; }
  .sub { font-size: 10px; color: #555; margin-bottom: 2px; }
  .dashed { border-top: 1px dashed #000; margin: 5px 0; }
  .row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 11px; border-bottom: 1px dotted #eee; }
  .row-name { flex: 1; }
  .row-price { font-weight: 700; white-space: nowrap; margin-right: 4px; }
  .total-row { display: flex; justify-content: space-between; font-size: 14px; font-weight: 900; padding: 5px 0; }
  .discount-row { display: flex; justify-content: space-between; font-size: 11px; color: #c00; padding: 3px 0; }
  .badge { display: inline-block; border: 1px solid #000; border-radius: 3px; padding: 1px 5px; font-size: 10px; }
  .footer { text-align: center; font-size: 10px; color: #555; margin-top: 8px; line-height: 1.6; }
  .barcode-line { font-family: monospace; font-size: 9px; letter-spacing: 1px; text-align: center; margin-top: 4px; }
  @media print {
    @page { size: 80mm auto; margin: 3mm; }
    body { width: 74mm; }
  }
</style>
</head>
<body>
<div class="center">
  <div class="logo">💊 فارما برو</div>
  <div class="sub">صيدلية النيل — القاهرة</div>
  <div class="sub">Tel: 02-1234-5678</div>
</div>
<div class="dashed"></div>
<div class="center">
  <div style="font-size:11px; font-weight:700;">فاتورة رقم: #${sale.id}</div>
  <div class="sub">التاريخ: ${sale.date} | الوقت: ${new Date().toLocaleTimeString("ar-EG")}</div>
  <div class="sub">الكاشير: ${sale.cashier} &nbsp;|&nbsp; <span class="badge">${sale.payment === "cash" ? "كاش" : "فيزا"}</span></div>
</div>
<div class="dashed"></div>
${sale.items.map(i => `<div class="row"><span class="row-name">${i.name} × ${i.qty}</span><span class="row-price">${(i.price * i.qty).toLocaleString("ar-EG")} ج</span></div>`).join("")}
<div class="dashed"></div>
${sale.discount > 0 ? `<div class="discount-row"><span>خصم</span><span>- ${Number(sale.discount).toLocaleString("ar-EG")} ج</span></div>` : ""}
<div class="total-row"><span>الإجمالي</span><span style="color:#000;">${Number(sale.total).toLocaleString("ar-EG")} ج</span></div>
<div class="dashed"></div>
<div class="barcode-line">||||| ${String(sale.id).padStart(10,"0")} |||||</div>
<div class="footer">
  شكراً لزيارتكم 💊<br/>
  يسعدنا خدمتكم دائماً<br/>
  ${new Date().toLocaleDateString("ar-EG",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}
</div>
</body>
</html>`;

  const handlePrint = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(buildReceiptHTML());
    doc.close();
    // Wait for fonts/layout then print
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        toast("جاري الطباعة... 🖨️", "success");
      } catch (e) {
        toast("خطأ في الطباعة، تأكد من إعدادات المتصفح", "error");
      }
    }, 400);
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.65)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300 }}>
      {/* Hidden iframe for printing */}
      <iframe ref={iframeRef} title="receipt-print" style={{ display: "none", position: "absolute" }} />

      <div style={{ background: "#fff", borderRadius: 20, padding: 28, width: 380, maxHeight: "90vh", overflowY: "auto" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 32 }}>🧾</div>
          <h2 style={{ margin: "6px 0 2px", fontSize: 17, fontWeight: 800 }}>فاتورة #{sale.id}</h2>
          <p style={{ color: "#888", fontSize: 12, margin: 0 }}>{sale.date} · {sale.cashier} · <span style={{ background: sale.payment==="cash"?"#e0f7ec":"#e8f4fd", color: sale.payment==="cash"?"#00a368":"#3b82f6", borderRadius:5, padding:"1px 7px", fontSize:11, fontWeight:700 }}>{sale.payment==="cash"?"💵 كاش":"💳 فيزا"}</span></p>
        </div>

        {/* Items */}
        <div style={{ borderTop: "2px dashed #eee", borderBottom: "2px dashed #eee", padding: "10px 0", margin: "0 0 10px" }}>
          {sale.items.map((it, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13 }}>
              <span style={{ color: "#555" }}>{it.name} × {it.qty}</span>
              <span style={{ fontWeight: 600 }}>{fmt(it.price * it.qty)} ج</span>
            </div>
          ))}
        </div>

        {/* Discount */}
        {sale.discount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#ef4444", marginBottom: 4 }}>
            <span>خصم</span><span>- {fmt(sale.discount)} ج</span>
          </div>
        )}

        {/* Total */}
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 18, marginBottom: 6 }}>
          <span>الإجمالي</span>
          <span style={{ color: "#00c97f" }}>{fmt(sale.total)} ج</span>
        </div>

        {/* Profit line */}
        {sale.profit > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#8b5cf6", marginBottom: 14 }}>
            <span>الربح</span><span>{fmt(sale.profit)} ج</span>
          </div>
        )}

        {/* Barcode visual */}
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: "8px 12px", textAlign: "center", marginBottom: 16, border: "1px solid #eee" }}>
          <div style={{ fontFamily: "monospace", fontSize: 11, letterSpacing: 2, color: "#333", marginBottom: 3 }}>
            {"▌▌▌ " + String(sale.id).padStart(10,"0") + " ▌▌▌"}
          </div>
          <div style={{ fontSize: 9, color: "#aaa" }}>فاتورة #{sale.id}</div>
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={handlePrint}
            style={{ flex: 1, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: "12px 0", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}
          >
            <Icon name="printer" size={16} color="#fff" /> طباعة الإيصال
          </button>
          <button
            onClick={onClose}
            style={{ flex: 1, background: "#f0f0f0", border: "none", borderRadius: 10, padding: "12px 0", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── ACCESS DENIED ────────────────────────────────────────────────────────────
const AccessDenied = () => (
  <div style={{ textAlign: "center", padding: "80px 20px" }}>
    <div style={{ fontSize: 56, marginBottom: 16 }}>🔒</div>
    <h2 style={{ color: "#ef4444", fontSize: 22, fontWeight: 800 }}>ليس لديك صلاحية</h2>
    <p style={{ color: "#888", fontSize: 14 }}>هذه الصفحة متاحة للمستخدمين ذوي الصلاحيات المناسبة فقط</p>
  </div>
);

// ─── LOGIN ────────────────────────────────────────────────────────────────────
const Login = ({ onLogin, users }) => {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  const submit = () => {
    const user = users.find(x => x.username === u && x.password === p);
    if (user) onLogin(user); else setErr("اسم المستخدم أو كلمة المرور غلط");
  };
  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#0a2540,#1a4a6b 50%,#0d6b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Tajawal',sans-serif" }}>
      <div style={{ background: "rgba(255,255,255,.05)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 24, padding: "48px 40px", width: 380, boxShadow: "0 32px 80px rgba(0,0,0,.4)" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: "linear-gradient(135deg,#00c97f,#00a368)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", fontSize: 28 }}>💊</div>
          <h1 style={{ color: "#fff", fontSize: 24, fontWeight: 800, margin: 0 }}>فارما برو</h1>
          <p style={{ color: "rgba(255,255,255,.5)", margin: "4px 0 0", fontSize: 13 }}>نظام إدارة الصيدليات v3</p>
        </div>
        {err && <div style={{ background: "rgba(255,80,80,.15)", border: "1px solid rgba(255,80,80,.3)", borderRadius: 10, padding: "10px 14px", color: "#ff6b6b", marginBottom: 14, fontSize: 13, textAlign: "center" }}>{err}</div>}
        {[["اسم المستخدم", u, setU, "text"], ["كلمة المرور", p, setP, "password"]].map(([label, val, set, type]) => (
          <div key={label} style={{ marginBottom: 16 }}>
            <label style={{ color: "rgba(255,255,255,.6)", fontSize: 12, display: "block", marginBottom: 6 }}>{label}</label>
            <input type={type} value={val} onChange={e => set(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} style={{ width: "100%", background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 10, padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none", boxSizing: "border-box", direction: "ltr" }} />
          </div>
        ))}
        <button onClick={submit} style={{ width: "100%", background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 12, padding: 14, color: "#fff", fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginTop: 8 }}>دخول</button>
        <p style={{ textAlign: "center", color: "rgba(255,255,255,.3)", fontSize: 12, marginTop: 18 }}>admin / 1234 &nbsp;|&nbsp; ahmed / 1234 &nbsp;|&nbsp; mona / 1234</p>
      </div>
    </div>
  );
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
const Dashboard = ({ drugs, sales, suppliers, user }) => {
  const todaySales = sales.filter(s => s.date === today);
  const todayRev = todaySales.reduce((a, s) => a + s.total, 0);
  const todayProfit = todaySales.reduce((a, s) => a + (s.profit || 0), 0);
  const monthRev = sales.reduce((a, s) => a + s.total, 0);
  const monthProfit = sales.reduce((a, s) => a + (s.profit || 0), 0);
  const lowStock = drugs.filter(d => d.qty <= d.minQty);
  const expiringSoon = drugs.filter(d => daysBefore(d.expiry, 30));
  const supplierDebt = suppliers.reduce((a, s) => a + (s.totalPurchases - s.totalPaid), 0);
  const drugFreq = {}; sales.forEach(s => s.items.forEach(i => { drugFreq[i.name] = (drugFreq[i.name] || 0) + i.qty; }));
  const topDrug = Object.entries(drugFreq).sort((a, b) => b[1] - a[1])[0];
  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: "#1a2535", margin: 0 }}>مرحباً، {user.name} 👋</h2>
        <p style={{ color: "#888", margin: "3px 0 0", fontSize: 13 }}>{new Date().toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <StatCard label="مبيعات اليوم"   value={`${fmt(todayRev)} ج`}    sub={`${todaySales.length} فاتورة`}    color="#00c97f" icon="cash" />
        <StatCard label="أرباح اليوم"    value={`${fmt(todayProfit)} ج`}  sub="صافي الربح"                        color="#8b5cf6" icon="profit" />
        <StatCard label="أرباح الشهر"    value={`${fmt(monthProfit)} ج`}  sub={`من ${fmt(monthRev)} ج`}          color="#3b82f6" icon="reports" />
        <StatCard label="نقص مخزون"     value={lowStock.length}           sub="دواء تحت الحد"                    color="#f59e0b" icon="alert" />
        <StatCard label="ديون الموردين" value={`${fmt(supplierDebt)} ج`}  sub="إجمالي المتبقي"                  color="#ef4444" icon="suppliers" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <div style={{ background: "#fff", borderRadius: 16, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>⚠️ تنبيهات عاجلة</h3>
          {lowStock.length === 0 && expiringSoon.length === 0 ? <p style={{ color: "#00c97f", fontSize: 13 }}>✅ كل شيء تمام!</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 7, maxHeight: 220, overflowY: "auto" }}>
              {lowStock.map(d => <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "#fff8e1", borderRadius: 9, padding: "9px 11px" }}><span>📦</span><div><p style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>{d.name}</p><p style={{ margin: 0, fontSize: 11, color: "#888" }}>باقي {d.qty} (الحد: {d.minQty})</p></div></div>)}
              {expiringSoon.map(d => <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "#fff0f0", borderRadius: 9, padding: "9px 11px" }}><span>🔴</span><div><p style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>{d.name}</p><p style={{ margin: 0, fontSize: 11, color: "#888" }}>ينتهي {d.expiry}</p></div></div>)}
            </div>
          )}
        </div>
        <div style={{ background: "#fff", borderRadius: 16, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>🧾 آخر المبيعات</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {sales.slice(-5).reverse().map(s => (
              <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 11px", background: "#f8fafc", borderRadius: 9 }}>
                <div><p style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>فاتورة #{s.id}</p><p style={{ margin: 0, fontSize: 11, color: "#888" }}>{s.date} · {s.cashier}</p></div>
                <div style={{ textAlign: "left" }}><p style={{ margin: 0, fontWeight: 700, color: "#00c97f", fontSize: 13 }}>{fmt(s.total)} ج</p><p style={{ margin: 0, fontSize: 10, color: "#8b5cf6" }}>ربح: {fmt(s.profit || 0)} ج</p></div>
              </div>
            ))}
          </div>
        </div>
        {topDrug && <div style={{ background: "linear-gradient(135deg,#0a2540,#1a4a6b)", borderRadius: 16, padding: 18, color: "#fff" }}>
          <p style={{ margin: "0 0 4px", fontSize: 12, color: "rgba(255,255,255,.5)" }}>الأكثر مبيعًا</p>
          <p style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>💊 {topDrug[0]}</p>
          <p style={{ margin: 0, color: "#00c97f", fontSize: 13 }}>{topDrug[1]} وحدة</p>
        </div>}
        <div style={{ background: "#fff", borderRadius: 16, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700 }}>📈 ملخص الأرباح</h3>
          {[["هامش الربح", monthRev > 0 ? ((monthProfit / monthRev) * 100).toFixed(1) + "%" : "0%", "#00c97f","#f0faf6"],
            ["متوسط ربح الفاتورة", sales.length ? fmt((monthProfit / sales.length).toFixed(0)) + " ج" : "0 ج", "#8b5cf6","#f0f0ff"],
            ["إجمالي الفواتير", sales.length, "#f59e0b","#fff8e1"]].map(([l,v,c,bg]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", background: bg, borderRadius: 9, padding: "9px 13px", marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: "#666" }}>{l}</span><span style={{ fontWeight: 700, color: c }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── POS ──────────────────────────────────────────────────────────────────────
const POS = ({ drugs, setDrugs, sales, setSales, user }) => {
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("cash");
  const [discount, setDiscount] = useState(0);
  const [showReceipt, setShowReceipt] = useState(null);
  const [showAlts, setShowAlts] = useState(null);
  const [scanMode, setScanMode] = useState(false);        // باركود سكان مود
  const [lastScanTime, setLastScanTime] = useState(0);    // لاكتشاف السكانر التلقائي
  const [scanBuffer, setScanBuffer] = useState("");       // بافر الباركود
  const searchRef = useRef(null);
  const scanBufferRef = useRef("");
  const scanTimerRef = useRef(null);

  useEffect(() => { searchRef.current?.focus(); }, []);

  // Barcode scanner detection: scanners type fast (< 50ms between chars) + Enter at end
  useEffect(() => {
    const handleKeyDown = (e) => {
      const now = Date.now();

      // F2 = focus search
      if (e.key === "F2") { e.preventDefault(); searchRef.current?.focus(); return; }
      // Escape = clear cart
      if (e.key === "Escape") { setSearch(""); setCart([]); setDiscount(0); return; }
      // F3 = toggle scan mode
      if (e.key === "F3") { e.preventDefault(); setScanMode(m => { toast(m ? "تم إيقاف وضع الباركود" : "✅ وضع الباركود مفعّل — امسح الآن", m ? "info" : "success"); return !m; }); return; }

      // Barcode scanner auto-detection: chars arrive very fast with Enter at end
      if (e.key === "Enter" && scanBufferRef.current.length >= 6) {
        const code = scanBufferRef.current.trim();
        scanBufferRef.current = "";
        clearTimeout(scanTimerRef.current);
        if (code) {
          const drug = drugs.find(d => d.barcode === code || d.barcode.includes(code));
          if (drug) {
            addToCart(drug);
            setSearch("");
            toast(`✅ تم إضافة: ${drug.name}`, "success");
          } else {
            toast(`⚠️ لم يُعثر على باركود: ${code}`, "warning");
            setSearch(code);
          }
        }
        return;
      }

      // Accumulate barcode buffer when typing speed < 60ms (scanner behavior)
      if (e.key.length === 1 && (now - lastScanTime < 60 || scanBufferRef.current.length > 0)) {
        if (document.activeElement !== searchRef.current) {
          e.preventDefault();
          scanBufferRef.current += e.key;
          setLastScanTime(now);
          clearTimeout(scanTimerRef.current);
          // Reset buffer after 200ms of inactivity
          scanTimerRef.current = setTimeout(() => {
            if (scanBufferRef.current.length < 6) scanBufferRef.current = "";
          }, 200);
        }
      }
      setLastScanTime(now);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => { window.removeEventListener("keydown", handleKeyDown); clearTimeout(scanTimerRef.current); };
  }, [drugs, lastScanTime]);

  // Manual barcode search: if typed value exactly matches a barcode → auto add
  const handleSearchChange = (val) => {
    setSearch(val);
    if (val.length >= 8) {
      const exactMatch = drugs.find(d => d.barcode === val.trim());
      if (exactMatch) {
        addToCart(exactMatch);
        setSearch("");
        toast(`✅ باركود: ${exactMatch.name}`, "success");
      }
    }
  };

  const filtered = search.length > 1
    ? drugs.filter(d =>
        d.name.includes(search) ||
        (d.barcode && d.barcode.includes(search)) ||
        d.active.includes(search) ||
        d.company.includes(search)
      )
    : [];

  const addToCart = (drug) => {
    if (drug.qty <= 0) {
      const alts = drugs.filter(d => d.active === drug.active && d.id !== drug.id && d.qty > 0);
      setShowAlts({ drug, alts });
      return;
    }
    setCart(c => {
      const ex = c.find(i => i.id === drug.id);
      if (ex) {
        if (ex.qty >= drug.qty) { toast("الكمية المتوفرة وصلت للحد الأقصى", "warning"); return c; }
        return c.map(i => i.id === drug.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...c, { ...drug, qty: 1 }];
    });
    setSearch("");
  };

  const removeFromCart = id => setCart(c => c.filter(i => i.id !== id));
  const updateQty = (id, q) => {
    const n = parseInt(q);
    const drug = drugs.find(d => d.id === id);
    if (n <= 0) return removeFromCart(id);
    if (drug && n > drug.qty) { toast(`المتوفر: ${drug.qty} فقط`, "warning"); return; }
    setCart(c => c.map(i => i.id === id ? { ...i, qty: n } : i));
  };
  const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const totalCost = cart.reduce((a, i) => a + (i.cost || 0) * i.qty, 0);
  const total = subtotal - discount;
  const profit = total - totalCost;
  const checkout = () => {
    if (!cart.length) return toast("السلة فارغة", "warning");
    const sale = { id: Date.now(), date: today, items: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price, cost: i.cost || 0 })), total, profit, payment, cashier: user.name, discount };
    setSales(s => [...s, sale]);
    setDrugs(d => d.map(drug => { const item = cart.find(c => c.id === drug.id); return item ? { ...drug, qty: drug.qty - item.qty } : drug; }));
    setShowReceipt(sale); setCart([]); setDiscount(0); toast("تم البيع بنجاح 🎉", "success");
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 330px", gap: 18, height: "calc(100vh - 120px)" }}>
      {showAlts && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: 26, width: 400 }}>
            <h3 style={{ margin: "0 0 6px", fontWeight: 800 }}>💊 بدائل {showAlts.drug.name}</h3>
            <p style={{ color: "#888", fontSize: 12, margin: "0 0 14px" }}>المادة الفعالة: {showAlts.drug.active}</p>
            {showAlts.alts.length === 0
              ? <p style={{ color: "#888", textAlign: "center" }}>لا توجد بدائل متوفرة</p>
              : showAlts.alts.map(alt => (
                <div key={alt.id} onClick={() => { addToCart(alt); setShowAlts(null); }}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f0faf6", borderRadius: 11, padding: "12px 15px", cursor: "pointer", marginBottom: 8, border: "2px solid transparent" }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "#00c97f"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "transparent"}>
                  <div><p style={{ margin: 0, fontWeight: 700, fontSize: 13 }}>{alt.name}</p><p style={{ margin: 0, fontSize: 11, color: "#888" }}>{alt.company} · {alt.qty} وحدة</p></div>
                  <span style={{ fontWeight: 800, color: "#00c97f" }}>{alt.price} ج</span>
                </div>
              ))}
            <button onClick={() => setShowAlts(null)} style={{ width: "100%", marginTop: 10, background: "#f0f0f0", border: "none", borderRadius: 10, padding: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>إلغاء</button>
          </div>
        </div>
      )}
      {showReceipt && <ReceiptModal sale={showReceipt} onClose={() => setShowReceipt(null)} />}

      {/* Left panel: search + products */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, overflow: "hidden" }}>

        {/* Search bar with barcode mode indicator */}
        <div style={{ background: "#fff", borderRadius: 12, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, border: `2px solid ${scanMode ? "#00c97f" : "#e8ecf0"}`, transition: "border-color .2s" }}>
          <Icon name="search" size={17} color={scanMode ? "#00c97f" : "#aaa"} />
          <input
            ref={searchRef}
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            placeholder={scanMode ? "🔍 وضع الباركود — امسح أو اكتب..." : "ابحث بالاسم أو الباركود أو المادة الفعالة... (F2)"}
            style={{ flex: 1, border: "none", outline: "none", fontSize: 13, fontFamily: "inherit", background: "transparent" }}
          />
          {search && <button onClick={() => setSearch("")} style={{ background: "none", border: "none", cursor: "pointer" }}><Icon name="x" size={15} color="#aaa" /></button>}
          {/* Barcode toggle button */}
          <button
            onClick={() => setScanMode(m => { toast(m ? "تم إيقاف وضع الباركود" : "✅ وضع الباركود مفعّل", m ? "info" : "success"); return !m; })}
            title="تفعيل/إيقاف وضع الباركود (F3)"
            style={{ background: scanMode ? "#e0f7ec" : "#f0f0f0", border: `1.5px solid ${scanMode ? "#00c97f" : "#ddd"}`, borderRadius: 8, padding: "5px 10px", cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 700, color: scanMode ? "#00a368" : "#888", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 4 }}
          >
            <span style={{ fontSize: 13 }}>▌▌</span> {scanMode ? "باركود ON" : "باركود"}
          </button>
        </div>

        {/* Keyboard shortcuts hint */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[["F2","فوكس البحث"],["F3","وضع الباركود"],["Esc","مسح السلة"]].map(([k,l]) => (
            <div key={k} style={{ background: "#fff", border: "1px solid #e8ecf0", borderRadius: 7, padding: "3px 8px", fontSize: 10, color: "#888" }}>
              <span style={{ background: "#f0f0f0", borderRadius: 4, padding: "1px 5px", fontFamily: "monospace", fontWeight: 700, color: "#333", marginLeft: 4 }}>{k}</span>{l}
            </div>
          ))}
        </div>

        {/* Search results dropdown */}
        {filtered.length > 0 && (
          <div style={{ background: "#fff", borderRadius: 13, boxShadow: "0 8px 30px rgba(0,0,0,.12)", overflow: "hidden", zIndex: 10 }}>
            {filtered.map(d => (
              <div key={d.id} onClick={() => addToCart(d)}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 15px", cursor: "pointer", borderBottom: "1px solid #f5f5f5" }}
                onMouseEnter={e => e.currentTarget.style.background = "#f0faf6"}
                onMouseLeave={e => e.currentTarget.style.background = ""}>
                <div>
                  <p style={{ margin: 0, fontWeight: 700, color: "#1a2535", fontSize: 13 }}>{d.name}</p>
                  <p style={{ margin: 0, color: "#888", fontSize: 11 }}>{d.active} · {d.company}</p>
                  <p style={{ margin: 0, color: "#aaa", fontSize: 10, fontFamily: "monospace" }}>📦 {d.barcode}</p>
                </div>
                <div style={{ textAlign: "left" }}>
                  <p style={{ margin: 0, fontWeight: 800, color: "#00c97f", fontSize: 14 }}>{d.price} ج</p>
                  <p style={{ margin: 0, color: d.qty <= d.minQty ? "#ef4444" : "#888", fontSize: 10 }}>متوفر: {d.qty}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Drug grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(145px,1fr))", gap: 10, overflowY: "auto", flex: 1 }}>
          {drugs.filter(() => !search).slice(0, 16).map(d => (
            <div key={d.id} onClick={() => addToCart(d)}
              style={{ background: "#fff", borderRadius: 13, padding: 13, cursor: "pointer", boxShadow: "0 2px 10px rgba(0,0,0,.05)", border: `2px solid ${d.qty <= d.minQty ? "#fde68a" : "#eef0f3"}`, transition: "all .15s", position: "relative" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,201,127,.15)"; e.currentTarget.style.borderColor = "#00c97f"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,.05)"; e.currentTarget.style.borderColor = d.qty <= d.minQty ? "#fde68a" : "#eef0f3"; }}>
              {d.qty <= d.minQty && <div style={{ position: "absolute", top: 7, left: 7, background: "#ef4444", color: "#fff", borderRadius: 5, padding: "1px 5px", fontSize: 9, fontWeight: 700 }}>نقص</div>}
              <div style={{ fontSize: 24, marginBottom: 6 }}>💊</div>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 12, color: "#1a2535" }}>{d.name}</p>
              <p style={{ margin: "2px 0 0", color: "#888", fontSize: 10 }}>{d.category}</p>
              <p style={{ margin: "5px 0 0", fontWeight: 800, color: "#00c97f", fontSize: 13 }}>{d.price} ج</p>
              <p style={{ margin: "2px 0 0", color: d.qty <= d.minQty ? "#ef4444" : "#aaa", fontSize: 10 }}>{d.qty} وحدة</p>
              {/* Barcode under card */}
              <p style={{ margin: "4px 0 0", color: "#ccc", fontSize: 8, fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.barcode}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: "#fff", borderRadius: 16, padding: 18, boxShadow: "0 4px 24px rgba(0,0,0,.07)", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>🛒 الفاتورة</h3>
          {cart.length > 0 && <button onClick={() => setCart([])} style={{ background: "#fff0f0", border: "none", borderRadius: 7, padding: "3px 9px", color: "#ef4444", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>مسح الكل</button>}
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {cart.length === 0 ? <div style={{ textAlign: "center", color: "#ccc", marginTop: 40 }}><p style={{ fontSize: 32 }}>🧾</p><p style={{ fontSize: 12 }}>أضف أدوية للفاتورة</p><p style={{ fontSize: 10, color: "#ddd" }}>F2 للبحث · Esc مسح الكل</p></div> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {cart.map(item => (
                <div key={item.id} style={{ background: "#f8fafc", borderRadius: 11, padding: "9px 11px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <p style={{ margin: 0, fontWeight: 600, fontSize: 12, color: "#1a2535" }}>{item.name}</p>
                    <button onClick={() => removeFromCart(item.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Icon name="x" size={14} color="#ef4444" /></button>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 5 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <button onClick={() => updateQty(item.id, item.qty - 1)} style={{ width: 22, height: 22, borderRadius: 5, background: "#eee", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>−</button>
                      <span style={{ minWidth: 22, textAlign: "center", fontSize: 12, fontWeight: 600 }}>{item.qty}</span>
                      <button onClick={() => updateQty(item.id, item.qty + 1)} style={{ width: 22, height: 22, borderRadius: 5, background: "#e0f7ec", border: "none", cursor: "pointer", fontWeight: 700, color: "#00c97f", fontSize: 13 }}>+</button>
                    </div>
                    <div style={{ textAlign: "left" }}>
                      <p style={{ margin: 0, fontWeight: 700, color: "#00c97f", fontSize: 12 }}>{fmt(item.price * item.qty)} ج</p>
                      <p style={{ margin: 0, fontSize: 9, color: "#8b5cf6" }}>ربح: {fmt((item.price - (item.cost || 0)) * item.qty)} ج</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={{ borderTop: "1px solid #f0f0f0", paddingTop: 13, marginTop: 8 }}>
          <div style={{ marginBottom: 9 }}>
            <label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>خصم (ج)</label>
            <input type="number" value={discount} min={0} onChange={e => setDiscount(Number(e.target.value))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "7px 10px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit" }} />
          </div>
          <div style={{ display: "flex", gap: 7, marginBottom: 10 }}>
            {["cash","visa"].map(m => <button key={m} onClick={() => setPayment(m)} style={{ flex: 1, padding: "8px", borderRadius: 9, border: `2px solid ${payment === m ? "#00c97f" : "#e0e0e0"}`, background: payment === m ? "#e0f7ec" : "#fff", color: payment === m ? "#00a368" : "#888", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 12 }}>{m === "cash" ? "💵 كاش" : "💳 فيزا"}</button>)}
          </div>
          {[["المجموع", fmt(subtotal) + " ج", "#888"],discount > 0 ? ["خصم","- " + fmt(discount) + " ج","#ef4444"] : null,["💰 الربح المتوقع", fmt(profit) + " ج","#8b5cf6"]].filter(Boolean).map(([l,v,c]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", marginBottom: 3, fontSize: 12, color: c }}><span>{l}</span><span style={{ fontWeight: 600 }}>{v}</span></div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: 17, fontWeight: 800 }}><span>الإجمالي</span><span style={{ color: "#00c97f" }}>{fmt(total)} ج</span></div>
          <button onClick={checkout} style={{ width: "100%", background: cart.length === 0 ? "#ccc" : "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 11, padding: "14px", color: "#fff", fontSize: 14, fontWeight: 800, cursor: cart.length === 0 ? "not-allowed" : "pointer", fontFamily: "inherit" }}>✅ إتمام البيع</button>
        </div>
      </div>
    </div>
  );
};

// ─── INVENTORY ────────────────────────────────────────────────────────────────
const Inventory = ({ drugs, setDrugs, suppliers, user }) => {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editDrug, setEditDrug] = useState(null);
  const [filterCat, setFilterCat] = useState("الكل");
  const [confirmDel, setConfirmDel] = useState(null);
  const canEdit = hasPermission(user, "edit_medicine");
  const emptyForm = { name: "", active: "", price: "", cost: "", qty: "", minQty: "10", expiry: "", company: "", barcode: "", category: "", supplierId: "" };
  const [form, setForm] = useState(emptyForm);
  const cats = ["الكل", ...new Set(drugs.map(d => d.category).filter(Boolean))];
  const filtered = drugs.filter(d => (d.name.includes(search) || d.active.includes(search) || d.company.includes(search)) && (filterCat === "الكل" || d.category === filterCat));
  const openAdd = () => { if (!canEdit) return toast("ليس لديك صلاحية التعديل","error"); setForm(emptyForm); setEditDrug(null); setShowForm(true); };
  const openEdit = d => { if (!canEdit) return toast("ليس لديك صلاحية التعديل","error"); setForm({ ...d, price: String(d.price), cost: String(d.cost), qty: String(d.qty), minQty: String(d.minQty), supplierId: String(d.supplierId || "") }); setEditDrug(d); setShowForm(true); };
  const save = () => {
    if (!form.name || !form.price) return toast("أدخل الاسم والسعر","warning");
    const drug = { ...form, id: editDrug ? editDrug.id : Date.now(), price: Number(form.price), cost: Number(form.cost), qty: Number(form.qty), minQty: Number(form.minQty), supplierId: Number(form.supplierId) || null };
    if (editDrug) setDrugs(d => d.map(x => x.id === editDrug.id ? drug : x));
    else setDrugs(d => [...d, drug]);
    setShowForm(false); toast(editDrug ? "تم التعديل ✅" : "تم الإضافة ✅", "success");
  };
  const del = id => { if (!canEdit) return toast("ليس لديك صلاحية الحذف","error"); setConfirmDel(id); };
  const doDelete = () => { setDrugs(d => d.filter(x => x.id !== confirmDel)); setConfirmDel(null); toast("تم حذف الدواء","info"); };
  const rowBg = d => isExpired(d.expiry) ? "#fff0f0" : daysBefore(d.expiry, 30) ? "#fffbf0" : d.qty <= d.minQty ? "#fffbf0" : "#fff";
  return (
    <div>
      {confirmDel && <ConfirmModal msg="هل تريد حذف هذا الدواء نهائياً؟" onConfirm={doDelete} onCancel={() => setConfirmDel(null)} />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#1a2535" }}>📦 إدارة المخزون</h2>
        <button onClick={openAdd} style={{ display: "flex", alignItems: "center", gap: 7, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: "9px 16px", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>
          <Icon name="plus" size={15} color="#fff" /> إضافة دواء
        </button>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو المادة الفعالة أو الشركة..." style={{ flex: 1, minWidth: 200, border: "2px solid #e8ecf0", borderRadius: 10, padding: "9px 13px", fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
        {cats.map(c => <button key={c} onClick={() => setFilterCat(c)} style={{ padding: "7px 12px", borderRadius: 18, border: `2px solid ${filterCat === c ? "#00c97f" : "#e0e0e0"}`, background: filterCat === c ? "#e0f7ec" : "#fff", color: filterCat === c ? "#00a368" : "#666", fontWeight: filterCat === c ? 700 : 400, cursor: "pointer", fontFamily: "inherit", fontSize: 11 }}>{c}</button>)}
      </div>
      <div style={{ background: "#fff", borderRadius: 15, boxShadow: "0 2px 12px rgba(0,0,0,.06)", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", direction: "rtl" }}>
          <thead><tr style={{ background: "#f8fafc" }}>{["الاسم","المادة الفعالة","السعر","التكلفة","الربح","الكمية","الحد","الانتهاء","المورد","الحالة",""].map(h => <th key={h} style={{ padding: "9px 11px", textAlign: "right", fontSize: 11, color: "#888", fontWeight: 600, borderBottom: "1px solid #f0f0f0" }}>{h}</th>)}</tr></thead>
          <tbody>
            {filtered.map(d => {
              const sup = suppliers.find(s => s.id === d.supplierId);
              return (
                <tr key={d.id} style={{ background: rowBg(d), borderBottom: "1px solid #f5f5f5" }}>
                  <td style={{ padding: "10px 11px", fontWeight: 700, fontSize: 13, color: "#1a2535" }}>{d.name}</td>
                  <td style={{ padding: "10px 11px", fontSize: 12, color: "#666" }}>{d.active}</td>
                  <td style={{ padding: "10px 11px", fontWeight: 600, color: "#00c97f", fontSize: 13 }}>{d.price} ج</td>
                  <td style={{ padding: "10px 11px", fontSize: 12, color: "#888" }}>{d.cost} ج</td>
                  <td style={{ padding: "10px 11px", fontSize: 12, color: "#8b5cf6", fontWeight: 600 }}>{d.price - d.cost} ج</td>
                  <td style={{ padding: "10px 11px" }}><span style={{ background: d.qty <= d.minQty ? "#fff0f0" : "#e0f7ec", color: d.qty <= d.minQty ? "#ef4444" : "#00a368", borderRadius: 7, padding: "2px 8px", fontSize: 12, fontWeight: 700 }}>{d.qty}</span></td>
                  <td style={{ padding: "10px 11px", fontSize: 12, color: "#888" }}>{d.minQty}</td>
                  <td style={{ padding: "10px 11px", fontSize: 11, color: isExpired(d.expiry) ? "#ef4444" : daysBefore(d.expiry, 30) ? "#f59e0b" : "#666" }}>{d.expiry}</td>
                  <td style={{ padding: "10px 11px", fontSize: 11, color: "#555" }}>{sup ? sup.name.split(" ").slice(0, 2).join(" ") : "—"}</td>
                  <td style={{ padding: "10px 11px" }}>
                    {isExpired(d.expiry) ? <span style={{ background: "#fff0f0", color: "#ef4444", borderRadius: 5, padding: "2px 7px", fontSize: 10 }}>منتهي</span>
                      : daysBefore(d.expiry, 30) ? <span style={{ background: "#fff8e1", color: "#f59e0b", borderRadius: 5, padding: "2px 7px", fontSize: 10 }}>قريب الانتهاء</span>
                      : d.qty <= d.minQty ? <span style={{ background: "#fff8e1", color: "#f59e0b", borderRadius: 5, padding: "2px 7px", fontSize: 10 }}>نقص</span>
                      : <span style={{ background: "#e0f7ec", color: "#00a368", borderRadius: 5, padding: "2px 7px", fontSize: 10 }}>جيد</span>}
                  </td>
                  <td style={{ padding: "10px 11px" }}>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button onClick={() => openEdit(d)} style={{ background: "#e8f4fd", border: "none", borderRadius: 6, padding: "5px 7px", cursor: "pointer" }}><Icon name="edit" size={12} color="#3b82f6" /></button>
                      <button onClick={() => del(d.id)} style={{ background: "#fff0f0", border: "none", borderRadius: 6, padding: "5px 7px", cursor: "pointer" }}><Icon name="trash" size={12} color="#ef4444" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: 26, width: 520, maxHeight: "90vh", overflowY: "auto" }}>
            <h3 style={{ margin: "0 0 18px", fontSize: 16, fontWeight: 800 }}>{editDrug ? "تعديل دواء" : "إضافة دواء"}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11 }}>
              {[["name","الاسم التجاري"],["active","المادة الفعالة"],["price","السعر"],["cost","التكلفة"],["qty","الكمية"],["minQty","الحد الأدنى"],["company","الشركة"],["barcode","الباركود"],["category","الصنف"],["expiry","تاريخ الانتهاء"]].map(([k,l]) => (
                <div key={k}><label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>{l}</label>
                  <input type={k === "expiry" ? "date" : ["price","cost","qty","minQty"].includes(k) ? "number" : "text"} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "9px 11px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit", outline: "none" }} /></div>
              ))}
              <div><label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>المورد الأساسي</label>
                <select value={form.supplierId} onChange={e => setForm(f => ({ ...f, supplierId: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "9px 11px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit", outline: "none" }}>
                  <option value="">— اختر —</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            {form.price && form.cost && <div style={{ marginTop: 10, background: "#f0faf6", borderRadius: 9, padding: "9px 13px", display: "flex", justifyContent: "space-between" }}><span style={{ fontSize: 12, color: "#666" }}>الربح لكل وحدة</span><span style={{ fontWeight: 700, color: "#00c97f" }}>{Number(form.price) - Number(form.cost)} ج</span></div>}
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button onClick={save} style={{ flex: 1, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: 13, color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>حفظ</button>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, background: "#f0f0f0", border: "none", borderRadius: 10, padding: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── SUPPLIERS (FULL) ─────────────────────────────────────────────────────────
const Suppliers = ({ suppliers, setSuppliers, drugs, setDrugs }) => {
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editSupplier, setEditSupplier] = useState(null);
  const [showPurchase, setShowPurchase] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "", company: "", notes: "" });
  const [purchase, setPurchase] = useState({ items: [], note: "", paid: "" });
  const [purchItem, setPurchItem] = useState({ name: "", qty: "", cost: "" });
  const [confirmDel, setConfirmDel] = useState(null);

  const openAdd = () => { setEditSupplier(null); setForm({ name: "", phone: "", address: "", company: "", notes: "" }); setShowForm(true); };
  const openEdit = s => { setEditSupplier(s); setForm({ name: s.name, phone: s.phone, address: s.address || "", company: s.company || "", notes: s.notes || "" }); setShowForm(true); };
  const saveSupplier = () => {
    if (!form.name || !form.phone) return toast("أدخل الاسم والهاتف","warning");
    if (editSupplier) {
      setSuppliers(s => s.map(x => x.id === editSupplier.id ? { ...x, ...form } : x));
      setShowForm(false); toast("تم تعديل بيانات المورد ✅","success");
    } else {
      setSuppliers(s => [...s, { id: Date.now(), ...form, totalPaid: 0, totalPurchases: 0, purchases: [] }]);
      setShowForm(false); toast("تم إضافة المورد ✅","success");
    }
  };
  const del = id => setConfirmDel(id);
  const doDelete = () => { setSuppliers(s => s.filter(x => x.id !== confirmDel)); setConfirmDel(null); toast("تم حذف المورد","info"); };

  const addPurchItem = () => {
    if (!purchItem.name || !purchItem.qty || !purchItem.cost) return;
    setPurchase(p => ({ ...p, items: [...p.items, { ...purchItem, qty: Number(purchItem.qty), cost: Number(purchItem.cost) }] }));
    setPurchItem({ name: "", qty: "", cost: "" });
  };

  const savePurchase = () => {
    if (!purchase.items.length) return toast("أضف أصناف للفاتورة","warning");
    const total = purchase.items.reduce((a, i) => a + i.qty * i.cost, 0);
    const paid = Number(purchase.paid) || 0;
    const newP = { id: Date.now(), date: today, items: purchase.items, total, paid, note: purchase.note };
    // Update supplier
    setSuppliers(s => s.map(x => x.id === selected.id ? { ...x, totalPurchases: x.totalPurchases + total, totalPaid: x.totalPaid + paid, purchases: [...(x.purchases || []), newP] } : x));
    // Update drug stock
    setDrugs(d => d.map(drug => { const item = purchase.items.find(i => i.name === drug.name); return item ? { ...drug, qty: drug.qty + item.qty, cost: item.cost } : drug; }));
    setShowPurchase(false); setPurchase({ items: [], note: "", paid: "" });
    toast("تم تسجيل فاتورة الشراء وتحديث المخزون ✅","success");
    setSelected(s => s ? suppliers.find(x => x.id === s.id) : null);
  };

  const totalDebt = s => (s.totalPurchases || 0) - (s.totalPaid || 0);

  // Supplier detail view
  if (selected) {
    const sup = suppliers.find(x => x.id === selected.id) || selected;
    const debt = totalDebt(sup);
    const linkedDrugs = drugs.filter(d => d.supplierId === sup.id);
    return (
      <div>
        <button onClick={() => setSelected(null)} style={{ display: "flex", alignItems: "center", gap: 7, background: "#f0f0f0", border: "none", borderRadius: 9, padding: "8px 14px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginBottom: 18, fontSize: 13 }}>← العودة للقائمة</button>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 18 }}>
          <div style={{ background: "#fff", borderRadius: 16, padding: 20, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#1a2535" }}>🏭 {sup.name}</p>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#888" }}>{sup.company}</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <a href={`tel:${sup.phone}`} style={{ background: "#e0f7ec", borderRadius: 9, padding: "7px 10px", display: "flex", alignItems: "center", gap: 5, color: "#00a368", textDecoration: "none", fontSize: 12, fontWeight: 700 }}><Icon name="phone" size={14} color="#00a368" /> اتصال</a>
                <a href={`https://wa.me/${sup.phone.replace(/[^0-9]/g,"")}`} target="_blank" rel="noreferrer" style={{ background: "#e8f4fd", borderRadius: 9, padding: "7px 10px", display: "flex", alignItems: "center", gap: 5, color: "#3b82f6", textDecoration: "none", fontSize: 12, fontWeight: 700 }}>واتساب 💬</a>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 14 }}>
              {[["📍 العنوان", sup.address || "—"],["📞 الهاتف", sup.phone],["📝 ملاحظات", sup.notes || "—"]].map(([l,v]) => (
                <div key={l} style={{ background: "#f8fafc", borderRadius: 9, padding: "9px 12px" }}><p style={{ margin: 0, fontSize: 10, color: "#aaa" }}>{l}</p><p style={{ margin: "2px 0 0", fontSize: 12, fontWeight: 600, color: "#333" }}>{v}</p></div>
              ))}
            </div>
          </div>
          <div style={{ background: "#fff", borderRadius: 16, padding: 20, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>💰 الحسابات</h3>
            {[["إجمالي المشتريات", fmt(sup.totalPurchases) + " ج","#3b82f6","#e8f4fd"],["إجمالي المدفوع", fmt(sup.totalPaid) + " ج","#00c97f","#e0f7ec"],["المتبقي (الديون)", fmt(debt) + " ج", debt > 0 ? "#ef4444" : "#00c97f", debt > 0 ? "#fff0f0" : "#e0f7ec"]].map(([l,v,c,bg]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", background: bg, borderRadius: 9, padding: "9px 13px", marginBottom: 8 }}><span style={{ fontSize: 12, color: "#666" }}>{l}</span><span style={{ fontWeight: 800, color: c, fontSize: 14 }}>{v}</span></div>
            ))}
            <button onClick={() => setShowPurchase(true)} style={{ width: "100%", marginTop: 10, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: 11, color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}>+ فاتورة شراء جديدة</button>
          </div>
        </div>
        {/* Linked drugs */}
        {linkedDrugs.length > 0 && (
          <div style={{ background: "#fff", borderRadius: 15, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)", marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700 }}>💊 الأدوية المرتبطة بهذا المورد ({linkedDrugs.length})</h3>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {linkedDrugs.map(d => (
                <div key={d.id} style={{ background: d.qty <= d.minQty ? "#fff8e1" : "#f0faf6", borderRadius: 10, padding: "9px 14px", border: `1px solid ${d.qty <= d.minQty ? "#fde68a" : "#d1fae5"}` }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 13 }}>{d.name}</p>
                  <p style={{ margin: 0, fontSize: 11, color: "#888" }}>متوفر: {d.qty} · سعر: {d.price} ج · تكلفة: {d.cost} ج</p>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Purchase history */}
        <div style={{ background: "#fff", borderRadius: 15, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>📋 سجل التعامل</h3>
          {(!sup.purchases || sup.purchases.length === 0) ? <p style={{ color: "#aaa", fontSize: 13, textAlign: "center" }}>لا يوجد سجل بعد</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[...sup.purchases].reverse().map(p => (
                <div key={p.id} style={{ background: "#f8fafc", borderRadius: 12, padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <div><p style={{ margin: 0, fontWeight: 700, fontSize: 13 }}>فاتورة {p.date}</p>{p.note && <p style={{ margin: "2px 0 0", fontSize: 11, color: "#888" }}>{p.note}</p>}</div>
                    <div style={{ textAlign: "left" }}>
                      <p style={{ margin: 0, fontWeight: 800, color: "#00c97f", fontSize: 14 }}>{fmt(p.total)} ج</p>
                      <p style={{ margin: 0, fontSize: 11, color: p.paid < p.total ? "#ef4444" : "#00c97f" }}>مدفوع: {fmt(p.paid)} ج</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                    {p.items.map((it, i) => <span key={i} style={{ background: "#e0f7ec", color: "#00a368", borderRadius: 7, padding: "3px 9px", fontSize: 11 }}>{it.name} × {it.qty} بـ {it.cost} ج</span>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {/* Purchase form modal */}
        {showPurchase && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
            <div style={{ background: "#fff", borderRadius: 20, padding: 26, width: 520, maxHeight: "90vh", overflowY: "auto" }}>
              <h3 style={{ margin: "0 0 16px", fontWeight: 800 }}>🧾 فاتورة شراء — {sup.name}</h3>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 8, marginBottom: 8, alignItems: "end" }}>
                {[["اسم الدواء","name","text"],["الكمية","qty","number"],["سعر الشراء","cost","number"]].map(([l,k,t]) => (
                  <div key={k}><label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>{l}</label>
                    <input type={t} value={purchItem[k]} onChange={e => setPurchItem(p => ({ ...p, [k]: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "8px 10px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit" }} /></div>
                ))}
                <button onClick={addPurchItem} style={{ background: "#00c97f", border: "none", borderRadius: 8, padding: "9px 14px", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", alignSelf: "flex-end" }}>+</button>
              </div>
              {purchase.items.length > 0 && (
                <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12, marginBottom: 12 }}>
                  {purchase.items.map((it, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0", borderBottom: "1px solid #eee" }}>
                      <span>{it.name} × {it.qty}</span><span style={{ fontWeight: 600, color: "#00c97f" }}>{fmt(it.qty * it.cost)} ج (بـ {it.cost} للوحدة)</span>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, marginTop: 8, fontSize: 14 }}>
                    <span>الإجمالي</span><span style={{ color: "#00c97f" }}>{fmt(purchase.items.reduce((a, i) => a + i.qty * i.cost, 0))} ج</span>
                  </div>
                </div>
              )}
              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>المبلغ المدفوع</label>
                <input type="number" value={purchase.paid} onChange={e => setPurchase(p => ({ ...p, paid: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "8px 10px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit" }} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>ملاحظة</label>
                <input value={purchase.note} onChange={e => setPurchase(p => ({ ...p, note: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "8px 10px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit" }} />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={savePurchase} style={{ flex: 1, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: 13, color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>حفظ وتحديث المخزون</button>
                <button onClick={() => setShowPurchase(false)} style={{ flex: 1, background: "#f0f0f0", border: "none", borderRadius: 10, padding: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>إلغاء</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {confirmDel && <ConfirmModal msg="هل تريد حذف هذا المورد نهائياً؟" onConfirm={doDelete} onCancel={() => setConfirmDel(null)} />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>🚚 الموردون</h2>
        <button onClick={openAdd} style={{ display: "flex", alignItems: "center", gap: 7, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: "9px 16px", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}><Icon name="plus" size={15} color="#fff" /> إضافة مورد</button>
      </div>
      <div style={{ background: "#fff", borderRadius: 15, boxShadow: "0 2px 12px rgba(0,0,0,.06)", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", direction: "rtl" }}>
          <thead><tr style={{ background: "#f8fafc" }}>{["المورد","الشركة","الهاتف","إجمالي التعامل","المدفوع","المتبقي","التواصل",""].map(h => <th key={h} style={{ padding: "10px 14px", textAlign: "right", fontSize: 11, color: "#888", fontWeight: 600, borderBottom: "1px solid #f0f0f0" }}>{h}</th>)}</tr></thead>
          <tbody>
            {suppliers.map(s => {
              const debt = totalDebt(s);
              return (
                <tr key={s.id} style={{ borderBottom: "1px solid #f5f5f5", background: debt > 0 ? "#fffafa" : "#fff" }}>
                  <td style={{ padding: "12px 14px" }}>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 13 }}>{s.name}</p>
                    <p style={{ margin: 0, fontSize: 11, color: "#888" }}>{s.address || "—"}</p>
                  </td>
                  <td style={{ padding: "12px 14px", fontSize: 12, color: "#666" }}>{s.company}</td>
                  <td style={{ padding: "12px 14px", fontSize: 12, color: "#555", direction: "ltr" }}>{s.phone}</td>
                  <td style={{ padding: "12px 14px", fontWeight: 600, color: "#3b82f6", fontSize: 13 }}>{fmt(s.totalPurchases)} ج</td>
                  <td style={{ padding: "12px 14px", fontWeight: 600, color: "#00c97f", fontSize: 13 }}>{fmt(s.totalPaid)} ج</td>
                  <td style={{ padding: "12px 14px" }}><span style={{ background: debt > 0 ? "#fff0f0" : "#e0f7ec", color: debt > 0 ? "#ef4444" : "#00a368", borderRadius: 8, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>{fmt(debt)} ج</span></td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <a href={`tel:${s.phone}`} style={{ background: "#e0f7ec", borderRadius: 7, padding: "5px 8px", display: "flex", alignItems: "center", color: "#00a368", textDecoration: "none" }}><Icon name="phone" size={13} color="#00a368" /></a>
                      <a href={`https://wa.me/${s.phone.replace(/[^0-9]/g,"")}`} target="_blank" rel="noreferrer" style={{ background: "#e8f4fd", borderRadius: 7, padding: "5px 8px", display: "flex", alignItems: "center", color: "#3b82f6", textDecoration: "none", fontSize: 11, fontWeight: 700 }}>💬</a>
                    </div>
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ display: "flex", gap: 5 }}>
                      <button onClick={() => setSelected(s)} style={{ background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 8, padding: "7px 11px", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 11 }}>التفاصيل</button>
                      <button onClick={() => openEdit(s)} style={{ background: "#e8f4fd", border: "none", borderRadius: 7, padding: "6px 8px", cursor: "pointer" }}><Icon name="edit" size={13} color="#3b82f6" /></button>
                      <button onClick={() => del(s.id)} style={{ background: "#fff0f0", border: "none", borderRadius: 7, padding: "6px 8px", cursor: "pointer" }}><Icon name="trash" size={13} color="#ef4444" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: 26, width: 440 }}>
            <h3 style={{ margin: "0 0 18px", fontWeight: 800 }}>{editSupplier ? "تعديل بيانات المورد" : "إضافة مورد جديد"}</h3>
            {[["name","الاسم"],["phone","رقم الموبايل"],["address","العنوان"],["company","الشركة"],["notes","ملاحظات"]].map(([k,l]) => (
              <div key={k} style={{ marginBottom: 12 }}><label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>{l}</label>
                <input value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "9px 12px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit" }} /></div>
            ))}
            <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
              <button onClick={saveSupplier} style={{ flex: 1, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: 13, color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>حفظ</button>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, background: "#f0f0f0", border: "none", borderRadius: 10, padding: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── REPORTS ──────────────────────────────────────────────────────────────────
const Reports = ({ sales, drugs, setSales, setDrugs }) => {
  const [showReceipt, setShowReceipt] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const totalRevenue = sales.reduce((a, s) => a + s.total, 0);
  const totalProfit = sales.reduce((a, s) => a + (s.profit || 0), 0);
  const profitMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : 0;
  const byDate = sales.reduce((acc, s) => { acc[s.date] = { revenue: (acc[s.date]?.revenue||0)+s.total, profit: (acc[s.date]?.profit||0)+(s.profit||0) }; return acc; }, {});
  const sortedDates = Object.entries(byDate).sort((a,b) => a[0].localeCompare(b[0]));
  const drugFreq = {}; sales.forEach(s => s.items.forEach(i => { drugFreq[i.name] = (drugFreq[i.name]||0) + i.qty; }));
  const topDrugs = Object.entries(drugFreq).sort((a,b) => b[1]-a[1]).slice(0,5);
  const paymentSplit = sales.reduce((acc,s) => { acc[s.payment] = (acc[s.payment]||0)+s.total; return acc; },{});
  const maxBar = Math.max(...sortedDates.map(d => d[1].revenue), 1);
  const deleteSale = id => setConfirmDel(id);
  const doDeleteSale = () => {
    const sale = sales.find(s => s.id === confirmDel); if (!sale) return;
    setDrugs(drugs => drugs.map(drug => { const item = sale.items.find(i => i.name === drug.name); return item ? { ...drug, qty: drug.qty + item.qty } : drug; }));
    setSales(s => s.filter(x => x.id !== confirmDel)); setConfirmDel(null); toast("تم الحذف وإرجاع الكمية","info");
  };
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ drugs, sales, exportDate: today }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `pharma-backup-${today}.json`; a.click();
    toast("تم التصدير ✅","success");
  };
  const importData = e => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader(); r.onload = ev => { try { const d = JSON.parse(ev.target.result); if (d.drugs) setDrugs(d.drugs); if (d.sales) setSales(d.sales); toast("تم الاستيراد ✅","success"); } catch { toast("ملف غير صالح","error"); } }; r.readAsText(file);
  };
  return (
    <div>
      {confirmDel && <ConfirmModal msg={`هل تريد حذف فاتورة #${confirmDel}؟ سيتم إرجاع الكمية.`} onConfirm={doDeleteSale} onCancel={() => setConfirmDel(null)} />}
      {showReceipt && <ReceiptModal sale={showReceipt} onClose={() => setShowReceipt(null)} />}}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>📊 التقارير والتحليل</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={exportData} style={{ display: "flex", alignItems: "center", gap: 5, background: "#e8f4fd", border: "none", borderRadius: 9, padding: "8px 13px", color: "#3b82f6", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 12 }}><Icon name="download" size={14} color="#3b82f6" /> تصدير</button>
          <label style={{ display: "flex", alignItems: "center", gap: 5, background: "#e0f7ec", border: "none", borderRadius: 9, padding: "8px 13px", color: "#00a368", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 12 }}><Icon name="upload" size={14} color="#00a368" /> استيراد<input type="file" accept=".json" onChange={importData} style={{ display: "none" }} /></label>
        </div>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <StatCard label="إجمالي المبيعات" value={`${fmt(totalRevenue)} ج`} sub={`${sales.length} فاتورة`} color="#00c97f" icon="cash" />
        <StatCard label="إجمالي الأرباح" value={`${fmt(totalProfit)} ج`} sub={`هامش ${profitMargin}%`} color="#8b5cf6" icon="profit" />
        <StatCard label="متوسط الفاتورة" value={`${sales.length ? (totalRevenue/sales.length).toFixed(0) : 0} ج`} sub="لكل عملية" color="#3b82f6" icon="reports" />
        <StatCard label="كاش / فيزا" value={`${fmt(paymentSplit.cash||0)} / ${fmt(paymentSplit.visa||0)}`} sub="ج" color="#f59e0b" icon="cash" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
        <div style={{ background: "#fff", borderRadius: 15, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>📅 المبيعات والأرباح اليومية</h3>
          {sortedDates.map(([date, vals]) => (
            <div key={date} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 11 }}><span style={{ color: "#888" }}>{date}</span><div style={{ display: "flex", gap: 10 }}><span style={{ fontWeight: 600, color: "#00c97f" }}>{fmt(vals.revenue)} ج</span><span style={{ fontWeight: 600, color: "#8b5cf6" }}>ربح: {fmt(vals.profit)} ج</span></div></div>
              <div style={{ background: "#f0f0f0", borderRadius: 5, height: 7, overflow: "hidden" }}><div style={{ background: "linear-gradient(90deg,#00c97f,#00a368)", height: "100%", width: `${(vals.revenue/maxBar)*100}%`, borderRadius: 5 }} /></div>
            </div>
          ))}
        </div>
        <div style={{ background: "#fff", borderRadius: 15, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>💊 الأكثر مبيعًا</h3>
          {topDrugs.map(([name, qty], i) => (
            <div key={name} style={{ display: "flex", alignItems: "center", gap: 10, background: "#f8fafc", borderRadius: 9, padding: "9px 12px", marginBottom: 7 }}>
              <span style={{ fontWeight: 800, color: i === 0 ? "#f59e0b" : i === 1 ? "#9ca3af" : "#cd7c3a", width: 18, textAlign: "center", fontSize: 12 }}>#{i+1}</span>
              <p style={{ flex: 1, margin: 0, fontWeight: 600, fontSize: 12 }}>{name}</p>
              <span style={{ background: "#e0f7ec", color: "#00a368", borderRadius: 7, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>{qty} وحدة</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: "#fff", borderRadius: 15, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>🧾 سجل الفواتير</h3>
        <table style={{ width: "100%", borderCollapse: "collapse", direction: "rtl" }}>
          <thead><tr style={{ background: "#f8fafc" }}>{["#","التاريخ","الكاشير","الأصناف","الإجمالي","الربح","الدفع",""].map(h => <th key={h} style={{ padding: "9px 11px", textAlign: "right", fontSize: 11, color: "#888", borderBottom: "1px solid #f0f0f0" }}>{h}</th>)}</tr></thead>
          <tbody>
            {[...sales].reverse().map(s => (
              <tr key={s.id} style={{ borderBottom: "1px solid #f8f8f8" }}>
                <td style={{ padding: "9px 11px", fontWeight: 700, fontSize: 12 }}>#{s.id}</td>
                <td style={{ padding: "9px 11px", fontSize: 11, color: "#666" }}>{s.date}</td>
                <td style={{ padding: "9px 11px", fontSize: 11, color: "#666" }}>{s.cashier}</td>
                <td style={{ padding: "9px 11px", fontSize: 11, color: "#666" }}>{s.items.map(i => i.name).join("، ")}</td>
                <td style={{ padding: "9px 11px", fontWeight: 700, color: "#00c97f", fontSize: 12 }}>{fmt(s.total)} ج</td>
                <td style={{ padding: "9px 11px", fontWeight: 600, color: "#8b5cf6", fontSize: 11 }}>{fmt(s.profit||0)} ج</td>
                <td style={{ padding: "9px 11px" }}><span style={{ background: s.payment === "cash" ? "#e0f7ec" : "#e8f4fd", color: s.payment === "cash" ? "#00a368" : "#3b82f6", borderRadius: 5, padding: "2px 7px", fontSize: 10 }}>{s.payment === "cash" ? "كاش" : "فيزا"}</span></td>
                <td style={{ padding: "9px 11px" }}>
                  <div style={{ display: "flex", gap: 5 }}>
                    <button onClick={() => setShowReceipt(s)} style={{ background: "#f0faf6", border: "none", borderRadius: 6, padding: "4px 7px", cursor: "pointer" }}><Icon name="printer" size={12} color="#00a368" /></button>
                    <button onClick={() => deleteSale(s.id)} style={{ background: "#fff0f0", border: "none", borderRadius: 6, padding: "4px 7px", cursor: "pointer" }}><Icon name="trash" size={12} color="#ef4444" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── CUSTOMERS ────────────────────────────────────────────────────────────────
const Customers = ({ customers, setCustomers }) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", chronic: "" });
  const [confirmDel, setConfirmDel] = useState(null);
  const add = () => { if (!form.name) return; setCustomers(c => [...c, { id: Date.now(), name: form.name, phone: form.phone, chronic: form.chronic ? form.chronic.split("،") : [], lastVisit: today }]); setShowForm(false); setForm({ name: "", phone: "", chronic: "" }); toast("تم إضافة العميل ✅","success"); };
  const del = id => setConfirmDel(id);
  const doDelete = () => { setCustomers(c => c.filter(x => x.id !== confirmDel)); setConfirmDel(null); toast("تم الحذف","info"); };
  return (
    <div>
      {confirmDel && <ConfirmModal msg="هل تريد حذف هذا العميل نهائياً؟" onConfirm={doDelete} onCancel={() => setConfirmDel(null)} />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>👥 العملاء</h2>
        <button onClick={() => setShowForm(true)} style={{ display: "flex", alignItems: "center", gap: 7, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: "9px 16px", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}><Icon name="plus" size={15} color="#fff" /> إضافة</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 14 }}>
        {customers.map(c => (
          <div key={c.id} style={{ background: "#fff", borderRadius: 15, padding: 18, boxShadow: "0 2px 12px rgba(0,0,0,.06)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: "linear-gradient(135deg,#00c97f,#00a368)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 15 }}>{c.name[0]}</div>
                <div><p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#1a2535" }}>{c.name}</p><p style={{ margin: 0, fontSize: 11, color: "#888" }}>{c.phone}</p></div>
              </div>
              <button onClick={() => del(c.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Icon name="trash" size={14} color="#ef4444" /></button>
            </div>
            {c.chronic.length > 0 && <div style={{ marginTop: 10 }}><p style={{ margin: "0 0 5px", fontSize: 10, color: "#aaa" }}>أمراض مزمنة:</p><div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>{c.chronic.map(ch => <span key={ch} style={{ background: "#fff0f0", color: "#ef4444", borderRadius: 5, padding: "2px 7px", fontSize: 10 }}>{ch}</span>)}</div></div>}
            <p style={{ margin: "9px 0 0", fontSize: 10, color: "#aaa" }}>آخر زيارة: {c.lastVisit}</p>
          </div>
        ))}
      </div>
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: 26, width: 400 }}>
            <h3 style={{ margin: "0 0 18px" }}>إضافة عميل جديد</h3>
            {[["name","الاسم"],["phone","رقم الهاتف"],["chronic","أمراض مزمنة (مفصولة بـ ،)"]].map(([k,l]) => (
              <div key={k} style={{ marginBottom: 12 }}><label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>{l}</label><input value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "9px 12px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit" }} /></div>
            ))}
            <div style={{ display: "flex", gap: 10 }}><button onClick={add} style={{ flex: 1, background: "linear-gradient(135deg,#00c97f,#00a368)", border: "none", borderRadius: 10, padding: 13, color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>حفظ</button><button onClick={() => setShowForm(false)} style={{ flex: 1, background: "#f0f0f0", border: "none", borderRadius: 10, padding: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>إلغاء</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── USER MANAGEMENT ──────────────────────────────────────────────────────────
const UserManagement = ({ users, setUsers, currentUser }) => {
  if (!hasPermission(currentUser, "all") && !hasPermission(currentUser, "users_management")) return <AccessDenied />;
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [form, setForm] = useState({ name: "", username: "", password: "", role: "Cashier", permissions: ["sales"] });
  const roleColors = { Admin: "#8b5cf6", Pharmacist: "#3b82f6", Cashier: "#00a368" };
  const rolePerms = { Admin: ["all"], Pharmacist: ["sales","inventory","edit_medicine","suppliers","customers","reports"], Cashier: ["sales"] };

  const openAdd = () => { setEditUser(null); setForm({ name: "", username: "", password: "", role: "Cashier", permissions: ["sales"] }); setShowForm(true); };
  const openEdit = u => { setEditUser(u); setForm({ name: u.name, username: u.username, password: u.password, role: u.role, permissions: [...u.permissions] }); setShowForm(true); };

  const togglePerm = (perm) => {
    if (perm === "all") { setForm(f => ({ ...f, permissions: ["all"] })); return; }
    setForm(f => {
      const cur = f.permissions.filter(p => p !== "all");
      return { ...f, permissions: cur.includes(perm) ? cur.filter(p => p !== perm) : [...cur, perm] };
    });
  };

  const save = () => {
    if (!form.name || !form.username || !form.password) return toast("أكمل جميع الحقول","warning");
    if (!editUser && users.find(u => u.username === form.username)) return toast("اسم المستخدم موجود بالفعل","error");
    const avatar = form.name.split(" ").slice(0,2).map(w => w[0]).join("");
    if (editUser) {
      setUsers(u => u.map(x => x.id === editUser.id ? { ...x, name: form.name, username: form.username, password: form.password, role: form.role, permissions: form.permissions, avatar } : x));
      toast("تم تعديل بيانات المستخدم ✅","success");
    } else {
      setUsers(u => [...u, { id: Date.now(), ...form, avatar, isDefault: false }]);
      toast("تم إضافة المستخدم ✅","success");
    }
    setShowForm(false); setForm({ name: "", username: "", password: "", role: "Cashier", permissions: ["sales"] });
  };
  const del = id => {
    const u = users.find(x => x.id === id);
    if (u?.isDefault) return toast("لا يمكن حذف الأدمن الأساسي","error");
    if (u?.id === currentUser.id) return toast("لا يمكن حذف نفسك","error");
    setConfirmDel(id);
  };
  const doDelete = () => { setUsers(u => u.filter(x => x.id !== confirmDel)); setConfirmDel(null); toast("تم الحذف","info"); };

  return (
    <div>
      {confirmDel && <ConfirmModal msg="هل تريد حذف هذا المستخدم نهائياً؟" onConfirm={doDelete} onCancel={() => setConfirmDel(null)} />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>🔐 إدارة المستخدمين</h2>
          <p style={{ margin: "3px 0 0", fontSize: 12, color: "#888" }}>Admin Only — إدارة حسابات المستخدمين وصلاحياتهم</p>
        </div>
        <button onClick={openAdd} style={{ display: "flex", alignItems: "center", gap: 7, background: "linear-gradient(135deg,#8b5cf6,#6d28d9)", border: "none", borderRadius: 10, padding: "9px 16px", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}><Icon name="plus" size={15} color="#fff" /> إضافة مستخدم</button>
      </div>
      {/* Role guide */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {Object.entries(rolePerms).map(([role, perms]) => (
          <div key={role} style={{ background: "#fff", borderRadius: 14, padding: "14px 18px", boxShadow: "0 2px 12px rgba(0,0,0,.06)", flex: 1, minWidth: 160, borderTop: `4px solid ${roleColors[role]}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: `${roleColors[role]}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name={role === "Admin" ? "shield" : role === "Pharmacist" ? "pill" : "cash"} size={16} color={roleColors[role]} />
              </div>
              <span style={{ fontWeight: 800, color: roleColors[role], fontSize: 14 }}>{role}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {perms.map(p => <div key={p} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#555" }}><span style={{ color: "#00c97f" }}>✓</span>{PERM_LABELS[p] || p}</div>)}
            </div>
          </div>
        ))}
      </div>
      {/* Users table */}
      <div style={{ background: "#fff", borderRadius: 15, boxShadow: "0 2px 12px rgba(0,0,0,.06)", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", direction: "rtl" }}>
          <thead><tr style={{ background: "#f8fafc" }}>{["المستخدم","Username","الدور","الصلاحيات",""].map(h => <th key={h} style={{ padding: "11px 14px", textAlign: "right", fontSize: 11, color: "#888", fontWeight: 600, borderBottom: "1px solid #f0f0f0" }}>{h}</th>)}</tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                <td style={{ padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: `${roleColors[u.role]}18`, display: "flex", alignItems: "center", justifyContent: "center", color: roleColors[u.role], fontWeight: 800, fontSize: 12 }}>{u.avatar}</div>
                    <div><p style={{ margin: 0, fontWeight: 700, fontSize: 13 }}>{u.name}</p>{u.isDefault && <span style={{ background: "#f0f0ff", color: "#6d28d9", borderRadius: 5, padding: "1px 6px", fontSize: 10 }}>أساسي</span>}</div>
                  </div>
                </td>
                <td style={{ padding: "12px 14px", fontSize: 12, color: "#555", direction: "ltr" }}>{u.username}</td>
                <td style={{ padding: "12px 14px" }}><span style={{ background: `${roleColors[u.role]}18`, color: roleColors[u.role], borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>{u.role}</span></td>
                <td style={{ padding: "12px 14px" }}>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {u.permissions.map(p => <span key={p} style={{ background: "#f0f0f0", color: "#555", borderRadius: 5, padding: "2px 7px", fontSize: 10 }}>{PERM_LABELS[p] || p}</span>)}
                  </div>
                </td>
                <td style={{ padding: "12px 14px" }}>
                  <div style={{ display: "flex", gap: 5 }}>
                    <button onClick={() => openEdit(u)} style={{ background: "#e8f4fd", border: "none", borderRadius: 7, padding: "6px 9px", cursor: "pointer" }}><Icon name="edit" size={13} color="#3b82f6" /></button>
                    {!u.isDefault && u.id !== currentUser.id && (
                      <button onClick={() => del(u.id)} style={{ background: "#fff0f0", border: "none", borderRadius: 7, padding: "6px 9px", cursor: "pointer" }}><Icon name="trash" size={13} color="#ef4444" /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: 28, width: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h3 style={{ margin: "0 0 20px", fontWeight: 800, fontSize: 16 }}>{editUser ? "تعديل بيانات المستخدم" : "إضافة مستخدم جديد"}</h3>
            {[["name","الاسم الكامل","text"],["username","Username","text"],["password","Password","password"]].map(([k,l,t]) => (
              <div key={k} style={{ marginBottom: 13 }}><label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 3 }}>{l}</label>
                <input type={t} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} style={{ width: "100%", border: "1px solid #e0e0e0", borderRadius: 8, padding: "10px 12px", fontSize: 13, boxSizing: "border-box", fontFamily: "inherit", direction: k === "username" || k === "password" ? "ltr" : "rtl" }} /></div>
            ))}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: "#888", display: "block", marginBottom: 6 }}>الدور</label>
              <div style={{ display: "flex", gap: 8 }}>
                {["Admin","Pharmacist","Cashier"].map(r => (
                  <button key={r} onClick={() => setForm(f => ({ ...f, role: r, permissions: rolePerms[r] }))} style={{ flex: 1, padding: "9px", borderRadius: 9, border: `2px solid ${form.role === r ? roleColors[r] : "#e0e0e0"}`, background: form.role === r ? `${roleColors[r]}18` : "#fff", color: form.role === r ? roleColors[r] : "#888", fontWeight: form.role === r ? 700 : 400, cursor: "pointer", fontFamily: "inherit", fontSize: 12 }}>{r}</button>
                ))}
              </div>
            </div>
            <div style={{ background: "#f8fafc", borderRadius: 12, padding: "14px", marginBottom: 16 }}>
              <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "#1a2535" }}>🔑 الصلاحيات المخصصة</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                {ALL_PERMISSIONS.map(p => {
                  const checked = form.permissions.includes("all") || form.permissions.includes(p);
                  return (
                    <label key={p} onClick={() => togglePerm(p)} style={{ display: "flex", alignItems: "center", gap: 8, background: checked ? "#e0f7ec" : "#fff", border: `1.5px solid ${checked ? "#00c97f" : "#e0e0e0"}`, borderRadius: 8, padding: "8px 10px", cursor: "pointer", userSelect: "none" }}>
                      <div style={{ width: 16, height: 16, borderRadius: 4, background: checked ? "#00c97f" : "#fff", border: `2px solid ${checked ? "#00c97f" : "#ccc"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {checked && <span style={{ color: "#fff", fontSize: 10, fontWeight: 900 }}>✓</span>}
                      </div>
                      <span style={{ fontSize: 12, fontWeight: checked ? 600 : 400, color: checked ? "#00a368" : "#555" }}>{PERM_LABELS[p]}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={save} style={{ flex: 1, background: "linear-gradient(135deg,#8b5cf6,#6d28d9)", border: "none", borderRadius: 10, padding: 13, color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{editUser ? "حفظ التعديلات" : "إضافة"}</button>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, background: "#f0f0f0", border: "none", borderRadius: 10, padding: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── ALERTS PANEL ─────────────────────────────────────────────────────────────
const AlertsPanel = ({ alerts, onClose }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", zIndex: 300, display: "flex", justifyContent: "flex-end" }} onClick={onClose}>
    <div style={{ background: "#fff", width: 350, height: "100%", boxShadow: "-4px 0 24px rgba(0,0,0,.12)", padding: 22, overflowY: "auto" }} onClick={e => e.stopPropagation()}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h3 style={{ margin: 0, fontWeight: 800, fontSize: 16 }}>🔔 التنبيهات ({alerts.length})</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer" }}><Icon name="x" size={18} color="#888" /></button>
      </div>
      {alerts.length === 0 ? <p style={{ color: "#00c97f", textAlign: "center", marginTop: 40 }}>✅ لا توجد تنبيهات</p> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {alerts.map((a, i) => (
            <div key={i} style={{ background: a.type === "danger" ? "#fff0f0" : "#fff8e1", borderRadius: 11, padding: "11px 13px", borderRight: `4px solid ${a.type === "danger" ? "#ef4444" : "#f59e0b"}` }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 12, color: "#1a2535" }}>{a.title}</p>
              <p style={{ margin: "2px 0 0", fontSize: 11, color: "#888" }}>{a.msg}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
);

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
const ALL_NAV = [
  { id: "dashboard", label: "الرئيسية",          icon: "home",      perm: null },
  { id: "pos",       label: "نقطة البيع",         icon: "pos",       perm: "sales" },
  { id: "inventory", label: "المخزون",            icon: "inventory", perm: "inventory" },
  { id: "reports",   label: "التقارير",           icon: "reports",   perm: "reports" },
  { id: "customers", label: "العملاء",            icon: "customers", perm: "customers" },
  { id: "suppliers", label: "الموردون",           icon: "suppliers", perm: "suppliers" },
  { id: "users",     label: "إدارة المستخدمين",   icon: "users",     perm: "users_management" },
];

export default function App() {
  const [users, setUsers] = useState(() => LS.get("pharma_users", INITIAL_USERS));
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [drugs, setDrugs] = useState(() => LS.get("pharma_drugs", INITIAL_DRUGS));
  const [sales, setSales] = useState(() => LS.get("pharma_sales", INITIAL_SALES));
  const [customers, setCustomers] = useState(() => LS.get("pharma_customers", INITIAL_CUSTOMERS));
  const [suppliers, setSuppliers] = useState(() => LS.get("pharma_suppliers", INITIAL_SUPPLIERS));
  const [showAlerts, setShowAlerts] = useState(false);

  // Auto-save
  useEffect(() => { LS.set("pharma_drugs", drugs); }, [drugs]);
  useEffect(() => { LS.set("pharma_sales", sales); }, [sales]);
  useEffect(() => { LS.set("pharma_customers", customers); }, [customers]);
  useEffect(() => { LS.set("pharma_suppliers", suppliers); }, [suppliers]);
  useEffect(() => { LS.set("pharma_users", users); }, [users]);

  const alertsList = [
    ...drugs.filter(d => d.qty <= d.minQty).map(d => ({ title: `نقص: ${d.name}`, msg: `باقي ${d.qty} (الحد: ${d.minQty})`, type: "warning" })),
    ...drugs.filter(d => isExpired(d.expiry)).map(d => ({ title: `منتهي الصلاحية: ${d.name}`, msg: `انتهى ${d.expiry}`, type: "danger" })),
    ...drugs.filter(d => !isExpired(d.expiry) && daysBefore(d.expiry, 30)).map(d => ({ title: `قريب الانتهاء: ${d.name}`, msg: `ينتهي ${d.expiry}`, type: "warning" })),
    ...suppliers.filter(s => (s.totalPurchases - s.totalPaid) > 0).map(s => ({ title: `ديون مورد: ${s.name}`, msg: `المتبقي: ${fmt(s.totalPurchases - s.totalPaid)} ج`, type: "danger" })),
  ];

  if (!user) return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" />
      <style>{`*{box-sizing:border-box;font-family:'Tajawal',sans-serif}@keyframes slideDown{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <ToastContainer />
      <Login onLogin={setUser} users={users} />
    </>
  );

  const visibleNav = ALL_NAV.filter(n => !n.perm || hasPermission(user, n.perm));

  // Page access guard
  const canViewPage = (pageId) => {
    const navItem = ALL_NAV.find(n => n.id === pageId);
    if (!navItem) return false;
    if (!navItem.perm) return true;
    return hasPermission(user, navItem.perm);
  };

  const renderPage = () => {
    if (!canViewPage(page)) return <AccessDenied />;
    switch (page) {
      case "dashboard": return <Dashboard drugs={drugs} sales={sales} suppliers={suppliers} user={user} />;
      case "pos":       return <POS drugs={drugs} setDrugs={setDrugs} sales={sales} setSales={setSales} user={user} />;
      case "inventory": return <Inventory drugs={drugs} setDrugs={setDrugs} suppliers={suppliers} user={user} />;
      case "reports":   return <Reports sales={sales} drugs={drugs} setSales={setSales} setDrugs={setDrugs} />;
      case "customers": return <Customers customers={customers} setCustomers={setCustomers} />;
      case "suppliers": return <Suppliers suppliers={suppliers} setSuppliers={setSuppliers} drugs={drugs} setDrugs={setDrugs} />;
      case "users":     return <UserManagement users={users} setUsers={setUsers} currentUser={user} />;
      default:          return <AccessDenied />;
    }
  };

  const roleColors = { Admin: "#8b5cf6", Pharmacist: "#3b82f6", Cashier: "#00a368" };

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Tajawal',sans-serif", background: "#f4f6f9", direction: "rtl" }}>
      <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" />
      <style>{`*{box-sizing:border-box}@keyframes slideDown{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}body{margin:0}`}</style>
      <ToastContainer />
      {showAlerts && <AlertsPanel alerts={alertsList} onClose={() => setShowAlerts(false)} />}

      {/* Sidebar */}
      <aside style={{ width: 220, background: "linear-gradient(180deg,#0a2540,#0d3460)", display: "flex", flexDirection: "column", padding: "22px 14px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 30, paddingRight: 4 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#00c97f,#00a368)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>💊</div>
          <div><p style={{ margin: 0, fontWeight: 800, color: "#fff", fontSize: 14 }}>فارما برو</p><p style={{ margin: 0, color: "rgba(255,255,255,.4)", fontSize: 9 }}>v3.0 Pro</p></div>
        </div>
        <nav style={{ flex: 1 }}>
          {visibleNav.map(n => (
            <button key={n.id} onClick={() => setPage(n.id)} style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "10px 13px", borderRadius: 11, border: "none", marginBottom: 3, background: page === n.id ? "rgba(0,201,127,.15)" : "transparent", color: page === n.id ? "#00c97f" : "rgba(255,255,255,.5)", cursor: "pointer", fontFamily: "inherit", fontWeight: page === n.id ? 700 : 400, fontSize: 12, textAlign: "right", transition: "all .15s", borderLeft: page === n.id ? "3px solid #00c97f" : "3px solid transparent" }}>
              <Icon name={n.icon} size={16} color={page === n.id ? "#00c97f" : "rgba(255,255,255,.4)"} />
              {n.label}
            </button>
          ))}
        </nav>
        <div style={{ border: "1px solid rgba(255,255,255,.08)", borderRadius: 13, padding: "11px 13px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{ width: 32, height: 32, borderRadius: 9, background: `${roleColors[user.role]}22`, border: `2px solid ${roleColors[user.role]}`, display: "flex", alignItems: "center", justifyContent: "center", color: roleColors[user.role], fontSize: 11, fontWeight: 700 }}>{user.avatar}</div>
            <div><p style={{ margin: 0, color: "#fff", fontSize: 11, fontWeight: 700 }}>{user.name.split(" ")[0]}</p><p style={{ margin: 0, color: roleColors[user.role], fontSize: 9, fontWeight: 600 }}>{user.role}</p></div>
          </div>
          <button onClick={() => setUser(null)} style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 9, background: "none", border: "none", color: "rgba(255,255,255,.3)", cursor: "pointer", fontFamily: "inherit", fontSize: 10, padding: 0 }}>
            <Icon name="logout" size={12} color="rgba(255,255,255,.3)" /> تسجيل خروج
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ background: "#fff", borderBottom: "1px solid #eef0f3", padding: "12px 22px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1a2535" }}>{ALL_NAV.find(n => n.id === page)?.label}</h3>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button onClick={() => setShowAlerts(true)} style={{ position: "relative", background: alertsList.length > 0 ? "#fff8e1" : "#f8fafc", border: "none", borderRadius: 9, padding: "6px 11px", display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontFamily: "inherit" }}>
              <Icon name="bell" size={15} color={alertsList.length > 0 ? "#f59e0b" : "#aaa"} />
              {alertsList.length > 0 && <><span style={{ fontSize: 11, color: "#f59e0b", fontWeight: 700 }}>{alertsList.length}</span><div style={{ position: "absolute", top: 3, right: 3, width: 7, height: 7, borderRadius: "50%", background: "#ef4444" }} /></>}
            </button>
            <div style={{ background: "#f0faf6", borderRadius: 9, padding: "6px 13px", fontSize: 11, color: "#00a368", fontWeight: 600 }}>💾 حفظ تلقائي</div>
          </div>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 22 }}>
          {renderPage()}
        </div>
      </main>
    </div>
  );
}
