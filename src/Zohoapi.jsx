// ── ZohoApi.jsx ──────────────────────────────────────────────────────────────

const PAGE_SIZE = 200;

let _cachedLoginEmail = "";
export function getCachedLoginEmail() { return _cachedLoginEmail; }

export async function initZoho() {
  console.log("[initZoho] Initializing Zoho Creator...");
  await ZOHO.CREATOR.init();
  const p = await ZOHO.CREATOR.UTIL.getInitParams();
  window.__zohoInitParams = p;
  if (p && p.loginUser && String(p.loginUser).trim()) {
    _cachedLoginEmail = String(p.loginUser).trim();
  }
  console.log("[initZoho] Init params:", p, "| cachedEmail:", _cachedLoginEmail);
  return p;
}

export async function fetchLoginUserEmail() {
  try {
    const p = await ZOHO.CREATOR.UTIL.getInitParams();
    return p.loginUser ?? "";
  } catch (e) { return ""; }
}

async function fetchAllRecords(reportName, extraConfig = {}) {
  const all = [];
  let page = 1;
  while (true) {
    const r = await ZOHO.CREATOR.API.getAllRecords({ reportName, page, pageSize: PAGE_SIZE, ...extraConfig });
    if (r.code !== 3000) throw new Error(`getAllRecords failed: ${reportName} code=${r.code}`);
    const rows = r.data ?? [];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
    page++;
  }
  return all;
}

// ── Coerce contactRecordId to string for Zoho lookup fields ──────────────────
// NOTE: Zoho record IDs exceed JS safe integer range — always use strings.
function _cid(contactRecordId) {
  return contactRecordId != null ? String(contactRecordId) : contactRecordId;
}

// ── Today's date in DD-Mon-YYYY format ────────────────────────────────────────
function _today() {
  const d = new Date();
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()];
  return `${String(d.getDate()).padStart(2,"0")}-${M}-${d.getFullYear()}`;
}

export async function fetchPackages() {
  try {
    const rows = await fetchAllRecords("All_Packages");
    const packages = rows.map(r => ({
      zohoId:            r.ID ?? null,
      name:              r.Package_Name ?? "Unnamed",
        description:       r.Description ?? "",
      oneTimeFee:        parseFloat(String(r.One_Time_Fee  ?? "0").replace(/[^0-9.]/g,"")) || 0,
      monthlyFee:        parseFloat(String(r.Monthly_Fee   ?? "0").replace(/[^0-9.]/g,"")) || 0,
      agreementDuration: r.Agreement_Duration ?? "",
      raw: r,
    }));
    return { packages, totalCount: rows.length };
  } catch (e) {
    console.error("[fetchPackages] Error:", e);
    return { packages: [], totalCount: 0 };
  }
}

export async function fetchPackageById(id) {
  try {
    const pid = (id && typeof id === "object") ? (id.ID ?? id.id ?? null) : String(id ?? "").trim();
    if (!pid) return null;
    const r = await ZOHO.CREATOR.API.getRecordById({ reportName: "All_Packages", id: pid });
    if (r.code !== 3000) return null;
    const d = r.data;
    return {
      zohoId:            d.ID ?? pid,
      name:              d.Package_Name ?? "Unnamed",
      oneTimeFee:        parseFloat(String(d.One_Time_Fee  ?? "0").replace(/[^0-9.]/g,"")) || 0,
      monthlyFee:        parseFloat(String(d.Monthly_Fee   ?? "0").replace(/[^0-9.]/g,"")) || 0,
      agreementDuration: d.Agreement_Duration ?? "",
      raw: d,
    };
  } catch (e) { console.error("[fetchPackageById] Error:", e); return null; }
}

export async function checkUserPackageStatus() {
  try {
    const email = await fetchLoginUserEmail();
    if (!email) return _nf("");
    const rows = await fetchAllRecords("All_Contacts", { criteria: `Email == "${email}"` });
    if (!rows.length) return _nf(email);
    const c = rows[0];
    return {
      email,
      notFound:       false,
      recordId:       c.ID ?? null,
      contactRecord:  c,
      choosePackage:  c.Choose_Package === true || c.Choose_Package === "true",
      subscriptionId: c.Authorization_URL ?? null,
      portalStatus:   c.Portal_Status ?? "",
      activateGC:     c.Activate_GC  === true || c.Activate_GC  === "true",
      choosedLink:    c.Choosed_Link === true || c.Choosed_Link === "true",
    };
  } catch (e) { console.error("[checkUserPackageStatus] Error:", e); return _nf(""); }
}

function _nf(email) {
  return { email, notFound:true, recordId:null, contactRecord:null, choosePackage:false, subscriptionId:null, portalStatus:"", activateGC:false, choosedLink:false };
}

export async function updateContactOnTCConfirm(recordId, pkgId) {
  try {
    const r = await ZOHO.CREATOR.API.updateRecord({
      reportName: "All_Contacts", id: recordId,
      data: { data: { Choose_Package: true, Packages: pkgId, Activate_GC: true } },
    });
    return r.code === 3000;
  } catch (e) { console.error("[updateContactOnTCConfirm] Error:", e); return false; }
}

export async function updateChoosedLink(recordId) {
  try {
    const r = await ZOHO.CREATOR.API.updateRecord({
      reportName: "All_Contacts", id: recordId,
      data: { data: { Choosed_Link: true } },
    });
    return r.code === 3000;
  } catch (e) { console.error("[updateChoosedLink] Error:", e); return false; }
}

export async function pollSubscriptionId(recordId, onUpdate, ms = 3000, max = 120) {
  let attempt = 0;
  while (attempt < max) {
    attempt++;
    try {
      const r = await ZOHO.CREATOR.API.getAllRecords({ reportName: "All_Contacts", page: 1, pageSize: 1, criteria: `ID == ${recordId}` });
      if (r.code === 3000) {
        const record = (r.data ?? [])[0] ?? null;
        const v = record?.Authorization_URL ?? null;
        if (v && String(v).trim()) { const url = String(v).trim(); onUpdate(url); return url; }
      }
    } catch (e) { console.warn(`[pollSubscriptionId] Attempt ${attempt} error:`, e); }
    const interval = attempt <= 10 ? 2000 : attempt <= 30 ? 4000 : 8000;
    await new Promise(res => setTimeout(res, interval));
  }
  return null;
}

export async function pollPortalStatus(recordId, onUpdate, ms = 10000, max = 180) {
  for (let i = 1; i <= max; i++) {
    try {
      const r = await ZOHO.CREATOR.API.getAllRecords({ reportName: "All_Contacts", page: 1, pageSize: 1, criteria: `ID == ${recordId}` });
      if (r.code === 3000) {
        const record = (r.data ?? [])[0] ?? null;
        const v = record?.Portal_Status ?? "";
        onUpdate(v);
        if (v === "Active") return v;
      }
    } catch (e) { console.warn(`[pollPortalStatus] Attempt ${i} error:`, e); }
    await new Promise(res => setTimeout(res, ms));
  }
  return null;
}

export async function uploadContactFile(contactRecordId, fileInputId, appName = "buckley-rose", onProgress = null) {
  try {
    const el = document.getElementById(fileInputId);
    if (!el) throw new Error(`No input: #${fileInputId}`);
    const file = el.files[0];
    if (!file) throw new Error("No file selected.");
    if (onProgress) onProgress(10);
    const add = await ZOHO.CREATOR.API.addRecord({
      appName, formName: "Contact_Sub_form",
      data: { data: { Contacts: _cid(contactRecordId) } },
    });
    if (add.code !== 3000) throw new Error(`addRecord: ${add.code}`);
    const rowId = add.data?.ID ?? add.ID;
    if (!rowId) throw new Error("No row ID returned.");
    if (onProgress) onProgress(45);
    const up = await ZOHO.CREATOR.API.uploadFile({ appName, reportName: "All_Contact_Subs", id: rowId, fieldName: "Contact_File_Upload", file });
    if (up && up.code !== 3000) throw new Error(`uploadFile: ${up.code}`);
    if (onProgress) onProgress(100);
    return { success: true, fileName: file.name, message: "Uploaded." };
  } catch (e) {
    console.error("[uploadContactFile] Error:", e);
    if (onProgress) onProgress(0);
    return { success: false, fileName: "", message: e.message ?? "Upload failed." };
  }
}

export async function fetchSubmittedDocs(contactRecordId) {
  try {
    const rows = await fetchAllRecords("All_Contact_Subs", { criteria: `Contacts.ID == ${contactRecordId}` });
    return rows.filter(r => r.Contact_File_Upload).flatMap(r => {
      const arr = Array.isArray(r.Contact_File_Upload) ? r.Contact_File_Upload : [r.Contact_File_Upload];
      return arr.filter(u => typeof u === "string" && u).map((url, i) => {
        const m = url.match(/filepath=([^&]+)/);
        const fp = m ? decodeURIComponent(m[1]) : "";
        return { id: `${r.ID}_${i}`, recordId: r.ID, fileName: fp.replace(/^\d+_/, "") || `Doc_${i + 1}`, downloadUrl: url, raw: r };
      });
    });
  } catch (e) { console.error("[fetchSubmittedDocs] Error:", e); return []; }
}

export async function fetchContactDocCount(contactRecordId) {
  try {
    const rows = await fetchAllRecords("All_Contact_Subs", { criteria: `Contacts.ID == ${contactRecordId}` });
    return rows.filter(r => r.Contact_File_Upload).length;
  } catch (e) { return 0; }
}

export async function fetchCompletedDocs(contactRecordId) {
  try {
    const rows = await fetchAllRecords("All_Documents", { criteria: `Contacts.ID == ${contactRecordId}` });
    return rows.filter(r => r.File_Upload).flatMap(r => {
      const arr = Array.isArray(r.File_Upload) ? r.File_Upload : [r.File_Upload];
      return arr.filter(u => typeof u === "string" && u).map((url, i) => {
        const m = url.match(/filepath=([^&]+)/);
        const fp = m ? decodeURIComponent(m[1]) : "";
        return { id: `${r.ID}_${i}`, recordId: r.ID, fileName: fp.replace(/^\d+_/, "") || `Doc_${i + 1}`, downloadUrl: url, taxYear: r.Tax_Year ?? r.tax_year ?? r.Year ?? null, raw: r };
      });
    });
  } catch (e) { console.error("[fetchCompletedDocs] Error:", e); return []; }
}

// ── PROTECT ───────────────────────────────────────────────────────────────────
export async function fetchProtectRequests(contactRecordId) {
  console.log("[fetchProtectRequests] contactRecordId:", contactRecordId);
  try {
    const rows = await fetchAllRecords("Protect_Services_Request_Report", { criteria: `Contacts.ID == ${contactRecordId}` });
    // Return Added_Time so App.jsx can check the 24-hour window server-side
    return rows.map(r => ({
      id:          r.ID ?? null,
      // New requests store the product name in Protect_Type1 ("Product Type", single line); older ones only have the Protect_Type dropdown
      protectType: r.Protect_Type1 || r.Protect_Type || "",
      status:      r.Status ?? "",
      requestDate: r.Request_Date ?? "",
      addedTime:   r.Added_Time ?? r.added_time ?? null,   // epoch ms or Zoho date string
      raw:         r,
    }));
  } catch (e) { console.error("[fetchProtectRequests] Error:", e); return []; }
}

export async function createProtectRequest(contactRecordId, protectType, appName = "buckley-rose") {
  console.log("[createProtectRequest] contactRecordId:", contactRecordId, "| protectType:", protectType);
  // Try multiple payloads — Zoho's code 3001 can come from wrong field value or wrong ID type.
  // Product name goes in Protect_Type1 ("Product Type", single line) so any product added in Sub Service is accepted;
  // the Protect_Type dropdown is left empty for new requests.
  const attempts = [
    { Contacts: _cid(contactRecordId), Protect_Type1: protectType, Status: "Pending", Request_Date: _today() },
    { Contacts: _cid(contactRecordId), Protect_Type1: protectType },
    { Contacts: String(contactRecordId), Protect_Type1: protectType, Status: "Pending", Request_Date: _today() },
    { Contacts: String(contactRecordId), Protect_Type1: protectType },
  ];
  for (let i = 0; i < attempts.length; i++) {
    try {
      console.log(`[createProtectRequest] Attempt ${i + 1} payload:`, attempts[i]);
      const r = await ZOHO.CREATOR.API.addRecord({ appName, formName: "Protect_Services_Request", data: { data: attempts[i] } });
      console.log(`[createProtectRequest] Attempt ${i + 1} response:`, r);
      if (r.code === 3000) return { success: true, id: r.data?.ID ?? r.ID ?? null };
      console.warn(`[createProtectRequest] Attempt ${i + 1} failed code ${r.code}:`, JSON.stringify(r.error ?? r));
    } catch (e) { console.warn(`[createProtectRequest] Attempt ${i + 1} threw:`, e); }
  }
  console.error("[createProtectRequest] All attempts failed.");
  return { success: false, id: null, message: "Could not create protect request." };
}

export async function fetchProtectCompletedDocs(contactRecordId) {
  try {
    const rows = await fetchAllRecords("Buk_Money_Protect_SF_Report", { criteria: `Buk_Money_Protect.Contact_Name == ${contactRecordId}` });
    return rows
      .filter(r => typeof r.File_Upload === "string" && r.File_Upload.trim())
      .map(r => {
        const url = r.File_Upload.trim();
        const fullUrl = url.startsWith("/api/") ? `https://creator.zoho.eu${url}` : url;
        const m = url.match(/filepath=([^&]+)/);
        const fp = m ? decodeURIComponent(m[1]) : "";
        return { id: r.ID ?? null, recordId: r.ID ?? null, protectType: String(r.Type_field ?? ""), fileName: fp.replace(/^[0-9]+_/, "").replace(/_/g, " ") || String(r.Type_field ?? "") || "Document", downloadUrl: fullUrl, raw: r };
      });
  } catch (e) { console.error("[fetchProtectCompletedDocs] Error:", e); return []; }
}

// ── MAKER ─────────────────────────────────────────────────────────────────────
// Maker form fields confirmed:
//   Contacts     — lookup (integer ID)
//   Request_Type — dropdown: "Pension" | "Savings & Investment" | "Stocks & Shares Investment"
//   Request_Date — date (DD-Mon-YYYY)
//   Status       — dropdown: "Pending"
export async function fetchMakerRequests(contactRecordId) {
  console.log("[fetchMakerRequests] contactRecordId:", contactRecordId);
  try {
    const rows = await fetchAllRecords("Money_Maker_Requests_Report", { criteria: `Contacts.ID == ${contactRecordId}` });
    // Return Added_Time so App.jsx can check the 24-hour window server-side
    return rows.map(r => ({
      id:          r.ID ?? null,
      status:      r.Status ?? "",
      // New requests store the product name in Request_Type1 (single line); older ones use the Request_Type dropdown
      makerType:   r.Request_Type1 || r.Request_Type || r.Product_Type || r.Maker_Type || "",
      requestDate: r.Request_Date ?? "",
      addedTime:   r.Added_Time ?? r.added_time ?? null,
      raw:         r,
    }));
  } catch (e) { console.error("[fetchMakerRequests] Error:", e); return []; }
}

export async function createMakerRequest(contactRecordId, requestType, appName = "buckley-rose") {
  console.log("[createMakerRequest] contactRecordId:", contactRecordId, "| requestType:", requestType);
  // Form fields: Contacts (lookup), Request_Type1 (single line — product name from Sub Service), Request_Date, Status
  // The old Request_Type dropdown is left empty so any product name is accepted.
  const attempts = [
    { Contacts: _cid(contactRecordId), Request_Type1: requestType, Status: "Pending", Request_Date: _today() },
    { Contacts: _cid(contactRecordId), Request_Type1: requestType },
    { Contacts: String(contactRecordId), Request_Type1: requestType, Status: "Pending", Request_Date: _today() },
    { Contacts: String(contactRecordId), Request_Type1: requestType },
  ];
  for (let i = 0; i < attempts.length; i++) {
    try {
      console.log(`[createMakerRequest] Attempt ${i + 1} payload:`, attempts[i]);
      const r = await ZOHO.CREATOR.API.addRecord({ appName, formName: "Money_Maker_Requests", data: { data: attempts[i] } });
      console.log(`[createMakerRequest] Attempt ${i + 1} response:`, r);
      if (r.code === 3000) return { success: true, id: r.data?.ID ?? r.ID ?? null };
      console.warn(`[createMakerRequest] Attempt ${i + 1} failed code ${r.code}:`, JSON.stringify(r.error ?? r));
    } catch (e) { console.warn(`[createMakerRequest] Attempt ${i + 1} threw:`, e); }
  }
  console.error("[createMakerRequest] All attempts failed.");
  return { success: false, id: null, message: "Could not create maker request." };
}

export async function fetchMakerCompletedDocs(contactRecordId) {
  try {
    const rows = await fetchAllRecords("Buk_Money_Maker_SF_Report", { criteria: `Buk_Money_Maker.Contact_Name == ${contactRecordId}` });
    return rows.filter(r => r.File_Upload).map(r => {
      const fileRaw = Array.isArray(r.File_Upload) ? r.File_Upload[0] : r.File_Upload;
      const url = typeof fileRaw === "string" ? fileRaw : "";
      const m = url.match(/filepath=([^&]+)/);
      const fp = m ? decodeURIComponent(m[1]) : "";
      return { id: r.ID ?? null, recordId: r.ID ?? null, makerType: r.Request_Type ?? r.Type_field ?? r.Product_Type ?? "", fileName: fp.replace(/^\d+_/, "") || r.Type_field || "Document", downloadUrl: url, raw: r };
    });
  } catch (e) { console.error("[fetchMakerCompletedDocs] Error:", e); return []; }
}

export async function downloadZohoFile(downloadUrl, fileName) {
  try {
    try {
      await ZOHO.CREATOR.UTIL.navigateParentURL({ action: "open", url: downloadUrl, window: "new" });
    } catch (_e) {
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    await new Promise(res => setTimeout(res, 800));
    return { success: true };
  } catch (e) {
    console.error("[downloadZohoFile] Error:", e);
    return { success: false, message: e.message ?? "Download failed." };
  }
}

export async function fetchFinancialYears() {
  try {
    const rows = await fetchAllRecords("All_Financial_Years");
    const years = rows
      .filter(r => r.This_Year === true || r.This_Year === "true")
      .map(r => ({ id: r.ID ?? null, label: r.Financial_Year ?? "", raw: r }))
      .filter(y => y.label);
    years.sort((a, b) => b.label.localeCompare(a.label));
    return years;
  } catch (e) { console.error("[fetchFinancialYears] Error:", e); return []; }
}

// Find the contact's Buk_Money_Tax record for this financial year, or create it.
async function _getOrCreateTaxMain(contactRecordId, financialYearId, appName) {
  try {
    const existing = await fetchAllRecords("All_Buk_Money_Taxes", { criteria: `Contact_Name == ${contactRecordId} and Financial_Year == ${financialYearId}` });
    if (existing.length > 0 && existing[0].ID) return existing[0].ID;
  } catch (_e) {}
  const mainRec = await ZOHO.CREATOR.API.addRecord({ appName, formName: "Buk_Money_Tax", data: { data: { Contact_Name: _cid(contactRecordId), Financial_Year: financialYearId } } });
  if (mainRec.code !== 3000) throw new Error(`addRecord Buk_Money_Tax: code ${mainRec.code}`);
  const mainId = mainRec.data?.ID ?? mainRec.ID ?? null;
  if (!mainId) throw new Error("No main record ID returned.");
  return mainId;
}

export async function createTaxRecord(contactRecordId, financialYearId, fileInputId, onProgress = null, appName = "buckley-rose") {
  try {
    const el = document.getElementById(fileInputId);
    if (!el) throw new Error(`No input: #${fileInputId}`);
    const file = el.files[0];
    if (!file) throw new Error("No file selected.");
    if (onProgress) onProgress(10);
    const mainId = await _getOrCreateTaxMain(contactRecordId, financialYearId, appName);
    if (onProgress) onProgress(30);
    const subRec = await ZOHO.CREATOR.API.addRecord({ appName, formName: "Buk_Money_Tax_SF", data: { data: { Buk_Money_Tax: mainId, Status: "Pending" } } });
    if (subRec.code !== 3000) throw new Error(`addRecord Buk_Money_Tax_SF: code ${subRec.code}`);
    const subId = subRec.data?.ID ?? subRec.ID ?? null;
    if (!subId) throw new Error("No subform record ID returned.");
    if (onProgress) onProgress(55);
    const up = await ZOHO.CREATOR.API.uploadFile({ appName, reportName: "Buk_Money_Tax_SF_Report", id: subId, fieldName: "File_Upload", file });
    if (up && up.code !== 3000) throw new Error(`uploadFile: code ${up.code}`);
    if (onProgress) onProgress(100);
    return { success: true, fileName: file.name, mainId, subId };
  } catch (e) {
    console.error("[createTaxRecord] Error:", e);
    if (onProgress) onProgress(0);
    return { success: false, fileName: "", message: e.message ?? "Upload failed." };
  }
}

export async function fetchTaxSubmittedDocs(contactRecordId) {
  try {
    const rows = await fetchAllRecords("Buk_Money_Tax_SF_Report", { criteria: `Buk_Money_Tax.Contact_Name == ${contactRecordId}` });
    const parentIds = [...new Set(rows.map(r => { const raw = r.Buk_Money_Tax; if (!raw) return null; return typeof raw === "object" ? String(raw.ID ?? raw.id ?? "").trim() : String(raw).trim(); }).filter(Boolean))];
    let parentYearMap = {};
    if (parentIds.length > 0) {
      try {
        const parentRows = await fetchAllRecords("All_Buk_Money_Taxes", { criteria: `Contact_Name == ${contactRecordId}` });
        parentRows.forEach(pr => {
          const pid = String(pr.ID ?? "").trim(); if (!pid) return;
          const fyRaw = pr.Financial_Year ?? null;
          let label = "Unknown Year";
          if (fyRaw) { label = typeof fyRaw === "object" ? (String(fyRaw.display_value ?? fyRaw.zc_display_value ?? fyRaw.value ?? fyRaw.Financial_Year ?? fyRaw.label ?? "").trim() || "Unknown Year") : (String(fyRaw).trim() || "Unknown Year"); }
          parentYearMap[pid] = label;
        });
      } catch (_e) {}
    }
    return rows.filter(r => typeof r.File_Upload === "string" && r.File_Upload.trim()).map(r => {
      const url = r.File_Upload.trim();
      const m = url.match(/filepath=([^&]+)/);
      const fp = m ? decodeURIComponent(m[1]) : "";
      const rawParent = r.Buk_Money_Tax;
      const parentId = rawParent ? (typeof rawParent === "object" ? String(rawParent.ID ?? rawParent.id ?? "").trim() : String(rawParent).trim()) : "";
     return { id: r.ID ?? null, recordId: r.ID ?? null, fileName: fp.replace(/^[0-9]+_/, "").replace(/_/g, " ") || "Document", downloadUrl: url, fileUrl: url, mainFormId: parentId || "", financialYear: (parentId && parentYearMap[parentId]) ? parentYearMap[parentId] : "Unknown Year", status: r.Status ?? "Pending", raw: r };
    });
  } catch (e) { console.error("[fetchTaxSubmittedDocs] Error:", e); return []; }
}
//https://creatorapp.zohopublic.eu/luke_buckleyrose/buckley-rose/report-perma/Buk_Money_Tax_CRM_SF_Report/FupbuqVJqCNt0xNatSbg3Hm9AwDteOC7Dx4Hvz4xjSdKarZSGCC9UvbfHkqS5J4PQzrRpTHhOPJef0K3UsXMNruRH9huBH6NZV9a
export async function fetchTaxCompletedDocs(contactRecordId) {
  try {
    const rows = await fetchAllRecords("Buk_Money_Tax_CRM_SF_Report", { criteria: `Buk_Money_Tax.Contact_Name == ${contactRecordId}` });
    return rows.filter(r => typeof r.File_Upload === "string" && r.File_Upload.trim()).map(r => {
      const url = r.File_Upload.trim();
      const m = url.match(/filepath=([^&]+)/);
      const fp = m ? decodeURIComponent(m[1]) : "";
      const fyRaw = r["Buk_Money_Tax.Financial_Year"] ?? r.Financial_Year ?? r.Buk_Money_Tax?.Financial_Year ?? null;
      const financialYear = fyRaw ? (typeof fyRaw === "object" ? String(fyRaw.display_value ?? fyRaw.value ?? fyRaw) : String(fyRaw)) : "Unknown Year";
     const TOKEN = "FupbuqVJqCNt0xNatSbg3Hm9AwDteOC7Dx4Hvz4xjSdKarZSGCC9UvbfHkqS5J4PQzrRpTHhOPJef0K3UsXMNruRH9huBH6NZV9a";
const idMatch = url.match(/\/report\/([^\/]+)\/(\d+)\/([^\/]+)\/download/);
const mPath = url.match(/filepath=([^&]+)/);
const fp2 = mPath ? mPath[1] : "";
const recId2 = idMatch ? idMatch[2] : "";
const field2 = idMatch ? idMatch[3] : "File_Upload";
const reportN = idMatch ? idMatch[1] : "Buk_Money_Tax_CRM_SF_Report";
const fullUrl = recId2
  ? `https://creatorapp.zohopublic.eu/file/luke_buckleyrose/buckley-rose/${reportN}/${recId2}/${field2}/download/${TOKEN}?filepath=/${fp2.startsWith("/") ? fp2.slice(1) : fp2}`
  : url;
      return { id: r.ID ?? null, recordId: r.ID ?? null, fileName: fp.replace(/^[0-9]+_/, "").replace(/_/g, " ") || "Document", downloadUrl: fullUrl, financialYear, raw: r };
    });
  } catch (e) { console.error("[fetchTaxCompletedDocs] Error:", e); return []; }
}

// ── MILEAGE ───────────────────────────────────────────────────────────────────
// Mileage is stored in the "Mileage_Lines" subform on Buk_Money_Tax
// (subform form "Mileage_subform", report "Mileage_subform_Report"), under the
// contact's Buk_Money_Tax record for the chosen financial year.
//   Mileage_subform fields:  Date_field (date, DD-Mon-YYYY) · Mileage (single line)
//   Back-link to parent:     Buk_Money_Tax (lookup Zoho adds when the form is used as a subform)
const MILEAGE_SF_FORM   = "Mileage_subform";
const MILEAGE_SF_REPORT = "Mileage_subform_Report";
const MILEAGE_SF_FIELD  = "Mileage_Lines";

function _idOf(v) {
  if (!v) return "";
  return typeof v === "object" ? String(v.ID ?? v.id ?? "").trim() : String(v).trim();
}

// "YYYY-MM-DD" (from <input type="date">) → "DD-Mon-YYYY" for Zoho
function _isoToZoho(dateStr) {
  const p = String(dateStr || "").split("-");
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][parseInt(p[1], 10) - 1];
  return (p.length === 3 && M) ? `${p[2].padStart(2,"0")}-${M}-${p[0]}` : _today();
}

// Edit an existing mileage row (date and mileage) in Mileage_subform_Report.
export async function updateMileageRecord(rowId, dateStr, mileage, appName = "buckley-rose") {
  try {
    const payload = { Date_field: _isoToZoho(dateStr), Mileage: String(mileage) };
    console.log("[updateMileageRecord] id:", rowId, "payload:", payload);
    const r = await ZOHO.CREATOR.API.updateRecord({ appName, reportName: MILEAGE_SF_REPORT, id: String(rowId), data: { data: payload } });
    console.log("[updateMileageRecord] response:", r);
    if (r.code !== 3000) throw new Error(`updateRecord ${MILEAGE_SF_REPORT}: code ${r.code}`);
    return { success: true };
  } catch (e) {
    console.error("[updateMileageRecord] Error:", e);
    return { success: false, message: e.message ?? "Could not update mileage." };
  }
}

// dateStr comes from <input type="date"> as "YYYY-MM-DD".
export async function createMileageRecord(contactRecordId, financialYearId, dateStr, mileage, appName = "buckley-rose") {
  try {
    const row = { Date_field: _isoToZoho(dateStr), Mileage: String(mileage) };
    const mainId = await _getOrCreateTaxMain(contactRecordId, financialYearId, appName);

    // 1) Add the row directly to the subform form, linked to the parent (same pattern as Buk_Money_Tax_SF).
    try {
      const payload = Object.assign({ Buk_Money_Tax: String(mainId) }, row);
      console.log("[createMileageRecord] addRecord payload:", payload);
      const r = await ZOHO.CREATOR.API.addRecord({ appName, formName: MILEAGE_SF_FORM, data: { data: payload } });
      console.log("[createMileageRecord] addRecord response:", r);
      if (r.code === 3000) return { success: true, id: r.data?.ID ?? r.ID ?? null };
    } catch (e1) { console.warn("[createMileageRecord] addRecord failed, trying parent update:", e1); }

    // 2) Fallback: append a row to the parent's Mileage_Lines subform, keeping the existing rows.
    const cur = await ZOHO.CREATOR.API.getRecordById({ appName, reportName: "All_Buk_Money_Taxes", id: String(mainId) });
    const existing = (cur && cur.code === 3000 && Array.isArray(cur.data?.[MILEAGE_SF_FIELD])) ? cur.data[MILEAGE_SF_FIELD] : [];
    const lines = existing.map(l => ({ ID: _idOf(l) })).filter(l => l.ID).concat([row]);
    console.log("[createMileageRecord] updateRecord lines:", lines);
    const u = await ZOHO.CREATOR.API.updateRecord({ appName, reportName: "All_Buk_Money_Taxes", id: String(mainId), data: { data: { [MILEAGE_SF_FIELD]: lines } } });
    console.log("[createMileageRecord] updateRecord response:", u);
    if (u.code !== 3000) throw new Error(`Saving mileage failed: code ${u.code}`);
    return { success: true, id: null };
  } catch (e) {
    console.error("[createMileageRecord] Error:", e);
    return { success: false, id: null, message: e.message ?? "Could not save mileage." };
  }
}

// All mileage rows for the contact, read from Mileage_subform_Report, labelled with their financial year.
export async function fetchMileage(contactRecordId) {
  try {
    // Parent records give the financial year and the IDs of their Mileage_Lines rows.
    const parents = await fetchAllRecords("All_Buk_Money_Taxes", { criteria: `Contact_Name == ${contactRecordId}` });
    const yearByParent = {}; const yearByRow = {};
    parents.forEach(pr => {
      const pid = _idOf(pr.ID);
      const fy = pr.Financial_Year;
      const label = (fy ? (typeof fy === "object" ? String(fy.display_value ?? fy.zc_display_value ?? fy.value ?? "").trim() : String(fy).trim()) : "") || "Unknown Year";
      yearByParent[pid] = label;
      (Array.isArray(pr[MILEAGE_SF_FIELD]) ? pr[MILEAGE_SF_FIELD] : []).forEach(l => { const id = _idOf(l); if (id) yearByRow[id] = label; });
    });

    const rowIds = Object.keys(yearByRow);
    const rows = [];
    // Read those rows from the report in batches of 50.
    for (let i = 0; i < rowIds.length; i += 50) {
      const criteria = rowIds.slice(i, i + 50).map(id => `ID == ${id}`).join(" || ");
      try { rows.push(...await fetchAllRecords(MILEAGE_SF_REPORT, { criteria: `(${criteria})` })); }
      catch (e) { console.warn("[fetchMileage] row batch failed:", e); }
    }
    // Also pick up rows linked by the Buk_Money_Tax back-lookup (in case the parent didn't list them).
    try {
      const linked = await fetchAllRecords(MILEAGE_SF_REPORT, { criteria: `Buk_Money_Tax.Contact_Name == ${contactRecordId}` });
      const seen = new Set(rows.map(r => _idOf(r.ID)));
      linked.forEach(r => { if (!seen.has(_idOf(r.ID))) rows.push(r); });
    } catch { /* back-lookup not available — parent row IDs are enough */ }

    const MON = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
    const dateMs = s => { const m = String(s || "").match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})/); const mi = m ? MON.indexOf(m[2].toLowerCase()) : -1; return mi < 0 ? 0 : new Date(+m[3], mi, +m[1]).getTime(); };
    return rows
      .filter(r => String(r.Mileage ?? "").trim() !== "")
      .map(r => {
        const id = _idOf(r.ID);
        return {
          id,
          date:          String(r.Date_field ?? "").trim(),
          miles:         parseFloat(String(r.Mileage).replace(/[^0-9.]/g, "")) || 0,
          financialYear: yearByRow[id] || yearByParent[_idOf(r.Buk_Money_Tax)] || "Unknown Year",
          raw:           r,
        };
      })
      .sort((a, b) => dateMs(b.date) - dateMs(a.date));
  } catch (e) { console.error("[fetchMileage] Error:", e); return []; }
}

export async function fetchTermsAndConditions() {
  try {
    const rows = await fetchAllRecords("Terms_and_Conditions_Report");
    const r = rows[0] ?? null;
    if (!r) return { termsAndConditions: "", dataSharing: "" };
    return { termsAndConditions: r.Terms_and_Conditions ?? "", dataSharing: r.Data_Sharing ?? "" };
  } catch (e) { console.error("[fetchTermsAndConditions] Error:", e); return { termsAndConditions: "", dataSharing: "" }; }
}

export async function createContactRecord(
  { prefix, firstName, lastName, email, phone, addrLine1, addrLine2, distCity, postalCode, country },
  appName = "buckley-rose"
) {
  console.log("[createContactRecord] Creating contact — email:", email);
  try {
    const nameObj = { first_name: firstName.trim(), last_name: lastName.trim() };
    if (prefix && prefix.trim()) nameObj.prefix = prefix.trim();
    const payload = { Name: nameObj, Email: email.trim(), Portal_Status: "Pending" };
    if (phone && phone.trim()) payload.Phone_Number = phone.trim();
    const addrObj = {};
    if (addrLine1  && addrLine1.trim())  addrObj.Address_Line_1 = addrLine1.trim();
    if (addrLine2  && addrLine2.trim())  addrObj.Address_Line_2 = addrLine2.trim();
    if (distCity   && distCity.trim())   addrObj.District_City  = distCity.trim();
    if (postalCode && postalCode.trim()) addrObj.Postal_Code    = postalCode.trim();
    if (country    && country.trim())    addrObj.Country        = country.trim();
    if (Object.keys(addrObj).length > 0) payload.Address = addrObj;
    console.log("[createContactRecord] Payload:", payload);
    const r = await ZOHO.CREATOR.API.addRecord({ appName, formName: "Contacts", data: { data: payload } });
    console.log("[createContactRecord] Response:", r);
    if (r.code !== 3000) throw new Error(`addRecord Contacts: code ${r.code}`);
    const recordId = r.data?.ID ?? r.ID ?? null;
    if (!recordId) throw new Error("No record ID returned from Contacts form.");
    return { success: true, recordId, message: "Contact created." };
  } catch (e) {
    console.error("[createContactRecord] Error:", e);
    return { success: false, recordId: null, message: e.message ?? "Failed to create contact." };
  }
}
// ── EMAIL NOTIFICATION ────────────────────────────────────────────────────────
// Creates a record in the Email_Notification form.
// Fields: Date_field (current date), Contacts (lookup), Topic (dropdown), Message (multiline)
export async function createEmailNotification(contactRecordId, topic, message, appName = "buckley-rose") {
  console.log("[createEmailNotification] contactRecordId:", contactRecordId, "| topic:", topic);
  try {
    const d = new Date();
    const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()];
    const today = `${String(d.getDate()).padStart(2,"0")}-${M}-${d.getFullYear()}`;
    const payload = { Date_field: today, Topic1: topic, Message: message };
    if (contactRecordId) {
      payload.Contacts = String(contactRecordId);
    }
    console.log("[createEmailNotification] Payload:", payload);
    const r = await ZOHO.CREATOR.API.addRecord({ appName, formName: "Email_Notification", data: { data: payload } });
    console.log("[createEmailNotification] Response:", r);
    if (r.code !== 3000) throw new Error(`addRecord Email_Notification: code ${r.code}`);
    return { success: true, id: r.data?.ID ?? r.ID ?? null };
  } catch (e) {
    console.error("[createEmailNotification] Error:", e);
    return { success: false, id: null, message: e.message ?? "Failed." };
  }
}

// ── SERVICES (dashboard card headers & descriptions) ─────────────────────────
// Rows in All_Services1 are matched by position: 1st = Tax, 2nd = Maker/Mortgages, 3rd = Protect/Wills & Trusts.
export async function fetchServices() {
  try {
    const rows = await fetchAllRecords("All_Services1");
    const pick = (r) => r ? { name: String(r.Service_Name ?? "").trim(), description: String(r.Description ?? "").trim() } : null;
    return { tax: pick(rows[0]), maker: pick(rows[1]), protect: pick(rows[2]) };
  } catch (e) {
    console.error("[fetchServices] Error:", e);
    return { tax: null, maker: null, protect: null };
  }
}

// ── SUB SERVICES (products shown inside a service page) ──────────────────────
// Sub_Service_Report: Service (lookup → All_Services1), Sub_Service_Name, Sub_Service_Line (subform: Product, Show_As_Tile)
// serviceKey uses the same position rule as fetchServices: "tax" | "maker" | "protect"
// Each product gets `direct: true` when Show_As_Tile is ticked — shown on the main page instead of inside its tile.

// Report on the standalone "sub service subform" form — each subform row is a record there
const SUB_SERVICE_LINE_REPORT = "sub_service_subform_Report";

// getAllRecords only returns subform rows as { ID, display_value: "Product Info" },
// so read each row by its ID from the subform's own report to get the real Product / Show_As_Tile / Info fields.
async function _subServiceLines(r) {
  const rows = Array.isArray(r.Sub_Service_Line) ? r.Sub_Service_Line : [];
  return Promise.all(rows.map(async row => {
    if (!row || typeof row !== "object" || row.Product !== undefined || !row.ID) return row;
    try {
      const res = await ZOHO.CREATOR.API.getRecordById({ reportName: SUB_SERVICE_LINE_REPORT, id: String(row.ID) });
      if (res.code === 3000 && res.data && res.data.Product !== undefined) return res.data;
      console.warn("[fetchSubServices] subform row", row.ID, "code:", res?.code, res?.data);
    } catch (e) { console.warn("[fetchSubServices] subform row read failed:", row.ID, e); }
    return row;   // falls back to parsing display_value
  }));
}

// Info → the ⓘ tooltip text on the product card
function _parseLine(l) {
  if (!l || typeof l !== "object") return { name: String(l ?? "").trim(), direct: false, tip: "" };
  if (l.Product !== undefined) {
    return {
      name:   String(l.Product ?? "").trim(),
      direct: l.Show_As_Tile === true || String(l.Show_As_Tile).toLowerCase() === "true",
      tip:    String(l.Info ?? "").trim(),
    };
  }
  // Fallback: "Product true Info text" / "Product false Info text"
  const m = String(l.display_value ?? "").trim().match(/^(.*?)\s+(true|false)(?:\s+([\s\S]*))?$/i);
  if (m) return { name: m[1].trim(), direct: m[2].toLowerCase() === "true", tip: String(m[3] ?? "").trim() };
  return { name: String(l.display_value ?? "").trim(), direct: false, tip: "" };
}

export async function fetchSubServices(serviceKey) {
  try {
    const services = await fetchAllRecords("All_Services1");
    const idx = { tax: 0, maker: 1, protect: 2 }[serviceKey];
    const svc = services[idx];
    if (!svc) return [];
    const svcId = String(svc.ID);
    const rows = await fetchAllRecords("Sub_Service_Report");
    console.log("[fetchSubServices] service:", svcId, "| rows:", rows);
    const mine = rows.filter(r => {
      const s = r.Service;
      const sid = s && typeof s === "object" ? (s.ID ?? s.id) : s;
      return String(sid ?? "") === svcId;
    });
    const cats = await Promise.all(mine.map(async r => {
      const lines = await _subServiceLines(r);
      const products = lines
        .map(_parseLine)
        .filter(p => p.name)
        .map((p, i) => ({ id: String(r.ID) + "_" + i, zt: p.name, label: p.name, direct: p.direct, tip: p.tip }));
      const title = String(r.Sub_Service_Name ?? "").trim();
      // No subform rows → the Sub Service itself is the product, shown directly on the page (tooltip from the main form's Info)
      if (!products.length && title) products.push({ id: String(r.ID) + "_0", zt: title, label: title, direct: true, tip: String(r.Info ?? "").trim() });
      return { id: String(r.ID), title, description: String(r.Description ?? "").trim(), products };
    }));
    // Keep Sub Services with an empty Sub_Service_Line too — they still show their name and Description
    return cats.filter(c => c.title);
  } catch (e) {
    console.error("[fetchSubServices] Error:", e);
    return [];
  }
}

// ── DOCUMENTS INSTRUCTION (Required Documents popup on the Tax upload page) ───
// All_Documents_Instructions: Heading (single line), Description_Line (subform → document_subform: Description)
// The subform has one field, so getAllRecords' display_value is the Description text itself.
export async function fetchDocumentInstructions() {
  try {
    const rows = await fetchAllRecords("All_Documents_Instructions");
    return rows
      .map(r => ({
        id:      String(r.ID),
        heading: String(r.Heading ?? "").trim(),
        items:   (Array.isArray(r.Description_Line) ? r.Description_Line : [])
          .map(l => String((l && typeof l === "object" ? (l.Description ?? l.display_value) : l) ?? "").trim())
          .filter(Boolean),
      }))
      .filter(s => s.heading || s.items.length);
  } catch (e) {
    console.error("[fetchDocumentInstructions] Error:", e);
    return [];
  }
}

export async function fetchNotificationTopics() {
  try {
    const rows = await fetchAllRecords("All_Notification_Topics");
    return rows.map(r => ({ id: r.ID ?? null, label: r.Topic ?? "" })).filter(t => t.label);
  } catch (e) {
    console.error("[fetchNotificationTopics] Error:", e);
    return [];
  }
}
// ── CONNECT WITH ACCOUNTANT ───────────────────────────────────────────────────
// Creates a record in Connect_With_Accountant form.
// Fields: Date_field (current date), Contacts (lookup), Status ("Pending")
export async function createConnectWithAccountant(contactRecordId, appName = "buckley-rose") {
  console.log("[createConnectWithAccountant] contactRecordId:", contactRecordId);
  try {
    const d = new Date();
    const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()];
    const today = `${String(d.getDate()).padStart(2,"0")}-${M}-${d.getFullYear()}`;
    const payload = { Date_field: today, Status: "Pending" };
    if (contactRecordId) {
      payload.Contacts = String(contactRecordId);
    }
    console.log("[createConnectWithAccountant] Payload:", payload);
    const r = await ZOHO.CREATOR.API.addRecord({ appName, formName: "Connect_With_Accountant", data: { data: payload } });
    console.log("[createConnectWithAccountant] Response:", r);
    if (r.code !== 3000) throw new Error(`code ${r.code}`);
    return { success: true, id: r.data?.ID ?? r.ID ?? null };
  } catch (e) {
    console.error("[createConnectWithAccountant] Error:", e);
    return { success: false, id: null, message: e.message ?? "Failed." };
  }
}

// update the file name...............
// ── UPDATE TAX SUBFORM FILE NAME ──────────────────────────────────────────────
export async function updateTaxSubFormFileName(subRecordId, newName, appName = "buckley-rose") {
  console.log("[updateTaxSubFormFileName] subRecordId:", subRecordId, "| newName:", newName);
  const fieldCandidates = ["Display_Name", "File_Name", "Document_Name"];
  for (let i = 0; i < fieldCandidates.length; i++) {
    try {
      const payload = {};
      payload[fieldCandidates[i]] = newName.trim();
      const r = await ZOHO.CREATOR.API.updateRecord({
        appName,
        reportName: "Buk_Money_Tax_SF_Report",
        id: String(subRecordId),
        data: { data: payload },
      });
      if (r.code === 3000) return { success: true };
    } catch (e) {
      console.warn(`[updateTaxSubFormFileName] Attempt ${i + 1} threw:`, e);
    }
  }
  return { success: false, message: "Could not update file name in Zoho." };
}
// ── DELETE OLD SUBFORM RECORD + CREATE NEW WITH RENAMED FILE ─────────────────
// Flow:
//   1. Delete the old Buk_Money_Tax_SF_Report record by subform ID
//   2. Create a new Buk_Money_Tax_SF record linked to same mainFormId
//   3. Upload the file fetched from fileUrl, renamed to newFileName
// ── RENAME TAX SUBFORM RECORD ─────────────────────────────────────────────────
// Strategy: update the existing record's name field only — no delete/re-upload.
// This avoids binary corruption and blank page issues entirely.
// Field priority: tries Custom_Name, then Display_Name, then Document_Name.
export async function deleteAndRenameTaxSubRecord(
  { subRecordId, mainFormId, fileUrl, newFileName, status },
  appName = "buckley-rose"
) {
  console.log("[deleteAndRenameTaxSubRecord SKS]", { subRecordId, mainFormId, newFileName });

  function getExt(name) {
    var i = name.lastIndexOf(".");
    return i > 0 ? name.slice(i) : "";
  }

  function detectMime(str) {
    if (!str || str.length < 4) return "application/octet-stream";
    var b0 = str.charCodeAt(0);
    var b1 = str.charCodeAt(1);
    var b2 = str.charCodeAt(2);
    var b3 = str.charCodeAt(3);
    // PDF: %PDF
    if (b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46) return "application/pdf";
    // JPEG: FF D8
    if (b0 === 0xFF && b1 === 0xD8) return "image/jpeg";
    // PNG: 89 50 4E 47
    if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47) return "image/png";
    // ZIP/DOCX/XLSX: PK 03 04
    if (b0 === 0x50 && b1 === 0x4B && b2 === 0x03 && b3 === 0x04) return "application/zip";
    // DOC/XLS: D0 CF 11 E0
    if (b0 === 0xD0 && b1 === 0xCF && b2 === 0x11 && b3 === 0xE0) return "application/msword";
    return "application/octet-stream";
  }
  var safeExtB = getExt(newFileName);
  console.log("newFileName:",newFileName)
  // console.log("safeExtB:",safeExtB)
  var config = {
    api_name:"UpdateFIles",
    http_method:"POST",
    payload:{
      "datamap":{
        "record_id":subRecordId,
        "fileName":newFileName
      }
    },
    public_key:"8DKVyVwhU5vH7ytyG1pfNAVCO"
  };
const invoke_customfunction = await ZOHO.CREATOR.API.invokeCustomApi(config);
  console.log("invoke_customfunction:",invoke_customfunction)
  if (invoke_customfunction && invoke_customfunction.code === 3000) {
    return { success: true, code: 3000 };
  }
  return { success: false, message: "Custom API returned code: " + (invoke_customfunction && invoke_customfunction.code) };




  
}