import { useState, useEffect, useRef } from "react";
import { initZoho, checkUserPackageStatus, fetchPackages, fetchPackageById,
  updateContactOnTCConfirm, updateChoosedLink, pollSubscriptionId, pollPortalStatus,
  uploadContactFile, fetchSubmittedDocs, fetchContactDocCount, fetchCompletedDocs,
  downloadZohoFile, fetchProtectRequests, createProtectRequest,
  fetchMakerRequests, createMakerRequest,
  fetchFinancialYears, fetchTaxSubmittedDocs, fetchTaxCompletedDocs, createTaxRecord,
  fetchTermsAndConditions,
  createContactRecord,
  createConnectWithAccountant,
  createEmailNotification,
  updateTaxSubFormFileName,
  deleteAndRenameTaxSubRecord,
  fetchNotificationTopics,
  fetchServices,
  fetchSubServices,
  fetchDocumentInstructions,
  createMileageRecord,
  fetchMileage,
  updateMileageRecord,
} from "./Zohoapi";

const LOGO_URL = "https://creatorapp.zohopublic.eu/file/luke_buckleyrose/buckley-rose/All_Organization_Details/224735000000021039/Image/image-download/fjpZdubfyU9fjAXCBvz7Xn2Hx8PUpNsQhbXFxdKtCme3nGbM0u5TkKaBPWR8VjqnAK9ykfeZsbjSxZt3wR5fGWuCUr3xy7Pkj6dp?filepath=/1774928378801734_BUK_MONEY_LOGO_-_white_circle.png";

const PHONE_NUMBER = "0115 6660992";
const PHONE_TEL    = "01156660992";
const CONTACT_EMAIL = "tax@bukmoney.co.uk";

var MESSAGE_TOPICS = [
  "Technical issue",
  "Speak with an accountant",
  "Billing query",
  "Talk about our finance services",
  "Something else",
];

var _globalContactId = null;
function _setGlobalContactId(id) { _globalContactId = id || null; }

/* ── FIX 1: Global modal trigger — use a ref-based approach so it's always registered ── */
var _openMsgModalRef = { current: null };
function sendEmail(e, contactRecordId) {
  if (e && e.preventDefault) e.preventDefault();
  var rid = contactRecordId || _globalContactId || null;
  if (_openMsgModalRef.current) {
    _openMsgModalRef.current(rid);
  } else {
    console.warn("[sendEmail] _openMsgModal not registered yet");
  }
}

/* ── MessageModal — pure React, always mounted in App ───────────────────── */
function MessageModal() {
  var _open = useState(false);  var open = _open[0];  var setOpen = _open[1];
  var _rid  = useState(null);   var rid  = _rid[0];   var setRid  = _rid[1];
 var _top  = useState("");     var topic = _top[0];  var setTopic = _top[1];
var _msg  = useState("");     var msg  = _msg[0];   var setMsg  = _msg[1];
var _err  = useState("");     var err  = _err[0];   var setErr  = _err[1];
var _stat = useState("idle"); var stat = _stat[0];  var setStat = _stat[1];
var _tops = useState([]);     var topics = _tops[0]; var setTopics = _tops[1];
var _tl   = useState(false);  var topicsLoading = _tl[0]; var setTopicsLoading = _tl[1];
var _to   = useState(false);  var topicOpen = _to[0]; var setTopicOpen = _to[1];

  /* FIX 1: Register opener using the ref so it's always available immediately */
  useEffect(function() {
    setTopicsLoading(true);
    fetchNotificationTopics().then(function(t) {
      setTopics(t);
      setTopicsLoading(false);
    }).catch(function() { setTopicsLoading(false); });
  }, []);

  useEffect(function() {
    _openMsgModalRef.current = function(id) {
      setRid(id);
     setTopic("");
      setMsg("");
      setErr("");
      setStat("idle");
      setTopicOpen(false);
      setOpen(true);
    };
    return function() { _openMsgModalRef.current = null; };
  }, []);

  function close() { if (stat === "sending") return; setOpen(false); }

  function submit() {
    if (!topic) { setErr("Please select a topic."); return; }
    if (!msg.trim()) { setErr("Please enter a message."); return; }
    setErr(""); setStat("sending");
    createEmailNotification(rid, topic, msg.trim())
      .then(function(r) { r && r.success ? setStat("success") : setStat("error"); })
      .catch(function() { setStat("error"); });
  }

  if (!open) return null;

  var isSending = stat === "sending";
  var isSuccess = stat === "success";
  var isError   = stat === "error";

  return (
    <div onClick={close} style={{ position: "fixed", inset: 0, background: "rgba(9,39,39,.55)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(3px)" }}>
      <div onClick={function(e) { e.stopPropagation(); }} style={{ background: "#fff", borderRadius: 20, width: "100%", maxWidth: 440, boxShadow: "0 20px 56px rgba(9,39,39,.22)", overflow: "hidden", animation: "up .3s cubic-bezier(.22,1,.36,1) both" }}>
        <div style={{ background: "#092727", padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(226,242,8,.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ color: "#e2f208" }}>
                <path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-7 11H7v-2h6v2zm3-4H7V7h9v2z"/>
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 800, color: "#fff", fontSize: 15 }}>Send Us a Message</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,.5)" }}>Our team will get back to you shortly</div>
            </div>
          </div>
          <button onClick={close} disabled={isSending} style={{ background: "rgba(255,255,255,.1)", border: "none", borderRadius: 8, color: "#fff", width: 32, height: 32, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>×</button>
        </div>
        <div style={{ padding: "22px 20px 20px" }}>
          {isSuccess ? (
            <div style={{ textAlign: "center", padding: "16px 0 8px" }}>
              <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", fontSize: 26 }}>✅</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#092727", marginBottom: 6 }}>Message Sent!</div>
              <div style={{ fontSize: 13, color: "#8fa8a8", lineHeight: 1.6 }}>Thanks for getting in touch. Our team will get back to you shortly.</div>
              <button onClick={close} style={{ marginTop: 20, background: "#092727", color: "#fff", border: "none", borderRadius: 10, padding: "11px 28px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>Done</button>
            </div>
          ) : isError ? (
            <div style={{ textAlign: "center", padding: "16px 0 8px" }}>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#cd2b32", marginBottom: 8 }}>Failed to Send</div>
              <div style={{ fontSize: 13, color: "#8fa8a8", marginBottom: 18 }}>Please try again.</div>
              <button onClick={function() { setStat("idle"); }} style={{ background: "#092727", color: "#fff", border: "none", borderRadius: 10, padding: "11px 28px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>Try Again</button>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 14, position: "relative" }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#8fa8a8", letterSpacing: 1, textTransform: "uppercase", display: "block", marginBottom: 7 }}>What would you like to discuss?</label>
                <div
                  onClick={function() { if (!topicsLoading) setTopicOpen(function(v) { return !v; }); }}
                  style={{ width: "100%", border: "1.5px solid " + (err && !topic ? "#cd2b32" : "#dde6e6"), borderRadius: 10, padding: "11px 13px", fontSize: 14, color: topic ? "#1a2e2e" : "#8fa8a8", background: "#fff", outline: "none", fontFamily: "'DM Sans',sans-serif", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", userSelect: "none", boxSizing: "border-box" }}>
                  <span>{topic ? (topics.find(function(t) { return t.id === topic; }) || { label: topic }).label : "— Select a topic —"}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9aa3b0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, transition: "transform .2s", transform: topicOpen ? "rotate(180deg)" : "none" }}><path d="M6 9l6 6 6-6"/></svg>
                </div>
                {topicOpen && (
                  <div style={{ position: "absolute", left: 0, right: 0, top: "calc(100% + 4px)", background: "#fff", border: "1.5px solid #dde6e6", borderRadius: 10, boxShadow: "0 8px 24px rgba(9,39,39,.12)", zIndex: 999, maxHeight: 180, overflowY: "auto" }}>
                    {topicsLoading
                      ? <div style={{ padding: "12px 14px", fontSize: 13, color: "#8fa8a8" }}>Loading…</div>
                      : (topics.length > 0 ? topics : MESSAGE_TOPICS.map(function(t) { return { id: t, label: t }; })).map(function(t) {
                          return (
                            <div key={t.id} onClick={function() { setTopic(t.id); setTopicOpen(false); setErr(""); }}
                              style={{ padding: "11px 14px", fontSize: 14, color: t.id === topic ? "#fff" : "#1a2e2e", background: t.id === topic ? "#092727" : "transparent", cursor: "pointer", transition: "background .12s", fontFamily: "'DM Sans',sans-serif" }}
                              onMouseOver={function(e) { if (t.id !== topic) e.currentTarget.style.background = "#f0f4f4"; }}
                              onMouseOut={function(e) { if (t.id !== topic) e.currentTarget.style.background = "transparent"; }}>
                              {t.label}
                            </div>
                          );
                        })
                    }
                  </div>
                )}
              </div>
              <div style={{ marginBottom: err ? 10 : 18 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#8fa8a8", letterSpacing: 1, textTransform: "uppercase", display: "block", marginBottom: 7 }}>Your Message</label>
                <textarea value={msg} onChange={function(e) { setMsg(e.target.value); setErr(""); }} rows={4} placeholder="Tell us a bit more…"
                  style={{ width: "100%", border: "1.5px solid " + (err && !msg.trim() ? "#cd2b32" : "#dde6e6"), borderRadius: 10, padding: "11px 13px", fontSize: 14, color: "#1a2e2e", outline: "none", fontFamily: "'DM Sans',sans-serif", resize: "vertical", boxSizing: "border-box" }} />
              </div>
              {err && <div style={{ fontSize: 12, color: "#cd2b32", fontWeight: 600, marginBottom: 12 }}>⚠ {err}</div>}
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={close} style={{ flex: 1, background: "#f0f4f4", color: "#092727", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>Cancel</button>
                <button onClick={submit} disabled={isSending}
                  style={{ flex: 2, background: "#092727", color: "#fff", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 14, cursor: isSending ? "not-allowed" : "pointer", fontFamily: "'DM Sans',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                  {isSending
                    ? <><span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin .9s linear infinite" }} /> Sending…</>
                    : "Send Message"
                  }
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MsgIcon({ size }) {
  var s = size || 15;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-7 11H7v-2h6v2zm3-4H7V7h9v2z"/>
    </svg>
  );
}

var _tipSetters = [];
function _closeAllTips(except) {
  _tipSetters.forEach(function(fn) { if (fn !== except) fn(false); });
}

function TipIcon({ tip }) {
  var _s = useState(false); var show = _s[0]; var setShow = _s[1];

  useEffect(function() {
    _tipSetters.push(setShow);
    return function() {
      var idx = _tipSetters.indexOf(setShow);
      if (idx !== -1) _tipSetters.splice(idx, 1);
    };
  }, []);

  if (!tip) return null;

  function toggle(e) {
    e.stopPropagation();
    var next = !show;
    if (next) _closeAllTips(setShow);
    setShow(next);
  }

  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <button
        onClick={toggle}
        title="Click More"
        style={{ background: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.2)", borderRadius: "50%", width: 20, height: 20, display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0, flexShrink: 0, transition: "background .15s" }}
        onMouseOver={function(e) { e.currentTarget.style.background = "rgba(255,255,255,.22)"; }}
        onMouseOut={function(e) { e.currentTarget.style.background = "rgba(255,255,255,.12)"; }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.8)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
      </button>
      {show && (
        <span
          onClick={function(e) { e.stopPropagation(); setShow(false); }}
          style={{ position: "absolute", bottom: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)", background: "#092727", color: "rgba(255,255,255,.85)", fontSize: 12, fontWeight: 500, lineHeight: 1.55, padding: "8px 12px", borderRadius: 8, whiteSpace: "normal", width: 210, boxShadow: "0 4px 16px rgba(0,0,0,.35)", border: "1px solid rgba(226,242,8,.2)", zIndex: 200, cursor: "default" }}>
          <span style={{ display: "block", marginBottom: 4, fontSize: 10, fontWeight: 700, color: "#e2f208", letterSpacing: .5, textTransform: "uppercase" }}>Learn More</span>
          {tip}
          <span style={{ position: "absolute", bottom: -6, left: "50%", width: 10, height: 10, background: "#092727", borderRight: "1px solid rgba(226,242,8,.2)", borderBottom: "1px solid rgba(226,242,8,.2)", transform: "translateX(-50%) rotate(45deg)" }} />
        </span>
      )}
    </span>
  );
}

/* FIX 4: MTD Package moved to bottom — PKG_SUBTITLES order hint used in Step1 sort */
const PKG_SUBTITLES = {
  "MTD Income Package": "If you turnover more than £50k per year",
  "MTD Basic Package":  "If you turnover less than £50k per year",
  "LTD Core Package":   "If you are a limited company director",
};

/* Products ticked "Show As Tile" in Zoho go straight on the main page; the rest stay inside their Sub Service tile */
function directProducts(cats) {
  // Direct cards carry their Sub Service record's Description (tiles show it on the tile instead)
  return cats.reduce(function(all, k) {
    return all.concat(k.products.filter(function(p) { return p.direct; }).map(function(p) { return Object.assign({ description: k.description }, p); }));
  }, []);
}
function tileCats(cats) {
  // A Sub Service with no Sub Service Line rows still gets a tile; one whose products are all direct does not
  return cats
    .map(function(k) { return Object.assign({}, k, { products: k.products.filter(function(p) { return !p.direct; }), empty: !k.products.length }); })
    .filter(function(k) { return k.products.length || k.empty; });
}
function tileSubtitle(k) {
  if (k.description) return k.description;
  return k.products.length ? k.products.length + " product" + (k.products.length !== 1 ? "s" : "") : "Message us to find out more";
}

const TAX_TOTAL = 5;

const PREFIXES = ["Mr","Mrs","Ms","Miss","Dr","Prof","Rev","Sir"];

function inputSty(error, readOnly) {
  return {
    fontFamily: "'DM Sans',sans-serif",
    width: "100%",
    border: "1.5px solid " + (error ? "var(--R)" : "var(--G2)"),
    borderRadius: "var(--R8)",
    padding: "11px 13px",
    fontSize: 15,
    color: readOnly ? "var(--G4)" : "var(--G8)",
    background: readOnly ? "var(--G1)" : "var(--W)",
    cursor: readOnly ? "not-allowed" : "text",
    outline: "none",
    transition: "border-color .18s,box-shadow .18s",
    boxSizing: "border-box",
    WebkitAppearance: "none",
    MozAppearance: "none",
    appearance: "none",
  };
}
function selectSty(error) {
  return {
    ...inputSty(error, false),
    cursor: "pointer",
    backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239aa3b0' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 12px center",
    paddingRight: 36,
  };
}

function S(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") return String(v.display_value ?? v.zc_display_value ?? v.value ?? v.name ?? "");
  return String(v);
}

function CSS() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;1,9..40,400&family=DM+Serif+Display:ital@0;1&display=swap');
      *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
      :root{
        --N:#092727;
        --NM:#0d3535;
        --NL:#e8f0f0;
        --R:#cd2b32;
        --RL:#fdf0ee;
        --W:#fff;
        --BG:#f4f7f7;
        --G1:#f0f4f4;
        --G2:#dde6e6;
        --G4:#8fa8a8;
        --G6:#4a6060;
        --G8:#1a2e2e;
        --GR:#15803d;--GRL:#dcfce7;
        --AM:#d97706;--AML:#fef3c7;
        --BL:#1d4ed8;--BLL:#eff6ff;
        --S1:0 1px 3px rgba(9,39,39,.06),0 1px 8px rgba(9,39,39,.04);
        --S2:0 4px 16px rgba(9,39,39,.08),0 1px 4px rgba(9,39,39,.05);
        --S3:0 8px 32px rgba(9,39,39,.10);
        --S4:0 20px 56px rgba(9,39,39,.14);
        --R4:4px;--R8:8px;--R12:12px;--R16:16px;--R20:20px;--R24:24px;
      }
      html,body,#root{height:100%;overflow:hidden;-webkit-text-size-adjust:100%}
      body{background:var(--BG);font-family:'DM Sans',sans-serif;color:var(--G8);line-height:1.5;-webkit-font-smoothing:antialiased}

      .swal2-popup{font-family:'DM Sans',sans-serif!important;border-radius:var(--R16)!important;box-shadow:var(--S4)!important;width:min(90vw,460px)!important;padding:28px 20px!important}
      .swal2-title{font-family:'DM Sans',sans-serif!important;font-weight:800!important;color:var(--N)!important;font-size:19px!important}
      .swal2-html-container{font-family:'DM Sans',sans-serif!important;color:var(--G6)!important;font-size:14px!important;line-height:1.7!important}
      .swal2-confirm{background:var(--N)!important;font-family:'DM Sans',sans-serif!important;font-weight:700!important;border-radius:var(--R8)!important;padding:11px 26px!important;font-size:14px!important;transition:all .2s!important}
      .swal2-confirm:hover{background:var(--NM)!important;transform:translateY(-1px)!important}
      .swal2-cancel{font-family:'DM Sans',sans-serif!important;font-weight:700!important;border-radius:var(--R8)!important;padding:11px 26px!important;font-size:14px!important}
      .swal2-icon.swal2-success{border-color:var(--GR)!important}
      .swal2-icon.swal2-success .swal2-success-ring{border-color:var(--GR)!important}
      .swal2-icon.swal2-success [class^=swal2-success-line]{background:var(--GR)!important}
      .swal2-icon.swal2-error{border-color:var(--R)!important;color:var(--R)!important}
      .swal2-icon.swal2-warning{border-color:var(--AM)!important;color:var(--AM)!important}
      .swal2-timer-progress-bar{background:var(--GR)!important}

      input,select,textarea{font-family:'DM Sans',sans-serif;width:100%;border:1.5px solid var(--G2);border-radius:var(--R8);padding:11px 13px;font-size:16px;color:var(--G8);background:var(--W);outline:none;transition:border-color .18s,box-shadow .18s}
      input:focus,select:focus,textarea:focus{border-color:var(--N);box-shadow:0 0 0 3px rgba(9,39,39,.10)}

      @keyframes up{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
      @keyframes in{from{opacity:0}to{opacity:1}}
      @keyframes spin{to{transform:rotate(360deg)}}
      @keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
      @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
      @keyframes cardIn{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes taxHeroIn{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}

      .fu{animation:up .45s cubic-bezier(.22,1,.36,1) both}
      .hero-card.fu{animation:cardIn .5s cubic-bezier(.22,1,.36,1) both}
      .fi{animation:in .3s ease both}
      .sa{animation:spin .9s linear infinite;display:inline-block}
      .pa{animation:pulse 1.6s ease-in-out infinite}
      .sk{background:linear-gradient(90deg,var(--G1) 25%,var(--G2) 50%,var(--G1) 75%);background-size:200% 100%;animation:shimmer 1.4s ease-in-out infinite;border-radius:var(--R8)}

      .btn{background:var(--N);color:#fff;border:none;border-radius:var(--R8);padding:12px 22px;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:700;cursor:pointer;transition:transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s,background .15s;box-shadow:0 2px 10px rgba(9,39,39,.22);display:inline-flex;align-items:center;gap:7px;min-height:44px;text-decoration:none}
      .btn:hover{background:var(--NM);transform:translateY(-2px) scale(1.02);box-shadow:0 6px 20px rgba(9,39,39,.28)}
      .btn:active{transform:translateY(0) scale(0.98)}
      .btn:disabled{background:var(--G2);color:var(--G4);box-shadow:none;cursor:not-allowed;transform:none}

      .btnr{background:var(--R);color:#fff;border:none;border-radius:var(--R8);padding:12px 22px;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:700;cursor:pointer;transition:all .2s;box-shadow:0 2px 8px rgba(205,43,50,.28);display:inline-flex;align-items:center;gap:7px;min-height:44px;justify-content:center;width:100%}
      .btnr:hover{background:#b02228;transform:translateY(-2px)}
      .btnr:disabled{background:var(--G2);color:var(--G4);box-shadow:none;cursor:not-allowed;transform:none}

      .bck{background:none;border:2px solid #092727;color:#092727;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:7px;padding:7px 14px 7px 10px;margin:-5px 0 22px -2px;border-radius:var(--R8);opacity:1;transition:all .18s;min-height:44px;letter-spacing:.1px}
      .bck:hover{background:#092727;color:#fff}

      .card{background:var(--W);border-radius:var(--R16);border:1px solid var(--G2);box-shadow:var(--S2)}

      .tag{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:99px;font-size:11px;font-weight:700;font-family:'DM Sans',sans-serif}
      .tg{background:var(--GRL);color:var(--GR)}
      .ta{background:var(--AML);color:var(--AM)}
      .tn{background:var(--NL);color:var(--N)}
      .tr{background:var(--RL);color:var(--R)}
      .tb{background:var(--BLL);color:var(--BL)}

      .lbl{font-size:11px;color:var(--G4);letter-spacing:1.3px;font-weight:700;display:block;margin-bottom:7px;text-transform:uppercase}
      .ey{font-size:10px;color:var(--G4);letter-spacing:1.8px;font-weight:700;text-transform:uppercase;margin-bottom:3px}

      ::-webkit-scrollbar{width:5px}
      ::-webkit-scrollbar-thumb{background:var(--G2);border-radius:3px}
      .rt{transform:rotate(90deg);transform-origin:center}
      .ub{height:100%;border-radius:99px;transition:width .4s ease}

      @media(max-width:500px){.slbl{display:none!important}.scon{width:16px!important}.scir{width:30px!important;height:30px!important;font-size:11px!important}}
      @media(max-width:560px){.pkgw{flex-direction:column!important}}
      @media(max-width:480px){.mc{padding:18px 14px 22px!important}.st{padding:14px 14px 4px!important}}
      .pbar{display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;row-gap:4px}
      @media(max-width:360px){.hph{display:none}}

      .svc{background:var(--W);border-radius:var(--R16);border:1px solid var(--G2);box-shadow:var(--S1);padding:17px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;transition:transform .22s cubic-bezier(.22,1,.36,1),box-shadow .22s,border-color .18s;margin-bottom:10px}
      .svc:hover{transform:translateY(-3px);box-shadow:0 8px 28px rgba(9,39,39,.12);border-color:var(--G4)}
      .svc:active{transform:translateY(-1px)}
      .sico{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
      .svc:hover .sico{transform:scale(1.12) rotate(-4deg)}

      .tax-hero{
        background:linear-gradient(135deg,#092727 0%,#0d3535 55%,#0f3d3d 100%);
        border-radius:var(--R20);border:none;
        box-shadow:0 8px 36px rgba(9,39,39,.30),0 2px 8px rgba(9,39,39,.18);
        padding:0;display:block;cursor:pointer;
        transition:transform .25s cubic-bezier(.22,1,.36,1),box-shadow .25s;
        margin-bottom:14px;overflow:hidden;position:relative;
        animation:taxHeroIn .5s cubic-bezier(.22,1,.36,1) both;
        text-align:left;width:100%;
        border-left:4px solid #e2f208;
      }
      .tax-hero::before{content:'';position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,#e2f208 0%,#e2f208 30%,#cd2b32 100%);border-radius:var(--R20) var(--R20) 0 0;}
      .tax-hero::after{content:'';position:absolute;bottom:-20px;right:-20px;width:200px;height:200px;background:radial-gradient(circle,rgba(226,242,8,.12) 0%,transparent 70%);border-radius:50%;pointer-events:none;}
      .tax-hero:hover{transform:translateY(-4px);box-shadow:0 16px 48px rgba(9,39,39,.36),0 4px 12px rgba(9,39,39,.22)}
      .tax-hero:active{transform:translateY(-1px)}
      .tax-hero-inner{padding:22px 22px 20px;position:relative;z-index:1}
      .tax-hero-title{font-size:22px;font-weight:800;color:#fff;letter-spacing:-.3px;margin-bottom:4px;line-height:1.15}
      .tax-hero-sub{font-size:13px;color:rgba(255,255,255,.65);margin-bottom:18px}
      .tax-hero-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
      .tax-hero-cta{display:inline-flex;align-items:center;gap:7px;background:#cd2b32;color:#fff;border:none;border-radius:var(--R8);padding:10px 18px;font-size:13px;font-weight:700;font-family:'DM Sans',sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(205,43,50,.35);transition:background .18s,transform .18s}
      .tax-hero-cta:hover{background:#b02228;transform:translateY(-1px)}
      .tax-hero-yaccent{position:absolute;top:16px;right:20px;width:10px;height:10px;border-radius:50%;background:#e2f208;box-shadow:0 0 18px 6px rgba(226,242,8,.45),0 0 6px 2px rgba(226,242,8,.8)}
      .tax-hero-ydot{position:absolute;bottom:20px;left:22px;width:5px;height:5px;border-radius:50%;background:#e2f208;opacity:.5}
      .tax-hero-ring{flex-shrink:0}

      .prow{background:var(--W);border:1px solid var(--G2);border-radius:var(--R12);padding:14px 16px;display:flex;align-items:center;gap:12px;margin-bottom:8px;box-shadow:var(--S1);transition:box-shadow .2s,border-color .18s}
      .prow:hover{box-shadow:var(--S2);border-color:var(--G4)}
      .ytb{padding:6px 14px;border-radius:99px;font-size:12px;font-weight:700;border:2px solid transparent;cursor:pointer;transition:all .18s;font-family:'DM Sans',sans-serif}
      .yon{background:#ffffff;color:#092727;border-color:var(--N)}
      .yof{background:var(--G1);color:var(--G6)}
      .yof:hover{border-color:var(--N);color:var(--N)}
      .yfolder{background:#092727;border:1.5px solid var(--G2);border-radius:var(--R16);padding:16px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;transition:transform .2s,box-shadow .2s,border-color .18s;margin-bottom:10px;box-shadow:var(--S1)}
      .yfolder:hover{transform:translateY(-2px);box-shadow:var(--S2);border-color:var(--N)}
      .yfolder:active{transform:translateY(0)}

      /* FIX 5: Camera modal — fixed layout so all 4 corners + capture button are visible without scrolling */
      .cam-modal{position:fixed;inset:0;background:#000;z-index:9999;display:flex;flex-direction:column;overflow:hidden}
      .cam-inner{display:flex;flex-direction:column;width:100%;height:100%;max-width:600px;margin:0 auto;position:relative;overflow:hidden}
      .cam-header{background:rgba(9,39,39,.92);backdrop-filter:blur(8px);padding:10px 14px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;z-index:2}
      .cam-viewfinder{position:relative;overflow:hidden;background:#000;flex:1;min-height:0}
      .cam-footer{background:rgba(9,39,39,.92);backdrop-filter:blur(8px);padding:14px 16px;flex-shrink:0;z-index:2}
      .cam-body{padding:14px;background:#fff;flex-shrink:0}
      video{width:100%;height:100%;object-fit:cover;display:block}
      canvas{display:none}

      .addr-suggestion{padding:10px 12px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--G1);transition:background .12s}
      .addr-suggestion:hover{background:var(--NL)}
      .addr-suggestion:last-child{border-bottom:none}
      .addr-dropdown{background:#fff;border:1.5px solid var(--G2);border-radius:var(--R8);box-shadow:var(--S2);max-height:220px;overflow-y:auto;position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:200}
    /* ── Filename edit inline ── */
.fn-edit-input{font-family:'DM Sans',sans-serif;font-size:13px;font-weight:600;color:var(--G8);border:1.5px solid var(--N);border-radius:6px;padding:4px 8px;outline:none;background:#fff;min-width:0;flex:1;transition:box-shadow .15s}
.fn-edit-input:focus{box-shadow:0 0 0 3px rgba(9,39,39,.10)}
.fn-icon-btn{background:none;border:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;padding:4px;transition:background .15s,transform .15s;flex-shrink:0}
.fn-icon-btn:hover{transform:scale(1.12)}
    `}</style>
  );
}

function sw(opts) {
  if (typeof window !== "undefined" && window.Swal) return window.Swal.fire(opts);
  return Promise.resolve({ isConfirmed: true });
}

function dial(e) {
  if (e && e.preventDefault) e.preventDefault();
  var telUrl = "tel:" + PHONE_TEL;
  try {
    if (typeof ZOHO !== "undefined" && ZOHO && ZOHO.CREATOR && ZOHO.CREATOR.UTIL && ZOHO.CREATOR.UTIL.navigateParentURL) {
      ZOHO.CREATOR.UTIL.navigateParentURL({ action: "open", url: telUrl, window: "new" });
      return;
    }
  } catch (err) {
    console.warn("[dial] navigateParentURL failed:", err);
  }
  try {
    if (typeof ZOHO !== "undefined" && ZOHO && ZOHO.CREATOR && ZOHO.CREATOR.UTIL && ZOHO.CREATOR.UTIL.navigateTo) {
      ZOHO.CREATOR.UTIL.navigateTo({ url: telUrl });
      return;
    }
  } catch (err2) {
    console.warn("[dial] navigateTo failed:", err2);
  }
  try {
    var o = window.open(telUrl, "_self");
    if (!o) window.location.href = telUrl;
  } catch (_e) {
    window.location.href = telUrl;
  }
}
function WaIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

function PL({ children, style, className }) {
  return (
    <a href={"tel:" + PHONE_TEL} onClick={dial} className={className || ""}
      style={Object.assign({ textDecoration: "none", cursor: "pointer" }, style || {})}>
      {children}
    </a>
  );
}

function Logo({ h }) {
  var height = h || 36;
  var _ref = useState(false);
  var f = _ref[0]; var setF = _ref[1];
  if (f) return <BukText h={height} />;
  return (
    <img src={LOGO_URL} alt="BUK Money"
      style={{ height: 63, width: "auto", objectFit: "contain", borderRadius: 5 }}
      onError={function() { setF(true); }} />
  );
}
function BukText({ h }) {
  var height = h || 36;
  return (
    <div style={{ height: height, background: "#092727", borderRadius: 6, display: "flex", alignItems: "center", padding: "0 10px", gap: 1 }}>
      <span style={{ fontFamily: "'DM Serif Display',serif", fontSize: height * .45, color: "#fff", letterSpacing: -.5 }}>BUK</span>
      <span style={{ fontFamily: "'DM Serif Display',serif", fontSize: height * .45, color: "#cd2b32", fontStyle: "italic" }}>m</span>
    </div>
  );
}

function TopBar() {
  return (
    <div style={{ background: "#092727", padding: "8px 16px" }}>
      <div className="pbar">
        <span style={{ fontSize: 13, color: "rgba(255,255,255,.65)", fontWeight: 500 }}>Need help?</span>
        <button onClick={function(e) { sendEmail(e, _globalContactId); }}
          style={{ background: "none", border: "none", color: "#fff", fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", padding: 0, fontFamily: "'DM Sans',sans-serif" }}>
          <MsgIcon size={15} />
          Message Us
        </button>
        <span style={{ color: "rgba(255,255,255,.4)", fontSize: 11 }}>Mon–Fri 9am–6pm</span>
      </div>
    </div>
  );
}

function Header({ recordId }) {
  var _ac = useState("idle"); var acStat = _ac[0]; var setAcStat = _ac[1];

  function handleAccountant() {
    var rid = recordId || _globalContactId || null;
    if (!rid) { setAcStat("sending"); setAcStat("done"); return; }
    setAcStat("sending");
    createConnectWithAccountant(rid)
      .then(function() { setAcStat("done"); })
      .catch(function() { setAcStat("done"); });
  }

  return (
    <header style={{ background: "#fff", borderBottom: "1px solid var(--G2)", padding: "8px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: "var(--S1)" }}>
      <div style={{ width: 44 }} />
      <Logo h={48} />
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ position: "relative" }}>
          {(acStat === "sending" || acStat === "done") && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(9,39,39,.45)", zIndex: 9998, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(3px)" }}
              onClick={acStat === "done" ? function() { setAcStat("idle"); } : undefined}>
              <div onClick={function(e) { e.stopPropagation(); }}
                style={{ background: "#fff", borderRadius: 20, width: "100%", maxWidth: 360, boxShadow: "0 20px 56px rgba(9,39,39,.22)", overflow: "hidden", animation: "up .3s cubic-bezier(.22,1,.36,1) both" }}>
                <div style={{ background: "#092727", padding: "16px 20px", display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(226,242,8,.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e2f208" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                      <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
                    </svg>
                  </div>
                  <div style={{ fontWeight: 800, color: "#fff", fontSize: 14 }}>Connect with an Accountant</div>
                </div>
                <div style={{ padding: "28px 24px 24px", textAlign: "center" }}>
                  {acStat === "sending" ? (
                    <>
                      <div className="sa" style={{ width: 36, height: 36, border: "3px solid #e8f0f0", borderTopColor: "#092727", borderRadius: "50%", margin: "0 auto 14px", display: "block" }} />
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#092727" }}>Please wait…</div>
                    </>
                  ) : (
                    <>
                      <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", fontSize: 24 }}>✅</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#092727", marginBottom: 6 }}>Request Sent!</div>
                      <div style={{ fontSize: 13, color: "#4a6060", lineHeight: 1.7, marginBottom: 20 }}>Our team will contact you soon. Thank you!</div>
                      <button onClick={function() { setAcStat("idle"); }}
                        style={{ background: "#092727", color: "#fff", border: "none", borderRadius: 10, padding: "11px 28px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>Done</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
        <button
          onClick={function(e) { sendEmail(e, recordId || _globalContactId); }}
          style={{ width: 60, height: 30, borderRadius: "var(--R8)", background: "var(--NL)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", color: "#092727", cursor: "pointer", transition: "background .18s,transform .18s", flexShrink: 0 }}
          onMouseOver={function(e) { e.currentTarget.style.background = "#d0e4e4"; e.currentTarget.style.transform = "scale(1.08)"; }}
          onMouseOut={function(e) { e.currentTarget.style.background = "var(--NL)"; e.currentTarget.style.transform = ""; }}
        >
          <MsgIcon size={22} />
        </button>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer style={{ background: "#fff", borderTop: "1px solid var(--G2)", padding: "12px 16px", textAlign: "center" }}>
      <p style={{ fontSize: 11, color: "var(--G4)" }}>
        © 2025 BUK Money Ltd
      </p>
      <p style={{ fontSize: 12, marginTop: 5 }}>
        <PL style={{ color: "#092727", fontWeight: 700 }}>📞 {PHONE_NUMBER}</PL>
        <span style={{ color: "var(--G4)", marginLeft: 6 }}>Mon–Fri 9am–6pm</span>
      </p>
    </footer>
  );
}

function Page({ children, mw }) {
  var maxWidth = mw || 720;
  return (
    <>
      <CSS />
      <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11" />
    <MessageModal />
<InfoModal />
      <div style={{ height: "100vh", background: "var(--BG)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <TopBar />
        <Header />
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", WebkitOverflowScrolling: "touch", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "20px 12px 48px" }}>
          <div style={{ width: "100%", maxWidth: maxWidth }}>{children}</div>
        </div>
        <Footer />
      </div>
    </>
  );
}

function Ring({ pct, size, stroke, dark }) {
  var sz = size || 52;
  var sw2 = stroke || 5;
  var dk = dark || false;
  var r = (sz - sw2) / 2;
  var c = 2 * Math.PI * r;
  var off = c - (pct / 100) * c;
  var col = pct === 100 ? "#15803d" : pct >= 50 ? "#d97706" : pct > 0 ? "#cd2b32" : dk ? "rgba(255,255,255,.15)" : "var(--G2)";
  var trk = dk ? "rgba(255,255,255,.15)" : "var(--G1)";
  var tc = dk ? (pct > 0 ? "#fff" : "rgba(255,255,255,.35)") : (pct > 0 ? col : "var(--G4)");
  return (
    <svg width={sz} height={sz} viewBox={"0 0 " + sz + " " + sz} style={{ flexShrink: 0 }}>
      <circle cx={sz / 2} cy={sz / 2} r={r} fill="none" stroke={trk} strokeWidth={sw2} />
      <circle cx={sz / 2} cy={sz / 2} r={r} fill="none" stroke={pct > 0 ? col : "transparent"} strokeWidth={sw2}
        strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
        transform={"rotate(-90 " + (sz/2) + " " + (sz/2) + ")"}
        style={{ transition: "stroke-dashoffset .65s cubic-bezier(.22,1,.36,1)" }} />
      <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle"
        style={{ fill: tc, fontSize: sz * .21, fontWeight: 700, fontFamily: "'DM Sans',sans-serif" }}>
        {pct}%
      </text>
    </svg>
  );
}

function sc(status) {
  var s = S(status).toLowerCase();
  if (!s) return { bg: "var(--NL)", col: "var(--N)" };
  if (s === "complete" || s === "completed") return { bg: "var(--GRL)", col: "var(--GR)" };
  if (s === "pending") return { bg: "var(--AML)", col: "var(--AM)" };
  if (s.includes("progress")) return { bg: "var(--BLL)", col: "var(--BL)" };
  return { bg: "var(--NL)", col: "var(--N)" };
}

function SB({ status }) {
  var _sc = sc(status);
  var s = S(status);
  var lbl = s ? s.charAt(0).toUpperCase() + s.slice(1) : "No Enquiry";
  var isPending = s.toLowerCase() === "pending";
  if (isPending) {
    return <span className="tag" style={{ background: "#092727", color: "#e2f208", fontSize: 11, border: "1px solid rgba(226,242,8,.3)" }}>{lbl}</span>;
  }
  var ic = !s ? "➕" : s.toLowerCase().startsWith("complete") ? "✅" : "🔄";
  return <span className="tag" style={{ background: _sc.bg, color: _sc.col, fontSize: 11 }}>{ic} {lbl}</span>;
}

function UB({ pct, status }) {
  var col = status === "error" ? "var(--R)" : status === "success" ? "var(--GR)" : "var(--N)";
  var lbl = status === "uploading" ? ("Uploading\u2026 " + pct + "%") : status === "success" ? "✅ Uploaded!" : "❌ Failed";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: col }}>{lbl}</span>
        <span style={{ fontSize: 12, color: "var(--G4)" }}>{pct}%</span>
      </div>
      <div style={{ height: 6, background: "var(--G1)", borderRadius: 99, overflow: "hidden" }}>
        <div className="ub" style={{
          width: pct + "%",
          background: status === "error" ? "var(--R)" : status === "success" ? "linear-gradient(90deg,var(--GR),#22c55e)" : "linear-gradient(90deg,#092727,#0d3535)"
        }} />
      </div>
    </div>
  );
}

var STEPS = ["Package", "Terms", "Payment", "Dashboard"];
function StepBar({ cur }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "4px 0 18px", overflow: "hidden" }}>
      {STEPS.map(function(s, i) {
        return (
          <div key={s} style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, minWidth: 0 }}>
              <div className="scir" style={{
                width: 36, height: 36, borderRadius: "50%",
                background: cur > i + 1 ? "var(--GR)" : cur === i + 1 ? "#092727" : "var(--G1)",
                color: cur >= i + 1 ? "#fff" : "var(--G4)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 13, fontWeight: 800,
                boxShadow: cur === i + 1 ? "0 0 0 4px var(--NL)" : "none",
                transition: "all .3s", flexShrink: 0
              }}>
                {cur > i + 1 ? "✓" : i + 1}
              </div>
              <span className="slbl" style={{
                fontSize: 10, color: cur >= i + 1 ? "#092727" : "var(--G4)",
                fontWeight: 700, whiteSpace: "nowrap", letterSpacing: .3
              }}>{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className="scon" style={{
                width: 38, height: 2, margin: "0 2px 18px",
                borderRadius: 99,
                background: cur > i + 1 ? "#092727" : "var(--G2)",
                flexShrink: 0
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Loading() {
  return (
    <Page>
      <div style={{ textAlign: "center", padding: "60px 24px" }} className="fi">
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 28 }}><Logo h={40} /></div>
        <div style={{ width: 48, height: 48, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto 24px" }} className="sa" />
        <div style={{ fontSize: 19, fontWeight: 800, color: "#092727", marginBottom: 5 }}>Verifying your account…</div>
        <div style={{ color: "var(--G4)", fontSize: 14 }}>This will only take a moment.</div>
      </div>
    </Page>
  );
}

function NotFound({ email }) {
  return (
    <Page>
      <div className="card fu" style={{ padding: "32px 20px", textAlign: "center", maxWidth: 460, margin: "0 auto" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--AML)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 22px", fontSize: 32 }}>⚠️</div>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: "#092727", marginBottom: 8 }}>Account Not Found</h2>
        <p style={{ color: "var(--G4)", fontSize: 14, lineHeight: 1.7, marginBottom: 16 }}>No account found for:</p>
        {email && <div style={{ background: "var(--NL)", borderRadius: "var(--R8)", padding: "9px 14px", fontSize: 13, fontWeight: 700, color: "#092727", marginBottom: 22, wordBreak: "break-all" }}>{email}</div>}
        <PL className="btn" style={{ justifyContent: "center", width: "100%" }}>📞 Call Us — {PHONE_NUMBER}</PL>
        <p style={{ fontSize: 12, color: "var(--G4)", marginTop: 10 }}>Mon–Fri · 9am–6pm</p>
      </div>
    </Page>
  );
}

function Waiting({ recordId, onApproved }) {
  var _s = useState(""); var ps = _s[0]; var setPs = _s[1];
  var ref = useRef(false);
  useEffect(function() {
    if (!recordId || ref.current) return;
    ref.current = true;
    pollPortalStatus(recordId, function(s) {
      setPs(s);
      if (s === "Active") setTimeout(onApproved, 1500);
    }, 10000, 180);
  }, [recordId]);
  var ok = ps === "Active";
  return (
    <Page>
      <div className="card fu" style={{ padding: "32px 20px", textAlign: "center", maxWidth: 480, margin: "0 auto" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: ok ? "var(--GRL)" : "#092727", border: "3px solid " + (ok ? "var(--GR)" : "#e2f208"), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, margin: "0 auto 22px" }}>
          {ok ? "✅" : <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#e2f208" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>}
        </div>
        <h2 style={{ fontSize: 21, fontWeight: 800, color: ok ? "#092727" : "#e2f208", marginBottom: 8 }}>{ok ? "You're All Set!" : "Payment Pending"}</h2>
        <p style={{ color: "var(--G4)", fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
          {ok ? "Your account is active. Redirecting…" : "Payment Pending. Our team is reviewing your account."}
        </p>
        <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
          {[0, 1, 2].map(function(i) {
            return <div key={i} className={ok ? "" : "pa"} style={{ width: 7, height: 7, borderRadius: "50%", background: ok ? "var(--GR)" : "#e2f208", animationDelay: (i * .3) + "s" }} />;
          })}
        </div>
      </div>
    </Page>
  );
}

function AppStoreScreen() {
  var IOS_URL     = "https://apps.apple.com/app/buk-money/id000000000";
  var ANDROID_URL = "https://play.google.com/store/apps/details?id=com.bukmoney";

  function openStore(url) {
    try {
      if (typeof ZOHO !== "undefined" && ZOHO && ZOHO.CREATOR && ZOHO.CREATOR.UTIL && ZOHO.CREATOR.UTIL.navigateTo) {
        ZOHO.CREATOR.UTIL.navigateTo({ url: url });
        return;
      }
    } catch (_e) {}
    try {
      var w = window.open(url, "_blank", "noopener,noreferrer");
      if (!w) window.location.href = url;
    } catch (_e2) { window.location.href = url; }
  }

  return (
    <Page>
      <div className="fu" style={{ maxWidth: 460, margin: "0 auto" }}>
        <div style={{
          background: "linear-gradient(135deg,#092727 0%,#0d3535 55%,#0f3d3d 100%)",
          borderRadius: "var(--R20)", padding: "32px 24px 28px",
          textAlign: "center", position: "relative", overflow: "hidden",
          boxShadow: "0 12px 40px rgba(9,39,39,.35)",
          marginBottom: 16,
        }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: "linear-gradient(90deg,#cd2b32,#e84c53)", borderRadius: "var(--R20) var(--R20) 0 0" }} />
          <div style={{ position: "absolute", bottom: -40, right: -40, width: 180, height: 180, background: "rgba(205,43,50,.07)", borderRadius: "50%", pointerEvents: "none" }} />
          <div style={{ position: "absolute", top: -30, left: -30, width: 120, height: 120, background: "rgba(255,255,255,.03)", borderRadius: "50%", pointerEvents: "none" }} />
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}>
            <Logo h={44} />
          </div>
          <div style={{
            width: 72, height: 72, borderRadius: "50%",
            background: "rgba(205,43,50,.18)", border: "2px solid rgba(205,43,50,.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 20px", fontSize: 32,
          }}>✅</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", letterSpacing: -.3, marginBottom: 8, lineHeight: 1.2 }}>
            Direct Debit Set Up!
          </div>
          <div style={{ fontSize: 14, color: "rgba(255,255,255,.65)", lineHeight: 1.7, marginBottom: 6 }}>
            Thank you for setting up your Direct Debit.
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,.5)", lineHeight: 1.6 }}>
            Your account is being reviewed by our team.
          </div>
        </div>
        <div style={{
          background: "#fff", borderRadius: "var(--R16)",
          border: "1px solid var(--G2)", boxShadow: "var(--S2)",
          padding: "24px 20px", textAlign: "center",
          marginBottom: 12,
        }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: "var(--NL)", display: "flex", alignItems: "center",
            justifyContent: "center", margin: "0 auto 16px", color: "#092727",
          }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
              <line x1="12" y1="18" x2="12.01" y2="18"/>
            </svg>
          </div>
          <div style={{ fontSize: 17, fontWeight: 800, color: "#092727", marginBottom: 6 }}>
            Download the BUK Money App
          </div>
          <div style={{ fontSize: 13, color: "var(--G4)", lineHeight: 1.7, marginBottom: 22, maxWidth: 320, margin: "0 auto 22px" }}>
            To upload documents and access all your services, please download the BUK Money app and sign in with your account.
          </div>
          <button onClick={function() { openStore(IOS_URL); }}
            style={{
              width: "100%", background: "#092727", color: "#fff", border: "none",
              borderRadius: "var(--R12)", padding: "14px 20px", marginBottom: 10,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              gap: 12, boxShadow: "0 4px 14px rgba(9,39,39,.22)",
              transition: "transform .2s,box-shadow .2s",
              fontFamily: "'DM Sans',sans-serif",
            }}
            onMouseOver={function(e) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(9,39,39,.3)"; }}
            onMouseOut={function(e) { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 4px 14px rgba(9,39,39,.22)"; }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
            </svg>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,.7)", fontWeight: 500, letterSpacing: .3 }}>Download on the</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#fff", lineHeight: 1.1 }}>App Store</div>
            </div>
          </button>
          <button onClick={function() { openStore(ANDROID_URL); }}
            style={{
              width: "100%", background: "#cd2b32", color: "#fff", border: "none",
              borderRadius: "var(--R12)", padding: "14px 20px",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              gap: 12, boxShadow: "0 4px 14px rgba(205,43,50,.28)",
              transition: "transform .2s,box-shadow .2s",
              fontFamily: "'DM Sans',sans-serif",
            }}
            onMouseOver={function(e) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(205,43,50,.38)"; }}
            onMouseOut={function(e) { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 4px 14px rgba(205,43,50,.28)"; }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
              <path d="M3 20.5v-17c0-.83.94-1.3 1.6-.8l14 8.5c.6.36.6 1.24 0 1.6l-14 8.5c-.66.5-1.6.03-1.6-.8z"/>
            </svg>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,.7)", fontWeight: 500, letterSpacing: .3 }}>Get it on</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#fff", lineHeight: 1.1 }}>Google Play</div>
            </div>
          </button>
        </div>
        <div style={{ textAlign: "center", padding: "4px 0 8px" }}>
          <p style={{ fontSize: 11, color: "var(--G4)", lineHeight: 1.6 }}>
            The app is required to access BUK Money services.<br />
            Once installed, sign in with the same email address you registered with.
          </p>
        </div>
      </div>
    </Page>
  );
}

function PayScreen({ subscriptionId, recordId, onDone }) {
  var _e = useState(0); var el = _e[0]; var setEl = _e[1];
  var _c = useState(false); var clk = _c[0]; var setClk = _c[1];
  var _as = useState(false); var showAppStore = _as[0]; var setShowAppStore = _as[1];

  useEffect(function() {
    if (subscriptionId) return;
    var t = setInterval(function() { setEl(function(s) { return s + 1; }); }, 1000);
    return function() { clearInterval(t); };
  }, [subscriptionId]);

  function fmt(s) { var m = Math.floor(s / 60); var sec = s % 60; return m > 0 ? m + "m " + sec + "s" : sec + "s"; }

  function go(e) {
    e.preventDefault();
    if (clk) return;
    setClk(true);
    if (recordId) { try { updateChoosedLink(recordId); } catch (_e2) {} }
    var op = (function() {
      try {
        if (typeof ZOHO !== "undefined" && ZOHO && ZOHO.CREATOR && ZOHO.CREATOR.UTIL && ZOHO.CREATOR.UTIL.navigateTo) {
          ZOHO.CREATOR.UTIL.navigateTo({ url: subscriptionId });
          return true;
        }
      } catch (_e3) {}
      return false;
    })();
    if (!op) {
      try {
        var w = window.open(subscriptionId, "_blank", "noopener,noreferrer");
        if (!w) window.location.href = subscriptionId;
      } catch (_e4) { window.location.href = subscriptionId; }
    }
    setTimeout(function() { setShowAppStore(true); }, 1200);
  }

  if (showAppStore) return <AppStoreScreen />;

  if (subscriptionId) {
    return (
      <div className="fu" style={{ textAlign: "center", padding: "8px 0" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <Logo h={40} />
        </div>
        
        <h2 style={{ fontSize: 22, fontWeight: 800, color: "#092727", marginBottom: 8 }}>Set Up Your Direct Debit</h2>
        <p style={{ color: "var(--G4)", fontSize: 14, maxWidth: 380, margin: "0 auto 28px", lineHeight: 1.7 }}>
          Your payment link is ready. Tap below to complete your Direct Debit setup securely via GoCardless.
        </p>
        <button onClick={go} disabled={clk} className="btn" style={{ justifyContent: "center", width: "100%", fontSize: 15, padding: "14px 22px" }}>
          {clk
            ? <><span className="sa" style={{ width: 15, height: 15, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block" }} /> Opening…</>
            : <>Complete Direct Debit Setup <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg></>
          }
        </button>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--G4)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <p style={{ fontSize: 12, color: "var(--G4)" }}>Secured by GoCardless</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fu" style={{ textAlign: "center", padding: "8px 0" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
        <Logo h={36} />
      </div>
      <div style={{ width: 52, height: 52, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto 24px" }} className="sa" />
      <h2 style={{ fontSize: 20, fontWeight: 800, color: "#092727", marginBottom: 8 }}>Creating your payment link…</h2>
      <p style={{ color: "var(--G4)", fontSize: 14, lineHeight: 1.7, maxWidth: 360, margin: "0 auto 28px" }}>Please don't close this page. This usually takes a moment.</p>
      <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 4, background: "var(--NL)", borderRadius: "var(--R12)", padding: "16px 40px" }}>
        <div className="ey">Elapsed</div>
        <div style={{ fontSize: 32, fontWeight: 800, color: "#092727", fontVariantNumeric: "tabular-nums" }}>{fmt(el)}</div>
      </div>
    </div>
  );
}

/* ══ STEP 1 — FIX 4: MTD Income Package sorted to bottom ══ */
function Step1({ onNext }) {
  var _p = useState([]); var pkgs = _p[0]; var setPkgs = _p[1];
  var _l = useState(true); var loading = _l[0]; var setLoading = _l[1];
  var _s = useState(null); var sel = _s[0]; var setSel = _s[1];

  useEffect(function() {
    fetchPackages().then(function(r) {
    var sorted = (r.packages || []).slice().sort(function(a, b) {
  /* Sort by monthlyFee descending (highest first), then by oneTimeFee descending */
 var ORDER = [42, 62, 19];
var ai = ORDER.indexOf(a.monthlyFee); var bi = ORDER.indexOf(b.monthlyFee);
var ar = ai === -1 ? 99 : ai; var br = bi === -1 ? 99 : bi;
return ar - br;
});
      setPkgs(sorted);
      setLoading(false);
    });
  }, []);

  var sp = pkgs.find(function(p) { return p.zohoId === sel; });

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "56px 24px" }}>
        <div style={{ width: 44, height: 44, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto 16px" }} className="sa" />
        <p style={{ color: "var(--G4)", fontSize: 14, fontWeight: 500 }}>Loading packages…</p>
      </div>
    );
  }
  if (!pkgs.length) {
    return (
      <div style={{ textAlign: "center", padding: "56px 24px" }}>
        <div style={{ fontSize: 44, marginBottom: 14 }}>⚠️</div>
        <h3 style={{ color: "#092727", marginBottom: 10, fontSize: 19, fontWeight: 800 }}>No packages available</h3>
        <PL className="btn">📞 Call Us</PL>
      </div>
    );
  }
  return (
    <div className="fu">
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--NL)", borderRadius: 99, padding: "4px 12px", marginBottom: 12 }}>
          <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#092727", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 800 }}>1</div>
          <span style={{ fontSize: 11, color: "#092727", fontWeight: 700, letterSpacing: .4 }}>STEP 1 OF 3</span>
        </div>
        <h2 style={{ fontSize: 26, fontWeight: 800, color: "#092727", marginBottom: 6, letterSpacing: -.3 }}>Choose Your Package</h2>
        <p style={{ color: "var(--G4)", fontSize: 14, lineHeight: 1.6 }}>Your advisor will have discussed the right package for you.</p>
      </div>
      <div className="pkgw" style={{ display: "flex", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
        {pkgs.map(function(p, i) {
          var isSel = sel === p.zohoId;
          return (
            <div key={p.zohoId} onClick={function() { setSel(p.zohoId); }} className="fu"
              style={{ flex: "1 1 200px", minWidth: 0, border: "2px solid " + (isSel ? "#092727" : "var(--G2)"), borderRadius: "var(--R16)", padding: "20px 15px", cursor: "pointer", background: isSel ? "#092727" : "#fff", position: "relative", transition: "all .25s cubic-bezier(.22,1,.36,1)", boxShadow: isSel ? "0 8px 32px rgba(9,39,39,.28)" : "var(--S1)", overflow: "hidden", animationDelay: (i * 0.08) + "s" }}>
              {!isSel && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "var(--G2)", borderRadius: "var(--R16) var(--R16) 0 0" }} />}
              {isSel && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "#cd2b32", borderRadius: "var(--R16) var(--R16) 0 0" }} />}
              {isSel && <div style={{ position: "absolute", top: 14, right: 14, width: 24, height: 24, borderRadius: "50%", background: "#cd2b32", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 900, boxShadow: "0 2px 8px rgba(205,43,50,.4)" }}>✓</div>}
              <div style={{ width: 40, height: 40, borderRadius: 11, background: isSel ? "rgba(255,255,255,.12)" : "var(--NL)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14, color: isSel ? "rgba(255,255,255,.9)" : "#092727" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /><line x1="12" y1="12" x2="12" y2="16" /><line x1="10" y1="14" x2="14" y2="14" />
                </svg>
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, color: isSel ? "#fff" : "#092727", marginBottom: 4, lineHeight: 1.2 }}>{p.name}</div>
              {p.agreementDuration && <div style={{ fontSize: 11, color: isSel ? "rgba(255,255,255,.55)" : "var(--G4)", fontWeight: 600, marginBottom: 14 }}>{p.agreementDuration}</div>}
              <div style={{ borderTop: "1px solid " + (isSel ? "rgba(255,255,255,.12)" : "var(--G1)"), paddingTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {p.oneTimeFee > 0 && (
                  <div style={{ background: isSel ? "rgba(255,255,255,.1)" : "var(--G1)", borderRadius: "var(--R8)", padding: "8px 12px", flex: 1 }}>
                    <div style={{ fontSize: 9, color: isSel ? "rgba(255,255,255,.45)" : "var(--G4)", letterSpacing: 1.2, fontWeight: 700, marginBottom: 3, textTransform: "uppercase" }}>One-Time</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: isSel ? "#fff" : "var(--G8)" }}>£{p.oneTimeFee.toLocaleString()}</div>
                  </div>
                )}
                {p.monthlyFee > 0 && (
                  <div style={{ background: isSel ? "rgba(205,43,50,.2)" : "var(--NL)", borderRadius: "var(--R8)", padding: "8px 12px", flex: 1, border: isSel ? "1px solid rgba(205,43,50,.3)" : "none" }}>
                    <div style={{ fontSize: 9, color: isSel ? "rgba(255,255,255,.45)" : "var(--G4)", letterSpacing: 1.2, fontWeight: 700, marginBottom: 3, textTransform: "uppercase" }}>Per Month</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: isSel ? "#fff" : "#092727" }}>£{p.monthlyFee.toLocaleString()}</div>{p.description && (
  <div style={{ fontSize: 11, fontWeight: 700, color: isSel ? "#e2f208" : "#cd2b32", marginTop: 6, lineHeight: 1.45 }}>
    {p.description}
  </div>
)}
                  {PKG_SUBTITLES[p.name] && (
  <div style={{
    fontSize: 11,
    fontWeight: 800,
    color: isSel ? "#e2f208" : "#cd2b32",
    marginTop: 6,
    lineHeight: 1.4,
    padding: "5px 8px",
    background: isSel
      ? "rgba(226,242,8,.12)"
      : "rgba(205,43,50,.08)",
    borderRadius: 6,
    border: isSel
      ? "1px solid rgba(226,242,8,.3)"
      : "1px solid rgba(205,43,50,.2)",
  }}>
    ℹ {PKG_SUBTITLES[p.name]}
  </div>
)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {sp && (
        <div className="fi" style={{ background: "var(--GRL)", border: "1.5px solid var(--GR)", borderRadius: "var(--R12)", padding: "12px 16px", marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--GR)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 800, flexShrink: 0 }}>✓</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: "var(--G8)" }}>{sp.name}</div>
            <div style={{ fontSize: 11, color: "var(--G6)" }}>
              {sp.monthlyFee > 0 ? "£" + sp.monthlyFee.toLocaleString() + " / month" : ""}
              {sp.agreementDuration ? " · " + sp.agreementDuration : ""}
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button className="btn" style={{ padding: "13px 28px", fontSize: 15, gap: 8 }}
          onClick={function() {
            if (!sel) { sw({ title: "Please select a package", icon: "warning", confirmButtonText: "OK" }); return; }
            onNext({ package: sp });
          }}>
          Continue to Terms
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/* ══ STEP 2 ══ */
function Step2({ data, onNext, onBack }) {
  var _t = useState(false); var tcs = _t[0]; var setTcs = _t[1];
  var _g = useState(false); var gdpr = _g[0]; var setGdpr = _g[1];
  var _ts = useState(new Date().toLocaleString("en-GB")); var ts = _ts[0];
  var _sb = useState(false); var sub = _sb[0]; var setSub = _sb[1];
  var _py = useState(false); var pay = _py[0]; var setPay = _py[1];
  var _sid = useState(null); var sid = _sid[0]; var setSid = _sid[1];
  var pr = useRef(false);
  var _tt = useState(""); var termsText = _tt[0]; var setTermsText = _tt[1];
  var _dt = useState(""); var dataText = _dt[0]; var setDataText = _dt[1];
  var _lt = useState(true); var loadingTerms = _lt[0]; var setLoadingTerms = _lt[1];

  useEffect(function() {
    fetchTermsAndConditions().then(function(t) {
      setTermsText(t.termsAndConditions || "");
      setDataText(t.dataSharing || "");
      setLoadingTerms(false);
    }).catch(function() { setLoadingTerms(false); });
  }, []);

  async function go() {
    if (!tcs || !gdpr || sub) return;
    try {
      var r = await sw({ title: "Confirm & Proceed", html: "You are agreeing to the <strong>" + (data.package && data.package.name) + "</strong> service agreement and Direct Debit setup. Are you ready?", icon: "question", showCancelButton: true, confirmButtonText: "Yes, Confirm", cancelButtonText: "Cancel" });
      if (!r || !r.isConfirmed) return;
      setSub(true);
      await updateContactOnTCConfirm(data.recordId, (data.package && data.package.zohoId) || null);
      setSub(false); setPay(true);
      if (!pr.current) {
        pr.current = true;
        pollSubscriptionId(data.recordId, function(id) { setSid(id); }, 5000, 60);
      }
    } catch (err) {
      setSub(false);
      sw({ title: "Something went wrong", text: (err && err.message) || "Please try again.", icon: "error" });
    }
  }

  if (pay) {
    return <PayScreen subscriptionId={sid} recordId={data.recordId} onDone={function() { if (typeof onNext === "function") onNext({}); }} />;
  }

  var pkg = data.package;

  function DocBox({ icon, title, body, loading, checked }) {
    return (
      <div style={{ background: checked ? "var(--NL)" : "var(--G1)", borderRadius: "var(--R12)", border: "1.5px solid " + (checked ? "#092727" : "var(--G2)"), marginBottom: 10, overflow: "hidden", transition: "border-color .2s,background .2s" }}>
        <div style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid " + (checked ? "rgba(9,39,39,.08)" : "var(--G2)") }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: checked ? "#092727" : "var(--G2)", display: "flex", alignItems: "center", justifyContent: "center", color: checked ? "#fff" : "var(--G4)", flexShrink: 0, transition: "all .2s" }}>{icon}</div>
          <div style={{ fontWeight: 700, color: "var(--G8)", fontSize: 13 }}>{title}</div>
          {checked && <span className="tag tg" style={{ marginLeft: "auto" }}>✓ Agreed</span>}
        </div>
        <div style={{ maxHeight: 140, overflowY: "auto", padding: "12px 16px", fontSize: 13, color: "var(--G6)", lineHeight: 1.75, WebkitOverflowScrolling: "touch" }}>
          {loading
            ? <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--G4)" }}><div className="sa" style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid var(--G2)", borderTopColor: "#092727", flexShrink: 0 }} /> Loading…</div>
            : <span style={{ whiteSpace: "pre-line" }}>{body || "No content available."}</span>
          }
        </div>
      </div>
    );
  }

  function Ck({ chk, set, lbl, sub2 }) {
    return (
      <label onClick={function() { set(!chk); }} style={{ display: "flex", gap: 12, cursor: "pointer", padding: "14px 16px", borderRadius: "var(--R12)", border: "2px solid " + (chk ? "#092727" : "var(--G2)"), background: chk ? "#092727" : "#fff", transition: "all .2s", userSelect: "none", alignItems: "flex-start" }}>
        <div style={{ width: 22, height: 22, borderRadius: 6, border: "2px solid " + (chk ? "rgba(255,255,255,.4)" : "var(--G2)"), background: chk ? "rgba(255,255,255,.15)" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", color: chk ? "#fff" : "var(--G4)", fontSize: 12, fontWeight: 900, flexShrink: 0, marginTop: 1, transition: "all .2s" }}>{chk ? "✓" : ""}</div>
        <div>
          <div style={{ color: chk ? "#fff" : "var(--G8)", fontSize: 14, fontWeight: 700, marginBottom: 3, transition: "color .2s" }}>{lbl}</div>
          <div style={{ color: chk ? "rgba(255,255,255,.6)" : "var(--G4)", fontSize: 12, lineHeight: 1.5, transition: "color .2s" }}>{sub2}</div>
        </div>
      </label>
    );
  }

  return (
    <div className="fu">
      <button className="bck" onClick={onBack}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Packages</button>
      <div style={{ marginBottom: 22 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--NL)", borderRadius: 99, padding: "4px 12px", marginBottom: 12 }}>
          <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#092727", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 800 }}>2</div>
          <span style={{ fontSize: 11, color: "#092727", fontWeight: 700, letterSpacing: .4 }}>STEP 2 OF 3</span>
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#092727", marginBottom: 5, letterSpacing: -.3 }}>Terms & Consent</h2>
        <p style={{ color: "var(--G4)", fontSize: 14, lineHeight: 1.6 }}>Please read and agree to both documents to proceed.</p>
      </div>
      {pkg && (
        <div style={{ background: "#092727", borderRadius: "var(--R12)", padding: "12px 16px", marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: "rgba(255,255,255,.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.8)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
            </svg>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,.5)", fontWeight: 600, letterSpacing: .3, textTransform: "uppercase", marginBottom: 1 }}>Selected Package</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pkg.name}</div>
          </div>
          {pkg.monthlyFee > 0 && (
            <div style={{ background: "rgba(255,255,255,.1)", borderRadius: "var(--R8)", padding: "6px 12px", flexShrink: 0, textAlign: "center" }}>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,.45)", fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>Monthly</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#fff" }}>£{pkg.monthlyFee.toLocaleString()}</div>
            </div>
          )}
        </div>
      )}
      <DocBox
        icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>}
        title="Service Agreement & Terms" body={termsText} loading={loadingTerms} checked={tcs}
      />
      <DocBox
        icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>}
        title="GDPR & Data Sharing Consent" body={dataText} loading={loadingTerms} checked={gdpr}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        <Ck chk={tcs} set={setTcs} lbl="I agree to the Service Agreement"
          sub2={(pkg && pkg.name ? pkg.name : "") + (pkg && pkg.monthlyFee > 0 ? " · £" + pkg.monthlyFee.toLocaleString() + "/mo" : "") + (pkg && pkg.agreementDuration ? " · " + pkg.agreementDuration : "")} />
        <Ck chk={gdpr} set={setGdpr} lbl="I consent to GDPR & Data Sharing"
          sub2="I authorise Buckley Rose to share my information with BUK Money and relevant third parties." />
      </div>
      <div style={{ fontSize: 12, color: "var(--G4)", marginBottom: 16, background: "var(--G1)", borderRadius: "var(--R8)", padding: "9px 14px", display: "flex", gap: 8, alignItems: "center", border: "1px solid var(--G2)" }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <span>Agreement timestamp: <strong>{ts}</strong></span>
      </div>
      {(!tcs || !gdpr) && (
        <div style={{ fontSize: 13, color: "var(--AM)", marginBottom: 14, background: "var(--AML)", borderRadius: "var(--R8)", padding: "10px 14px", border: "1px solid rgba(217,119,6,.3)", display: "flex", gap: 8, alignItems: "center" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <span>Please tick both checkboxes above to continue.</span>
        </div>
      )}
      <button className="btn" onClick={go} disabled={!tcs || !gdpr || sub}
        style={{ width: "100%", justifyContent: "center", padding: "14px 20px", fontSize: 15, gap: 8 }}>
        {sub
          ? <><span className="sa" style={{ width: 15, height: 15, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block" }} /> Saving…</>
          : <>Set Up Direct Debit <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg></>
        }
      </button>
      <button className="bck" onClick={onBack} style={{ marginTop: 18 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Dashboard</button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   FIX 5: CAMERA CAPTURE MODAL
   All 4 corners + capture button on same screen — no scrolling needed.
   Uses fixed inset:0, flex column, viewfinder takes flex:1 (remaining space).
══════════════════════════════════════════════════════ */
function CameraModal({ onCapture, onClose }) {
  var videoRef = useRef(null);
  var canvasRef = useRef(null);
  var streamRef = useRef(null);
  var _ready = useState(false); var ready = _ready[0]; var setReady = _ready[1];
  var _err = useState(""); var camErr = _err[0]; var setCamErr = _err[1];
  var _preview = useState(null); var preview = _preview[0]; var setPreview = _preview[1];
  var _capFile = useState(null); var capFile = _capFile[0]; var setCapFile = _capFile[1];

  useEffect(function() { startCam(); return function() { stopCam(); }; }, []);

  function startCam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setCamErr("Camera not supported on this device/browser."); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then(function(stream) {
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); setReady(true); }
      })
      .catch(function(e) { setCamErr("Could not access camera: " + (e.message || "Permission denied.")); });
  }

  function stopCam() {
    if (streamRef.current) { streamRef.current.getTracks().forEach(function(t) { t.stop(); }); streamRef.current = null; }
  }

  function capture() {
    var video = videoRef.current; var canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 1280; canvas.height = video.videoHeight || 720;
    var ctx = canvas.getContext("2d"); ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    var dataUrl = canvas.toDataURL("image/jpeg", 0.92); setPreview(dataUrl);
    canvas.toBlob(function(blob) {
      var ts = new Date().toISOString().replace(/[:.]/g, "-");
      var file = new File([blob], "capture_" + ts + ".jpg", { type: "image/jpeg" });
      setCapFile(file);
    }, "image/jpeg", 0.92);
    stopCam();
  }

  function retake() { setPreview(null); setCapFile(null); setCamErr(""); setReady(false); startCam(); }
  function confirm() { if (capFile) { onCapture(capFile); onClose(); } }

  return (
    /* FIX 5: position:fixed, inset:0, overflow:hidden — fully contained, no scroll */
   <div style={{ position: "fixed", inset: 0, zIndex: 9999, 
  display: "flex", flexDirection: "column", overflow: "hidden",height: "65dvh", maxHeight: "-webkit-fill-available" }}>
  <div style={{ display: "flex", flexDirection: "column", width: "100%",flex: 1, maxWidth: 600, margin: "0 auto", position: "relative",overflow: "hidden", minHeight: 0 }}>

        {/* Header — fixed height */}
        <div style={{ background: "rgba(9,39,39,.92)", backdropFilter: "blur(8px)", padding: "5px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, zIndex: 2 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(255,255,255,.12)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </div>
            <span style={{ color: "#fff", fontWeight: 800, fontSize: 14 }}>Capture Document</span>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,.15)", border: "none", borderRadius: 8, color: "#fff", width: 32, height: 32, cursor: "pointer", fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>×</button>
        </div>

        {/* Error banner — fixed height, only when needed */}
        {camErr && (
          <div style={{ background: "var(--RL)", border: "1px solid var(--R)", margin: "8px 12px 0", borderRadius: 8, padding: "8px 12px", fontSize: 13, color: "var(--R)", fontWeight: 600, flexShrink: 0 }}>⚠ {camErr}</div>
        )}

        {!preview && (
          <>
            {/* Viewfinder — flex:1 fills ALL remaining space between header and footer */}
         <div style={{ flex: 1, position: "relative", overflow: "hidden", background: "#000", minHeight: 0, maxHeight: "calc(100vh - 110px)" }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              {!ready && !camErr && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, background: "rgba(0,0,0,.6)" }}>
                  <div className="sa" style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(255,255,255,.2)", borderTopColor: "#e2f208" }} />
                  <span style={{ color: "rgba(255,255,255,.8)", fontSize: 13, fontWeight: 600 }}>Starting camera…</span>
                </div>
              )}
              {ready && (
                <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                  {/* 4 corner brackets */}
                  <div style={{ position: "absolute", top: 18, left: 18, width: 28, height: 28, borderTop: "3px solid #e2f208", borderLeft: "3px solid #e2f208", borderRadius: "3px 0 0 0" }} />
                  <div style={{ position: "absolute", top: 18, right: 18, width: 28, height: 28, borderTop: "3px solid #e2f208", borderRight: "3px solid #e2f208", borderRadius: "0 3px 0 0" }} />
                  <div style={{ position: "absolute", bottom: 18, left: 18, width: 28, height: 28, borderBottom: "3px solid #e2f208", borderLeft: "3px solid #e2f208", borderRadius: "0 0 0 3px" }} />
                  <div style={{ position: "absolute", bottom: 18, right: 18, width: 28, height: 28, borderBottom: "3px solid #e2f208", borderRight: "3px solid #e2f208", borderRadius: "0 0 3px 0" }} />
                 
                </div>
              )}
            </div>

            {/* Footer — fixed height, always visible */}
            <div style={{ background: "rgba(9,39,39,.92)", backdropFilter: "blur(8px)", padding: "4px 16px", flexShrink: 0, zIndex: 2 }}>
              <button onClick={capture} disabled={!ready}
                style={{ width: "100%", background: ready ? "#e2f208" : "rgba(255,255,255,.15)", color: ready ? "#092727" : "rgba(255,255,255,.4)", border: "none", borderRadius: 12, padding: "15px", fontSize: 15, fontWeight: 800, cursor: ready ? "pointer" : "not-allowed", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, fontFamily: "'DM Sans',sans-serif", transition: "all .2s", boxShadow: ready ? "0 2px 12px rgba(226,242,8,.35)" : "none" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                {ready ? "Capture Photo" : "Starting camera…"}
              </button>
            </div>
            <canvas ref={canvasRef} style={{ display: "none" }} />
          </>
        )}

        {preview && (
          <>
            <div style={{ flex: 1, position: "relative", overflow: "hidden", background: "#000", minHeight: 0 }}>
              <img src={preview} alt="Captured document" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
            </div>
            <div style={{ background: "rgba(9,39,39,.92)", backdropFilter: "blur(8px)", padding: "14px 16px", flexShrink: 0, zIndex: 2 }}>
              <div style={{ fontSize: 12, color: "#e2f208", fontWeight: 700, textAlign: "center", marginBottom: 12 }}>✅ Document captured — looks good?</div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={retake} style={{ flex: 1, background: "rgba(255,255,255,.1)", color: "#fff", border: "1.5px solid rgba(255,255,255,.2)", borderRadius: 10, padding: "13px", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontFamily: "'DM Sans',sans-serif" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 .49-4.46"/></svg>
                  Retake
                </button>
                <button onClick={confirm} style={{ flex: 1, background: "#e2f208", color: "#092727", border: "none", borderRadius: 10, padding: "13px", fontSize: 14, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontFamily: "'DM Sans',sans-serif" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                  Use Photo
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ══ TAX SECTION ══ */
function TaxSection({ contactRecordId, onBack }) {
  var _v = useState(null); var view = _v[0]; var setView = _v[1];
  if (view === "sub")  return <TaxSubmit  contactRecordId={contactRecordId} onBack={function() { setView(null); }} />;
  if (view === "mile") return <TaxMileage contactRecordId={contactRecordId} onBack={function() { setView(null); }} />;
  if (view === "done") return <TaxCompleted contactRecordId={contactRecordId} onBack={function() { setView(null); }} />;
  var items = [
    { id: "sub",
      bg: "linear-gradient(135deg,#092727 0%,#0d3535 100%)", ic: "#e2f208", borderCol: "rgba(226,242,8,.25)",
      title: "Submit a Document",
      sub: "Upload and view your documents",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> },
    { id: "mile",
      bg: "linear-gradient(135deg,#092727 0%,#0d3535 100%)", ic: "#e2f208", borderCol: "rgba(226,242,8,.25)",
      title: "Enter Your Mileage",
      sub: "Record and view your business mileage",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg> },
    { id: "done",
      bg: "linear-gradient(135deg,#0f3d3d 0%,#092727 100%)", ic: "#e2f208", borderCol: "rgba(205,43,50,.35)",
      title: "Completed Tax Returns",
      sub: "Download SA302s & completed docs",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> },
  ];
  return (
    <div className="fu">
      <button className="bck" onClick={onBack}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Dashboard</button>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 21, fontWeight: 800, color: "#092727", marginBottom: 4 }}>BUK Money Tax</h2>
        <p style={{ color: "var(--G4)", fontSize: 13 }}>Manage your tax returns and documents.</p>
      </div>
      {items.map(function(item, i) {
        return (
          <div key={item.id} onClick={function() { setView(item.id); }}
            style={{ background: item.bg, border: "1px solid " + item.borderCol, borderRadius: "var(--R16)", padding: "17px 18px", display: "flex", alignItems: "center", gap: 14, cursor: "pointer", marginBottom: 10, boxShadow: "0 4px 16px rgba(9,39,39,.18)", transition: "transform .22s cubic-bezier(.22,1,.36,1),box-shadow .22s", position: "relative", overflow: "hidden", animationDelay: (i * 0.07) + "s" }}
            onMouseOver={function(e) { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 8px 28px rgba(9,39,39,.28)"; }}
            onMouseOut={function(e) { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 4px 16px rgba(9,39,39,.18)"; }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: "#e2f208", borderRadius: "var(--R16) 0 0 var(--R16)" }} />
            <div style={{ width: 46, height: 46, borderRadius: 13, background: "rgba(226,242,8,.12)", border: "1px solid rgba(226,242,8,.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: item.ic, marginLeft: 6 }}>{item.icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, color: "#fff", fontSize: 14, marginBottom: 2 }}>{item.title}</div>
              <div style={{ color: "rgba(255,255,255,.55)", fontSize: 12 }}>{item.sub}</div>
            </div>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(226,242,8,.7)" strokeWidth="2.5" style={{ flexShrink: 0 }}><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
        );
      })}
      <button className="bck" onClick={onBack} style={{ marginTop: 18 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Dashboard</button>
    </div>
  );
}
function _todayISO() {
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function _sumMiles(list) { return list.reduce(function(s, m) { return s + m.miles; }, 0); }
function _fmtMiles(n) { return (Math.round(n * 10) / 10).toLocaleString("en-GB"); }

// "23-Nov-2026" (Zoho) → "2026-11-23" for <input type="date">
function _zohoToISO(s) {
  var m = String(s || "").match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  if (!m) return "";
  var mi = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m[2].toLowerCase());
  return mi < 0 ? "" : m[3] + "-" + String(mi + 1).padStart(2, "0") + "-" + m[1].padStart(2, "0");
}

// Mileage entries inside a tax-year folder, with inline edit of date and mileage
function MileageList({ entries, onChanged }) {
  var _ei = useState(null); var editId = _ei[0]; var setEditId = _ei[1];
  var _ed = useState("");   var editDate = _ed[0]; var setEditDate = _ed[1];
  var _em = useState("");   var editMiles = _em[0]; var setEditMiles = _em[1];
  var _es = useState(false); var saving = _es[0]; var setSaving = _es[1];

  if (!entries || !entries.length) return null;

  function startEdit(m) { setEditId(m.id); setEditDate(_zohoToISO(m.date) || _todayISO()); setEditMiles(String(m.miles)); }
  function cancelEdit() { if (!saving) setEditId(null); }
  async function saveEdit(m) {
    var n = parseFloat(editMiles);
    if (!editDate) { sw({ title: "Date Required", html: "Please choose a date.", icon: "error" }); return; }
    if (!(n > 0)) { sw({ title: "Mileage Required", html: "Please enter your mileage.", icon: "error" }); return; }
    setSaving(true);
    var r = await updateMileageRecord(m.id, editDate, n);
    setSaving(false);
    if (r.success) { setEditId(null); if (onChanged) onChanged(); }
    else sw({ title: "Update Failed", html: r.message || "Please try again.", icon: "error" });
  }

  var iconBtn = { borderRadius: 6, width: 30, height: 30, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 };
  var smallInp = { fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, color: "var(--G8)", border: "1.5px solid var(--N)", borderRadius: 6, padding: "5px 8px", outline: "none", background: "#fff", boxSizing: "border-box", minWidth: 0 };
  return (
    <div style={{ marginTop: 6, marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "4px 2px 8px" }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: "#092727", textTransform: "uppercase", letterSpacing: ".04em" }}>Mileage</div>
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--G6)" }}>Total: {_fmtMiles(_sumMiles(entries))}</div>
      </div>
      {entries.map(function(m, i) {
        return (
          <div key={m.id || i} style={{ background: "#fff", border: "1px solid var(--G2)", borderRadius: "var(--R12)", padding: "10px 14px", marginBottom: 8, boxShadow: "var(--S1)", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: "var(--R8)", background: "var(--NL)", display: "flex", alignItems: "center", justifyContent: "center", color: "#092727", flexShrink: 0 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
            </div>
            {editId === m.id ? (
              /* ── EDIT MODE ── */
              <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <input type="date" value={editDate} max={_todayISO()} disabled={saving}
                  onChange={function(e) { setEditDate(e.target.value); }}
                  style={Object.assign({}, smallInp, { flex: "1 1 130px" })} />
                <input type="number" inputMode="decimal" min="0" step="0.1" value={editMiles} disabled={saving}
                  onChange={function(e) { setEditMiles(e.target.value); }}
                  onKeyDown={function(e) { if (e.key === "Enter") saveEdit(m); if (e.key === "Escape") cancelEdit(); }}
                  style={Object.assign({}, smallInp, { flex: "1 1 70px", width: 80 })} />
                <button onClick={function() { saveEdit(m); }} disabled={saving} title="Save"
                  style={Object.assign({}, iconBtn, { background: "#15803d", border: "none", cursor: saving ? "not-allowed" : "pointer" })}>
                  {saving
                    ? <span style={{ width: 12, height: 12, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin .9s linear infinite" }} />
                    : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>}
                </button>
                <button onClick={cancelEdit} disabled={saving} title="Cancel"
                  style={Object.assign({}, iconBtn, { background: "#dde6e6", border: "none" })}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4a6060" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            ) : (
              /* ── DISPLAY MODE ── */
              <>
                <div style={{ flex: 1, minWidth: 0, fontWeight: 700, color: "var(--G8)", fontSize: 13 }}>{m.date || "—"}</div>
                <div style={{ fontWeight: 800, color: "#092727", fontSize: 13, whiteSpace: "nowrap" }}>{_fmtMiles(m.miles)}</div>
                {m.id && (
                  <button onClick={function() { startEdit(m); }} title="Edit date and mileage"
                    style={Object.assign({}, iconBtn, { background: "#e8f0f0", border: "1.5px solid #092727" })}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#092727" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Saved mileage, grouped into financial-year folders — shown under the form on "Enter Your Mileage".
// Re-fetches whenever refreshKey changes (after each save) and opens the folder for focusYear.
function MileageLog({ contactRecordId, refreshKey, focusYear }) {
  var _g = useState([]); var groups = _g[0]; var setGroups = _g[1];
  var _l = useState(true); var loading = _l[0]; var setLoading = _l[1];
  var _o = useState(null); var openYear = _o[0]; var setOpenYear = _o[1];
  var _lk = useState(0); var editKey = _lk[0]; var setEditKey = _lk[1];   // bumps after an edit
  var lastRefresh = useRef(null);

  useEffect(function() {
    var alive = true;
    var newSave = lastRefresh.current !== refreshKey;   // first load or a new entry was saved
    lastRefresh.current = refreshKey;
    fetchMileage(contactRecordId).then(function(list) {
      if (!alive) return;
      var map = {};
      list.forEach(function(m) { var yr = m.financialYear || "Unknown Year"; if (!map[yr]) map[yr] = { year: yr, miles: [] }; map[yr].miles.push(m); });
      var sorted = Object.values(map).sort(function(a, b) { return b.year.localeCompare(a.year); });
      setGroups(sorted);
      setOpenYear(function(prev) {
        if (newSave && focusYear && map[focusYear]) return focusYear;   // jump to the year just saved to
        if (prev && map[prev]) return prev;                               // after an edit, stay where you were
        return sorted.length > 0 ? sorted[0].year : null;
      });
      setLoading(false);
    });
    return function() { alive = false; };
  }, [contactRecordId, refreshKey, editKey]);

  return (
    <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--G2)" }}>
      <h4 style={{ fontSize: 16, fontWeight: 800, color: "#092727", marginBottom: 4 }}>Your Mileage Log</h4>
      <p style={{ color: "var(--G4)", fontSize: 13, marginBottom: 14, lineHeight: 1.6 }}>Mileage you've submitted, organised by financial year.</p>
      {loading && <div style={{ textAlign: "center", padding: "24px 0" }}><div className="sa" style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto", display: "block" }} /></div>}
      {!loading && groups.length === 0 && <div style={{ textAlign: "center", padding: "24px 0", fontWeight: 600, color: "var(--G6)", fontSize: 13 }}>No mileage submitted yet</div>}
      {!loading && groups.map(function(g) {
        return (
          <div key={g.year} style={{ marginBottom: 12 }}>
            <div className="yfolder" onClick={function() { setOpenYear(openYear === g.year ? null : g.year); }}>
              <div style={{ width: 42, height: 42, borderRadius: 11, background: "linear-gradient(135deg,#e8f0f0,#d0e4e4)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#092727" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, color: "#ffffff", fontSize: 14, marginBottom: 2 }}>{g.year}</div>
                <div style={{ fontSize: 12, color: "var(--G4)" }}>{g.miles.length} entr{g.miles.length !== 1 ? "ies" : "y"} · Total: {_fmtMiles(_sumMiles(g.miles))}</div>
              </div>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--G4)" strokeWidth="2.5" style={{ flexShrink: 0, transition: "transform .2s", transform: openYear === g.year ? "rotate(90deg)" : "none" }}><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            {openYear === g.year && (
              <div className="fi" style={{ paddingLeft: 12, borderLeft: "2px solid var(--G2)", marginLeft: 20, marginTop: 4 }}>
                <MileageList entries={g.miles} onChanged={function() { setEditKey(function(k) { return k + 1; }); }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TaxMileage({ contactRecordId, onBack }) {
  var _yr = useState([]); var years = _yr[0]; var setYears = _yr[1];
  var _sy = useState(null); var selYear = _sy[0]; var setSelYear = _sy[1];
  var _ly = useState(true); var loadingYears = _ly[0]; var setLoadingYears = _ly[1];
  var _dt = useState(_todayISO()); var date = _dt[0]; var setDate = _dt[1];
  var _mi = useState(""); var miles = _mi[0]; var setMiles = _mi[1];
  var _sv = useState(false); var saving = _sv[0]; var setSaving = _sv[1];
  var _er = useState({}); var errs = _er[0]; var setErrs = _er[1];
  var _rk = useState(0); var refreshKey = _rk[0]; var setRefreshKey = _rk[1];
  var _fy = useState(null); var focusYear = _fy[0]; var setFocusYear = _fy[1];

  useEffect(function() {
    fetchFinancialYears().then(function(yrs) {
      setYears(yrs);
      if (yrs.length > 0) setSelYear(yrs[0]);
      setLoadingYears(false);
    });
  }, []);

  async function save() {
    if (saving || !selYear) return;
    var m = parseFloat(miles);
    var e = {};
    if (!date) e.date = "Please choose a date.";
    if (!(m > 0)) e.miles = "Please enter your mileage.";
    setErrs(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    var r = await createMileageRecord(contactRecordId, selYear.id, date, m);
    setSaving(false);
    if (r.success) {
      setMiles("");
      setFocusYear(selYear.label);
      setRefreshKey(function(k) { return k + 1; });   // reload the log below
      sw({ title: "Mileage Saved", html: "<strong>" + m + " miles</strong> saved for <strong>" + selYear.label + "</strong>.", icon: "success", confirmButtonText: "Great!" });
    } else {
      sw({ title: "Could Not Save", html: r.message || "Please try again.", icon: "error" });
    }
  }

  var backBtn = function(mt) {
    return <button className="bck" onClick={onBack} style={mt ? { marginTop: 18 } : undefined}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> BUK Money Tax</button>;
  };
  return (
    <div className="fu">
      {backBtn(false)}
      <h3 style={{ fontSize: 19, fontWeight: 800, color: "#092727", marginBottom: 5 }}>Enter Your Mileage</h3>
      <p style={{ color: "var(--G4)", fontSize: 13, marginBottom: 18, lineHeight: 1.6 }}>Record the date and mileage of your business journey.</p>
      {loadingYears
        ? <div style={{ marginBottom: 18, background: "var(--G1)", borderRadius: "var(--R8)", padding: "12px", display: "flex", alignItems: "center", gap: 10 }}><div className="sa" style={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid var(--G2)", borderTopColor: "#092727", flexShrink: 0 }} /><span style={{ fontSize: 13, color: "var(--G4)" }}>Loading financial years…</span></div>
        : years.length === 0
        ? <div style={{ marginBottom: 18, background: "var(--AML)", border: "1px solid var(--AM)", borderRadius: "var(--R8)", padding: "12px", fontSize: 13, color: "var(--AM)", fontWeight: 600 }}>⚠️ No financial years found. Please contact your advisor.</div>
        : <div style={{ marginBottom: 16 }}>
            <label className="lbl">Financial Year</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {years.map(function(yr) {
                return <button key={yr.id} onClick={function() { setSelYear(yr); }} className={"ytb " + (selYear && selYear.id === yr.id ? "yon" : "yof")}>{yr.label}</button>;
              })}
            </div>
          </div>
      }
      <div style={{ marginBottom: 14 }}>
        <label className="lbl">Date</label>
        <input type="date" value={date} max={_todayISO()} onChange={function(e) { setDate(e.target.value); }} style={inputSty(errs.date)} />
        {errs.date && <div style={{ color: "var(--R)", fontSize: 12, marginTop: 4 }}>{errs.date}</div>}
      </div>
      <div style={{ marginBottom: 16 }}>
        <label className="lbl">Mileage</label>
        <input type="number" inputMode="decimal" min="0" step="0.1" placeholder="e.g. 24.5" value={miles}
          onChange={function(e) { setMiles(e.target.value); }}
          onKeyDown={function(e) { if (e.key === "Enter") save(); }}
          style={inputSty(errs.miles)} />
        {errs.miles && <div style={{ color: "var(--R)", fontSize: 12, marginTop: 4 }}>{errs.miles}</div>}
      </div>
      <button className="btn" onClick={save} disabled={saving || !selYear} style={{ width: "100%", justifyContent: "center", padding: "13px", marginBottom: 12 }}>
        {saving ? "Saving…" : "Save Mileage"}
      </button>
      <MileageLog contactRecordId={contactRecordId} refreshKey={refreshKey} focusYear={focusYear} />
      {backBtn(true)}
    </div>
  );
}

var _openInfoModalRef = { current: null };
function _openInfoModal() {
  if (_openInfoModalRef.current) _openInfoModalRef.current();
}

function InfoModal() {
  var _s = useState(false); var show = _s[0]; var setShow = _s[1];
  // Content comes from the Zoho "Documents Instruction" form — null while loading
  var _sc = useState(null); var sections = _sc[0]; var setSections = _sc[1];

  useEffect(function() {
    _openInfoModalRef.current = function() {
      setShow(true);
      fetchDocumentInstructions().then(setSections);
    };
    return function() { _openInfoModalRef.current = null; };
  }, []);

  if (!show) return null;

  // One record → its Heading is the popup title; several → each Heading is shown above its own list
  var single = sections && sections.length === 1;
  var title = (single && sections[0].heading) || "Required Documents";

  return (
    <div onClick={function() { setShow(false); }}
      style={{ position: "fixed", inset: 0, background: "rgba(9,39,39,.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(3px)" }}>
      <div onClick={function(e) { e.stopPropagation(); }}
        style={{ background: "#092727", borderRadius: 20, width: "100%", maxWidth: 400, boxShadow: "0 20px 56px rgba(9,39,39,.4)", border: "1px solid rgba(226,242,8,.2)", overflow: "hidden", animation: "up .3s cubic-bezier(.22,1,.36,1) both" }}>

        {/* Header */}
        <div style={{ background: "rgba(0,0,0,.25)", padding: "16px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(226,242,8,.12)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(205,43,50,.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cd2b32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
              </svg>
            </div>
            <span style={{ fontSize: 12, fontWeight: 800, color: "#e2f208", letterSpacing: .8, textTransform: "uppercase" }}>{title}</span>
          </div>
          <button onClick={function() { setShow(false); }}
            style={{ background: "rgba(255,255,255,.1)", border: "none", borderRadius: 8, color: "#fff", width: 30, height: 30, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontFamily: "'DM Sans',sans-serif" }}>×</button>
        </div>

        {/* Doc list */}
        <div style={{ padding: "16px 18px 8px", maxHeight: "60vh", overflowY: "auto" }}>
          {sections === null && <div style={{ textAlign: "center", padding: "18px 0" }}><div className="sa" style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid rgba(255,255,255,.15)", borderTopColor: "#e2f208", margin: "0 auto", display: "block" }} /></div>}
          {sections && sections.length === 0 && <div style={{ fontSize: 13, color: "rgba(255,255,255,.6)", padding: "8px 0 14px" }}>No document list available yet. Please message us if you're unsure what to upload.</div>}
          {sections && sections.map(function(s) {
            return (
              <div key={s.id}>
                {!single && s.heading && <div style={{ fontSize: 12, fontWeight: 800, color: "#e2f208", letterSpacing: .6, textTransform: "uppercase", margin: "4px 0 10px" }}>{s.heading}</div>}
                {s.items.map(function(d, i) {
                  return (
                    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 11 }}>
                      <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#cd2b32", flexShrink: 0, marginTop: 5 }} />
                      <span style={{ fontSize: 13, color: "rgba(255,255,255,.85)", lineHeight: 1.55, fontWeight: 500 }}>{d}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ padding: "10px 18px 16px" }}>
          <button onClick={function() { setShow(false); }}
            style={{ width: "100%", background: "#cd2b32", color: "#fff", border: "none", borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
function TaxSubmit({ contactRecordId, onBack }) {
  var _yr = useState([]); var years = _yr[0]; var setYears = _yr[1];
  var _sy = useState(null); var selYear = _sy[0]; var setSelYear = _sy[1];
  var _ry = useState(null); var yearRec = _ry[0]; var setYearRec = _ry[1];
  var _f = useState(null); var f = _f[0]; var setF = _f[1];
  var _st = useState("idle"); var st = _st[0]; var setSt = _st[1];
  var _pc = useState(0); var pct = _pc[0]; var setPct = _pc[1];
  var _rk = useState(0); var refreshKey = _rk[0]; var setRefreshKey = _rk[1];   // reloads "Your Documents" after an upload
  var _fy = useState(null); var focusYear = _fy[0]; var setFocusYear = _fy[1];
  var _ly = useState(true); var loadingYears = _ly[0]; var setLoadingYears = _ly[1];
  /* ── NEW: pre-upload filename edit state ── */
  var _en = useState(false); var editingName = _en[0]; var setEditingName = _en[1];
  var _ev = useState(""); var editVal = _ev[0]; var setEditVal = _ev[1];

var fileRef = useRef(null);
  var FID = "taxFileInp";

  useEffect(function() {
    fetchFinancialYears().then(function(yrs) {
      setYears(yrs);
      if (yrs.length > 0) { setSelYear(yrs[0].id); setYearRec(yrs[0]); }
      setLoadingYears(false);
    });
  }, []);

/* ── Strip / get extension helpers ── */
  function stripExt(name) { var idx = name.lastIndexOf("."); return idx > 0 ? name.slice(0, idx) : name; }
  function getExt(name)   { var idx = name.lastIndexOf("."); return idx > 0 ? name.slice(idx) : ""; }

  function pick(e) {
    var fl = e.target.files && e.target.files[0];
    if (!fl) return;
    if (fl.size > 25 * 1024 * 1024) { sw({ title: "File Too Large", html: "Max 25MB.", icon: "error" }); return; }
    setF(fl);
    setEditVal(fl.name);        // seed edit value with original name
    setEditingName(false);
    setSt("idle"); setPct(0);
  }

  /* Apply rename: builds a new File object with the edited name */
  function applyRename() {
    if (!f || !editVal.trim()) return;
    var newName = editVal.trim();
    if (!newName.includes(".")) newName = newName + getExt(f.name); // preserve extension
    var renamed = new File([f], newName, { type: f.type });
    setF(renamed);
    setEditVal(newName);
    setEditingName(false);
    try { var dt = new DataTransfer(); dt.items.add(renamed); if (fileRef.current) fileRef.current.files = dt.files; } catch (_e) {}
  }

  function cancelRename() { setEditVal(f ? f.name : ""); setEditingName(false); }

  async function upload() {
    if (!f || st === "uploading" || !selYear) return;
    setSt("uploading"); setPct(0);
    try {
      if (fileRef.current && (!fileRef.current.files || !fileRef.current.files.length)) {
        var dt2 = new DataTransfer(); dt2.items.add(f); fileRef.current.files = dt2.files;
      }
    } catch (e2) { console.warn("[upload] Could not patch input files:", e2); }
    var r = await createTaxRecord(contactRecordId, selYear, FID, function(p) { setPct(p); });
    if (r.success) {
      setSt("success"); setPct(100);
      setFocusYear((yearRec && yearRec.label) || null);
      setRefreshKey(function(k) { return k + 1; });
      var el2 = document.getElementById(FID); if (el2) el2.value = "";
      sw({ title: "Uploaded!", html: "<strong>" + r.fileName + "</strong> submitted for <strong>" + ((yearRec && yearRec.label) || selYear) + "</strong>.", icon: "success", confirmButtonText: "Great!" });
     setTimeout(function() { setF(null); setSt("idle"); setPct(0); setEditVal(""); setEditingName(false); }, 1500);
    } else {
      setSt("error"); setPct(0);
      sw({ title: "Upload Failed", html: r.message, icon: "error" });
      /* always patch input with the (possibly renamed) file */
    try { var dt2 = new DataTransfer(); dt2.items.add(f); if (fileRef.current) fileRef.current.files = dt2.files; } catch (e2) { console.warn("[upload] Could not patch input files:", e2); }
    }
  }

  return (
    <div className="fu">

      <button className="bck" onClick={onBack}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> BUK Money Tax</button>
     <h3 style={{ fontSize: 19, fontWeight: 800, color: "#092727", marginBottom: 8 }}>Send Us Your Tax Documents</h3>
<p style={{ color: "#000000", fontSize: 14, marginBottom: 7, lineHeight: 1.6 }}>
  Unsure what to upload?{" "}
  <button onClick={function() { _openInfoModal(); }}
    style={{ background: "#cd2b32", color: "#fff", border: "none", borderRadius: 99, padding: "2px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans',sans-serif", display: "inline", verticalAlign: "middle" }}>
    Click here
  </button>
</p>
      {loadingYears
        ? <div style={{ marginBottom: 18, background: "var(--G1)", borderRadius: "var(--R8)", padding: "12px", display: "flex", alignItems: "center", gap: 10 }}><div className="sa" style={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid var(--G2)", borderTopColor: "#092727", flexShrink: 0 }} /><span style={{ fontSize: 13, color: "var(--G4)" }}>Loading financial years…</span></div>
        : years.length === 0
        ? <div style={{ marginBottom: 18, background: "var(--AML)", border: "1px solid var(--AM)", borderRadius: "var(--R8)", padding: "12px", fontSize: 13, color: "var(--AM)", fontWeight: 600 }}>⚠️ No financial years found. Please contact your advisor.</div>
        : <div style={{ marginBottom: 18 }}>
            <label className="lbl">Financial Year</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {years.map(function(yr) {
                return <button key={yr.id} onClick={function() { setSelYear(yr.id); setYearRec(yr); }} className={"ytb " + (selYear === yr.id ? "yon" : "yof")}>{yr.label}</button>;
              })}
            </div>
          </div>
      }
      <input id={FID} ref={fileRef} type="file" style={{ display: "none" }} onChange={pick} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.zip" />
   {!f && (
  <div style={{ marginBottom: 12 }}>
    <button onClick={function() { if (fileRef.current) fileRef.current.click(); }}
      style={{ width: "100%", background: "#092727", color: "#092727", borderRadius: "var(--R12)", padding: "22px 12px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 9, transition: "border-color .18s,box-shadow .18s,transform .18s" }}
      onMouseOver={function(e) { e.currentTarget.style.borderColor = "#092727"; e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseOut={function(e) { e.currentTarget.style.borderColor = "var(--G2)"; e.currentTarget.style.transform = ""; }}>
      <div style={{ width: 52, height: 52, borderRadius: 14, background: "var(--NL)", display: "flex", alignItems: "center", justifyContent: "center", color: "#092727" }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
      </div>
      <div style={{ fontWeight: 800, fontSize: 14, color: "#fff" }}>Upload File</div>
      <div style={{ fontSize: 12, color: "var(--G4)", textAlign: "center" }}>PDF, Word, Excel, image or ZIP · Max 25MB</div>
    </button>
  </div>
)}
     {f && st !== "success" && (
        <div className="fi" style={{ background: "var(--NL)", border: "1.5px solid #092727", borderRadius: "var(--R12)", padding: "14px", marginBottom: 12 }}>
          {/* camera preview thumbnail */}
          {f.type === "image/jpeg" && f.name.startsWith("capture_") && (
            <div style={{ marginBottom: 12, borderRadius: "var(--R8)", overflow: "hidden", border: "1px solid var(--G2)" }}>
              <img src={URL.createObjectURL(f)} alt="Captured document" style={{ width: "100%", display: "block", maxHeight: 180, objectFit: "cover" }} />
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: st === "uploading" ? 12 : 0 }}>
            {/* file type icon */}
            <div style={{ width: 40, height: 40, borderRadius: "var(--R8)", background: "#fff", border: "1px solid var(--G2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#092727", flexShrink: 0 }}>
              {f.type.startsWith("image/")
                ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              }
            </div>
            {/* name area */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {f.name.startsWith("capture_") ? (
                /* camera capture — no rename */
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--G8)" }}>📷 Captured document ({(f.size / 1024).toFixed(1)} KB)</div>
              ) : editingName ? (
                /* ── EDIT MODE ── */
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    className="fn-edit-input"
                    value={editVal}
                    onChange={function(e) { setEditVal(e.target.value); }}
                    onKeyDown={function(e) { if (e.key === "Enter") applyRename(); if (e.key === "Escape") cancelRename(); }}
                    autoFocus
                    style={{ flex: 1, minWidth: 0, fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, color: "var(--G8)", border: "1.5px solid var(--N)", borderRadius: 6, padding: "5px 8px", outline: "none", background: "#fff", boxSizing: "border-box" }}
                  />
                  {/* ✅ confirm */}
                  <button className="fn-icon-btn" onClick={applyRename} title="Save name"
                    style={{ background: "var(--GR)", borderRadius: 6, width: 28, height: 28, border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                  </button>
                  {/* ✕ cancel */}
                  <button className="fn-icon-btn" onClick={cancelRename} title="Cancel"
                    style={{ background: "var(--G2)", borderRadius: 6, width: 28, height: 28, border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--G6)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ) : (
                /* ── DISPLAY MODE ── */
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--G8)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, minWidth: 0 }}>
                    {editVal || f.name}
                  </div>
                  {st === "idle" && (
                    /* ✏️ pencil button */
                    <button className="fn-icon-btn" onClick={function() { setEditVal(f.name); setEditingName(true); }} title="Rename file"
                      style={{ background: "var(--NL)", borderRadius: 6, width: 28, height: 28, border: "1px solid var(--G2)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--N)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                      </svg>
                    </button>
                  )}
                </div>
              )}
              <div style={{ fontSize: 11, color: "var(--G4)", marginTop: 2 }}>
                {f.name.startsWith("capture_") ? "Camera photo" : (f.size / 1024).toFixed(1) + " KB"} · {(yearRec && yearRec.label) || selYear}
              </div>
            </div>
            {/* × remove button — hidden while editing */}
            {st === "idle" && !editingName && (
              <button onClick={function() { if (fileRef.current) fileRef.current.value = ""; setF(null); setEditVal(""); setEditingName(false); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--G4)", fontSize: 20, lineHeight: 1, padding: 3 }}>×</button>
            )}
          </div>
          {st === "uploading" && <UB pct={pct} status="uploading" />}
        </div>
      )}
     {/* was: disabled={!selYear} — now also disabled while editing name */}
{f && st === "idle" && <button className="btn" onClick={upload} disabled={!selYear || editingName} style={{ width: "100%", justifyContent: "center", padding: "13px", marginBottom: 12 }}>⬆ Upload Document</button>}
      {st === "success" && <UB pct={100} status="success" />}
      <TaxSubmitted contactRecordId={contactRecordId} refreshKey={refreshKey} focusYear={focusYear} />
     <div style={{ background: "var(--G1)", borderRadius: "var(--R12)", padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", border: "1px solid var(--G2)", marginTop: 18 }}>
  <div style={{ flex: 1, minWidth: 0 }}>
    <div style={{ fontWeight: 700, color: "var(--G8)", fontSize: 13, marginBottom: 1 }}>Need help with your documents?</div>
    <div style={{ fontSize: 11, color: "var(--G4)" }}>Mon–Fri · 9am–6pm</div>
  </div>
  <button onClick={function(e) { sendEmail(e, contactRecordId); }} className="btn" style={{ padding: "9px 14px", fontSize: 13 }}>
    <MsgIcon size={14} />
    Message Us
  </button>
</div>
<button className="bck" onClick={onBack} style={{ marginTop: 18 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> BUK Money Tax</button>
    </div>
  );
}
  

  function cancelEdit() {
    if (editStatus === "saving") return;
    setEditId(null);
    setEditVal("");
    setEditStatus("idle");
  }
function ConfirmModal({ title, html, onConfirm, onCancel }) {
  return (
    <div onClick={onCancel}
      style={{ position:"fixed",inset:0,background:"rgba(9,39,39,.6)",zIndex:99999,display:"flex",alignItems:"center",justifyContent:"center",padding:16,backdropFilter:"blur(3px)",WebkitBackdropFilter:"blur(3px)" }}>
      <div onClick={function(e){ e.stopPropagation(); }}
        style={{ background:"#fff",borderRadius:20,width:"100%",maxWidth:380,boxShadow:"0 20px 56px rgba(9,39,39,.3)",overflow:"hidden",animation:"up .3s cubic-bezier(.22,1,.36,1) both" }}>
        <div style={{ background:"#092727",padding:"16px 18px",display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:32,height:32,borderRadius:9,background:"rgba(205,43,50,.25)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#cd2b32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div style={{ fontWeight:800,color:"#fff",fontSize:15 }}>{title}</div>
        </div>
        <div style={{ padding:"20px 18px 8px" }}>
          <div style={{ fontSize:14,color:"#4a6060",lineHeight:1.7 }} dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        <div style={{ padding:"16px 18px 20px",display:"flex",gap:10 }}>
          <button onClick={onCancel}
            style={{ flex:1,background:"#f0f4f4",color:"#092727",border:"none",borderRadius:10,padding:"12px",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"'DM Sans',sans-serif" }}>
            Cancel
          </button>
          <button onClick={onConfirm}
            style={{ flex:1,background:"#cd2b32",color:"#fff",border:"none",borderRadius:10,padding:"12px",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"'DM Sans',sans-serif" }}>
            OK, Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function SuccessModal({ title, html, onClose }) {
  return (
    <div onClick={onClose}
      style={{ position:"fixed",inset:0,background:"rgba(9,39,39,.6)",zIndex:99999,display:"flex",alignItems:"center",justifyContent:"center",padding:16,backdropFilter:"blur(3px)",WebkitBackdropFilter:"blur(3px)" }}>
      <div onClick={function(e){ e.stopPropagation(); }}
        style={{ background:"#fff",borderRadius:20,width:"100%",maxWidth:380,boxShadow:"0 20px 56px rgba(9,39,39,.3)",overflow:"hidden",animation:"up .3s cubic-bezier(.22,1,.36,1) both" }}>
        <div style={{ background:"#092727",padding:"16px 18px",display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:32,height:32,borderRadius:9,background:"rgba(21,128,61,.25)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
          </div>
          <div style={{ fontWeight:800,color:"#fff",fontSize:15 }}>{title}</div>
        </div>
        <div style={{ padding:"20px 18px 8px" }}>
          <div style={{ fontSize:14,color:"#4a6060",lineHeight:1.7 }} dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        <div style={{ padding:"16px 18px 20px" }}>
          <button onClick={onClose}
            style={{ width:"100%",background:"#092727",color:"#fff",border:"none",borderRadius:10,padding:"12px",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"'DM Sans',sans-serif" }}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

 function PreviewModal({ doc, onClose }) {
  var _loaded = useState(false); var loaded = _loaded[0]; var setLoaded = _loaded[1];
  var _err = useState(""); var errMsg = _err[0]; var setErrMsg = _err[1];
  var containerRef = useRef(null);

  useEffect(function() {
    if (!doc) return;
    setLoaded(false);
    setErrMsg("");

    var iframe = document.createElement("iframe");
    iframe.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;";
    document.body.appendChild(iframe);

    var timer = setTimeout(function() {
      setErrMsg("Preview timed out. The file may be too large.");
      setLoaded(true);
      try { document.body.removeChild(iframe); } catch (_e) {}
    }, 20000);

    try {
      ZOHO.CREATOR.UTIL.setImageData(iframe, doc.downloadUrl, function() {
        clearTimeout(timer);
        var dataUrl = iframe.src;
        var container = containerRef.current;
        if (!container) { try { document.body.removeChild(iframe); } catch (_e) {} return; }
        container.innerHTML = "";

        if (!dataUrl || !dataUrl.startsWith("data:")) {
          setErrMsg("Unable to preview this file.");
          setLoaded(true);
          try { document.body.removeChild(iframe); } catch (_e) {}
          return;
        }

        var mimeType = dataUrl.substring(5, dataUrl.indexOf(";"));
        var base64Data = dataUrl.split(",")[1];

        if (mimeType === "application/pdf") {
          if (window.pdfjsLib) {
            var binaryString = atob(base64Data);
            var len = binaryString.length;
            var bytes = new Uint8Array(len);
            for (var i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
            window.pdfjsLib.getDocument({ data: bytes }).promise.then(function(pdf) {
              var total = pdf.numPages;
              var chain = Promise.resolve();
              for (var p = 1; p <= total; p++) {
                (function(pageNum) {
                  chain = chain.then(function() {
                    return pdf.getPage(pageNum).then(function(page) {
                      var scale = window.innerWidth < 600 ? 1.0 : 1.3;
                      var vp = page.getViewport({ scale: scale });
                      var wrap = document.createElement("div");
                      wrap.style.cssText = "margin-bottom:8px;box-shadow:0 2px 8px rgba(0,0,0,.15);border-radius:4px;overflow:hidden;";
                      var canvas = document.createElement("canvas");
                      canvas.height = vp.height; canvas.width = vp.width;
                      canvas.style.cssText = "width:100%;display:block;";
                      wrap.appendChild(canvas);
                      if (containerRef.current) containerRef.current.appendChild(wrap);
                      return page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
                    });
                  });
                })(p);
              }
              return chain;
            }).then(function() {
              setLoaded(true);
            }).catch(function(er) {
              console.error("[PreviewModal PDF]", er);
              setErrMsg("Error rendering PDF.");
              setLoaded(true);
            });
          } else {
            /* pdfjsLib not loaded — show PDF in object tag */
            var obj = document.createElement("object");
            obj.data = dataUrl; obj.type = "application/pdf";
            obj.style.cssText = "width:100%;min-height:70vh;border:none;display:block;";
            container.appendChild(obj);
            setLoaded(true);
          }
        } else if (mimeType.startsWith("image/")) {
          var img = document.createElement("img");
          img.src = dataUrl;
          img.style.cssText = "width:100%;height:auto;display:block;border-radius:8px;";
          container.appendChild(img);
          setLoaded(true);
        } else if (mimeType.startsWith("text/")) {
          var pre = document.createElement("pre");
          pre.textContent = atob(base64Data);
          pre.style.cssText = "font-size:12px;white-space:pre-wrap;word-break:break-all;color:#1a2e2e;padding:12px;margin:0;";
          container.appendChild(pre);
          setLoaded(true);
        } else {
          setErrMsg("Cannot preview this file type.");
          setLoaded(true);
        }

        try { document.body.removeChild(iframe); } catch (_e) {}
      });
    } catch(e) {
      clearTimeout(timer);
      console.error("[PreviewModal]", e);
      setErrMsg("Preview failed. Please try again.");
      setLoaded(true);
      try { document.body.removeChild(iframe); } catch (_e2) {}
    }
  }, [doc]);

  if (!doc) return null;

  return (
    <div onClick={onClose}
      style={{ position:"fixed",inset:0,background:"rgba(9,39,39,.75)",zIndex:99999,display:"flex",alignItems:"center",justifyContent:"center",padding:8,backdropFilter:"blur(4px)",WebkitBackdropFilter:"blur(4px)" }}>
      <div onClick={function(e){ e.stopPropagation(); }}
        style={{ background:"#fff",borderRadius:16,width:"100%",maxWidth:660,height:"92vh",display:"flex",flexDirection:"column",boxShadow:"0 24px 64px rgba(9,39,39,.35)",overflow:"hidden",animation:"up .3s cubic-bezier(.22,1,.36,1) both" }}>

        {/* ── Header ── */}
        <div style={{ background:"#092727",padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0,gap:10 }}>
          <div style={{ display:"flex",alignItems:"center",gap:9,minWidth:0,flex:1 }}>
            <div style={{ width:28,height:28,borderRadius:7,background:"rgba(226,242,8,.15)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#e2f208" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <div style={{ fontWeight:800,color:"#fff",fontSize:13,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1,minWidth:0 }}>{doc.fileName}</div>
          </div>
          <button onClick={onClose}
            style={{ background:"rgba(255,255,255,.12)",border:"none",borderRadius:7,color:"#fff",width:30,height:30,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,flexShrink:0,fontFamily:"'DM Sans',sans-serif" }}>×</button>
        </div>

        {/* ── Loading spinner ── */}
        {!loaded && (
          <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14,background:"#f4f7f7" }}>
            <div className="sa" style={{ width:36,height:36,borderRadius:"50%",border:"3px solid #dde6e6",borderTopColor:"#092727" }} />
            <div style={{ fontSize:13,color:"#8fa8a8",fontWeight:600 }}>Loading preview…</div>
          </div>
        )}

        {/* ── Error state ── */}
        {loaded && errMsg && (
          <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:12,padding:"24px",background:"#f4f7f7" }}>
            <div style={{ fontSize:36 }}>⚠️</div>
            <div style={{ fontSize:14,fontWeight:700,color:"#092727",textAlign:"center" }}>{errMsg}</div>
            <div style={{ fontSize:12,color:"#8fa8a8",textAlign:"center" }}>You can close this and try downloading the file instead.</div>
          </div>
        )}

        {/* ── Preview content ── */}
        <div ref={containerRef}
          style={{ flex:1,overflowY:"auto",overflowX:"hidden",padding:"12px",WebkitOverflowScrolling:"touch",display:(loaded && !errMsg)?"block":"none",background:"#f4f7f7" }} />

        {/* ── Footer ── */}
        <div style={{ padding:"10px 14px",borderTop:"1px solid #dde6e6",display:"flex",justifyContent:"flex-end",flexShrink:0,background:"#fff" }}>
          <button onClick={onClose}
            style={{ background:"#092727",color:"#fff",border:"none",borderRadius:9,padding:"9px 20px",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",minHeight:38 }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Submitted documents, grouped into financial-year folders — shown under the upload area on "Submit a Document".
function TaxSubmitted({ contactRecordId, refreshKey, focusYear }) {
  var _g = useState([]); var groups = _g[0]; var setGroups = _g[1];
  var _l = useState(true); var loading = _l[0]; var setLoading = _l[1];
  var _o = useState(null); var openYear = _o[0]; var setOpenYear = _o[1];
 /* ── per-doc rename state ── */
  var _eid = useState(null);   var editId     = _eid[0]; var setEditId     = _eid[1];
  var _ev  = useState("");     var editVal    = _ev[0];  var setEditVal    = _ev[1];
var _esv = useState("idle"); var editStatus = _esv[0]; var setEditStatus = _esv[1];
  // editStatus: "idle" | "saving" | "done" | "error"
  var _pv = useState(null); var previewDoc = _pv[0]; var setPreviewDoc = _pv[1];
  var _cm = useState(null); var confirmDoc = _cm[0]; var setConfirmDoc = _cm[1];
  var _sm = useState(null); var successMsg = _sm[0]; var setSuccessMsg = _sm[1];

 async function saveDocName(doc) {
    if (!editVal.trim() || editStatus === "saving") return;
    var newName = editVal.trim();
    setEditStatus("saving");
    try {
      var result = await deleteAndRenameTaxSubRecord({
        subRecordId: doc.id,
        mainFormId:  doc.mainFormId,
        fileUrl:     doc.fileUrl || doc.downloadUrl,
        newFileName: newName,
        status:      doc.status || "Pending",
      });
      var ok = (result && result.success) || (result && result.code === 3000);
      if (ok) {
        // ── immediately exit edit mode and update name locally ──
        setEditId(null);
        setEditVal("");
        setEditStatus("idle");
        // ── optimistically update the displayed name in groups ──
        setGroups(function(prev) {
          return prev.map(function(g) {
            return Object.assign({}, g, {
              docs: g.docs.map(function(dd) {
                if (dd.id === doc.id) return Object.assign({}, dd, { fileName: newName });
                return dd;
              })
            });
          });
        });
        // ── then re-fetch in background to sync with Zoho ──
        setLoading(true);
        fetchTaxSubmittedDocs(contactRecordId).then(function(docs) {
          var map = {};
          docs.forEach(function(d) {
            var yr = d.financialYear || "Unknown Year";
            if (!map[yr]) map[yr] = { year: yr, docs: [] };
            map[yr].docs.push(d);
          });
          var sorted = Object.values(map).sort(function(a, b) {
            return b.year.localeCompare(a.year);
          });
          setGroups(sorted);
          setLoading(false);
        }).catch(function() {
          setLoading(false);
        });
      } else {
        setEditStatus("idle");
        sw({ title: "Rename Failed", html: (result && result.message) || "Please try again.", icon: "error" });
      }
    } catch (err) {
      setEditStatus("idle");
      sw({ title: "Rename Failed", html: (err && err.message) || "Please try again.", icon: "error" });
    }
  }

function cancelEdit() {
    if (editStatus === "saving") return;
    setEditId(null);
    setEditVal("");
    setEditStatus("idle");
  }

 function handleDeleteDoc(doc) {
    setConfirmDoc(doc);
  }

  async function doDelete(doc) {
    setConfirmDoc(null);
    try {
      var config = { appName: "buckley-rose", reportName: "Buk_Money_Tax_SF_Report", criteria: "ID == " + String(doc.id) };
      var r = await ZOHO.CREATOR.API.deleteRecord(config);
      if (r && r.code === 3000) {
        setGroups(function(prev) {
          return prev.map(function(g) {
            return Object.assign({}, g, { docs: g.docs.filter(function(dd) { return dd.id !== doc.id; }) });
          }).filter(function(g) { return g.docs.length > 0; });
        });
        setSuccessMsg({ title: "Deleted Successfully", html: "<strong>" + doc.fileName + "</strong> has been permanently deleted." });
      } else {
        setSuccessMsg({ title: "Delete Failed", html: "Could not delete the document. Please try again." });
      }
    } catch (e) {
      setSuccessMsg({ title: "Delete Failed", html: (e && e.message) || "Something went wrong. Please try again." });
    }
  }

  // Reloads on first show and after every upload (refreshKey); opens the folder of the year just uploaded to.
  useEffect(function() {
    var alive = true;
    fetchTaxSubmittedDocs(contactRecordId).then(function(docs) {
      if (!alive) return;
      var map = {};
      docs.forEach(function(d) { var yr = d.financialYear || "Unknown Year"; if (!map[yr]) map[yr] = { year: yr, docs: [] }; map[yr].docs.push(d); });
      var sorted = Object.values(map).sort(function(a, b) { return b.year.localeCompare(a.year); });
      setGroups(sorted);
      setOpenYear(focusYear && map[focusYear] ? focusYear : (sorted.length > 0 ? sorted[0].year : null));
      setLoading(false);
    });
    return function() { alive = false; };
  }, [contactRecordId, refreshKey]);

  return (
    <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--G2)" }}>
      {previewDoc && <PreviewModal doc={previewDoc} onClose={function(){ setPreviewDoc(null); }} />}
      {confirmDoc && <ConfirmModal
        title="Are You Sure?"
        html={"Do you want to delete <strong>" + confirmDoc.fileName + "</strong>?<br/><span style='font-size:12px;color:#8fa8a8'>This cannot be undone.</span>"}
        onConfirm={function(){ doDelete(confirmDoc); }}
        onCancel={function(){ setConfirmDoc(null); }}
      />}
      {successMsg && <SuccessModal
        title={successMsg.title}
        html={successMsg.html}
        onClose={function(){ setSuccessMsg(null); }}
      />}
      <h4 style={{ fontSize: 16, fontWeight: 800, color: "#092727", marginBottom: 4 }}>Your Documents</h4>
      <p style={{ color: "var(--G4)", fontSize: 13, marginBottom: 14, lineHeight: 1.6 }}>Documents you've submitted, organised by financial year.</p>
      {loading && <div style={{ textAlign: "center", padding: "24px 0" }}><div className="sa" style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto", display: "block" }} /></div>}
      {!loading && groups.length === 0 && <div style={{ textAlign: "center", padding: "24px 0", fontWeight: 600, color: "var(--G6)", fontSize: 13 }}>No documents submitted yet</div>}
      {!loading && groups.map(function(g) {
        return (
          <div key={g.year} style={{ marginBottom: 12 }}>
            <div className="yfolder" onClick={function() { setOpenYear(openYear === g.year ? null : g.year); }}>
              <div style={{ width: 42, height: 42, borderRadius: 11, background: "linear-gradient(135deg,#e8f0f0,#d0e4e4)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#092727" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, color: "#ffffff", fontSize: 14, marginBottom: 2 }}>{g.year}</div>
                <div style={{ fontSize: 12, color: "var(--G4)" }}>{g.docs.length} document{g.docs.length !== 1 ? "s" : ""}</div>
              </div>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--G4)" strokeWidth="2.5" style={{ flexShrink: 0, transition: "transform .2s", transform: openYear === g.year ? "rotate(90deg)" : "none" }}><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            {openYear === g.year && (
              <div className="fi" style={{ paddingLeft: 12, borderLeft: "2px solid var(--G2)", marginLeft: 20, marginTop: 4 }}>
                {g.docs.map(function(d, i) {
                  return (
        <div key={d.id || i} style={{ background: "#fff", border: "1px solid var(--G2)", borderRadius: "var(--R12)", padding: "12px 14px", marginBottom: 8, boxShadow: "var(--S1)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        {/* doc icon */}
                        <div style={{ width: 36, height: 36, borderRadius: "var(--R8)", background: "var(--NL)", display: "flex", alignItems: "center", justifyContent: "center", color: "#092727", flexShrink: 0 }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        </div>
                        {/* name + edit controls */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                         {editId === d.id ? (
                            /* ── EDIT MODE ── */
                            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                              <input
                                value={editVal}
                                onChange={function(e) { setEditVal(e.target.value); }}
                                onKeyDown={function(e) { if (e.key === "Enter") saveDocName(d); if (e.key === "Escape") cancelEdit(); }}
                                autoFocus
                                disabled={editStatus === "saving"}
                                style={{ flex: 1, minWidth: 0, fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, color: "var(--G8)", border: "1.5px solid var(--N)", borderRadius: 6, padding: "5px 8px", outline: "none", background: "#fff", boxSizing: "border-box" }}
                              />
                              {/* ✅ save / spinner / done */}
                             <button
                                onClick={function() { saveDocName(d); }}
                                disabled={editStatus === "saving" || editStatus === "done"}
                                title="Save name"
                                style={{
                                  background: editStatus === "done" ? "#15803d" : editStatus === "saving" ? "#0d3535" : "#15803d",
                                  borderRadius: 6, width: 32, height: 32, border: "none",
                                  cursor: editStatus === "saving" ? "not-allowed" : "pointer",
                                  display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                                  transition: "background .2s", padding: 0,
                                }}>
                                {editStatus === "saving"
                                  ? <span style={{ width: 12, height: 12, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin .9s linear infinite" }} />
                                  : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                                }
                              </button>
                              {/* ✕ cancel */}
                              <button
                                onClick={cancelEdit}
                                disabled={editStatus === "saving"}
                                title="Cancel"
                                style={{ background: "#dde6e6", borderRadius: 6, width: 32, height: 32, border: "none", cursor: editStatus === "saving" ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 }}>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4a6060" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                              </button>
                            </div>
                          ) : (
                            /* ── DISPLAY MODE ── */
                        /* ── DISPLAY MODE ── */
<div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
  <div style={{ fontWeight: 700, color: "var(--G8)", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, minWidth: 0 }}>{d.fileName}</div>
  {/* ✏️ pencil */}
  <button onClick={function() { setEditId(d.id); setEditVal(d.fileName); }} title="Rename document"
    style={{ background: "#e8f0f0", borderRadius: 6, width: 30, height: 30, border: "1.5px solid #092727", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 }}
    onMouseOver={function(e) { e.currentTarget.style.background = "#092727"; e.currentTarget.querySelector("svg").setAttribute("stroke","#ffffff"); }}
    onMouseOut={function(e) { e.currentTarget.style.background = "#e8f0f0"; e.currentTarget.querySelector("svg").setAttribute("stroke","#092727"); }}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#092727" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  </button>
  {/* 👁️ preview for images / ⬇️ download for pdf and others */}
  {(function() {
    var ext = (d.fileName || "").toLowerCase();
    var isImage = ext.endsWith(".jpg") || ext.endsWith(".jpeg") || ext.endsWith(".png") || ext.endsWith(".gif") || ext.endsWith(".webp") || ext.endsWith(".bmp");
    if (isImage) {
      return (
        <button onClick={function() { setPreviewDoc(d); }} title="Preview document"
          style={{ background: "#e8f0f0", borderRadius: 6, width: 30, height: 30, border: "1.5px solid #1d4ed8", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 }}
          onMouseOver={function(e) { e.currentTarget.style.background = "#1d4ed8"; e.currentTarget.querySelector("svg").setAttribute("stroke","#ffffff"); }}
          onMouseOut={function(e) { e.currentTarget.style.background = "#e8f0f0"; e.currentTarget.querySelector("svg").setAttribute("stroke","#1d4ed8"); }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
          </svg>
        </button>
      );
    }
    return (
      <button onClick={function() { downloadZohoFile(d.downloadUrl, d.fileName); }} title="Download document"
        style={{ background: "#e8f0f0", borderRadius: 6, width: 30, height: 30, border: "1.5px solid #1d4ed8", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 }}
        onMouseOver={function(e) { e.currentTarget.style.background = "#1d4ed8"; e.currentTarget.querySelector("svg").setAttribute("stroke","#ffffff"); }}
        onMouseOut={function(e) { e.currentTarget.style.background = "#e8f0f0"; e.currentTarget.querySelector("svg").setAttribute("stroke","#1d4ed8"); }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
      </button>
    );
  })()}
  {/* 🗑️ delete */}
  <button onClick={function() { handleDeleteDoc(d); }} title="Delete document"
    style={{ background: "#fdf0ee", borderRadius: 6, width: 30, height: 30, border: "1.5px solid #cd2b32", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 }}
    onMouseOver={function(e) { e.currentTarget.style.background = "#cd2b32"; e.currentTarget.querySelector("svg").setAttribute("stroke","#ffffff"); }}
    onMouseOut={function(e) { e.currentTarget.style.background = "#fdf0ee"; e.currentTarget.querySelector("svg").setAttribute("stroke","#cd2b32"); }}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cd2b32" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
    </svg>
  </button>
</div>
                          )}
                        {/*   <div style={{ color: "var(--G4)", fontSize: 11 }}>{d.status || "Pending"}</div>*/}
                        </div>
                        {/* status badge */}
                       
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TaxCompleted({ contactRecordId, onBack }) {
  var _g = useState([]); var groups = _g[0]; var setGroups = _g[1];
  var _l = useState(true); var loading = _l[0]; var setLoading = _l[1];
  var _o = useState(null); var openYear = _o[0]; var setOpenYear = _o[1];
  var _dl = useState({}); var dl = _dl[0]; var setDl = _dl[1];

  useEffect(function() {
    fetchTaxCompletedDocs(contactRecordId).then(function(docs) {
      var map = {};
      docs.forEach(function(d) { var yr = d.financialYear || "Unknown Year"; if (!map[yr]) map[yr] = { year: yr, docs: [] }; map[yr].docs.push(d); });
      var sorted = Object.values(map).sort(function(a, b) { return b.year.localeCompare(a.year); });
      setGroups(sorted);
      if (sorted.length > 0) setOpenYear(sorted[0].year);
      setLoading(false);
    });
  }, [contactRecordId]);

  async function dload(doc) {
    setDl(function(p) { var n = Object.assign({}, p); n[doc.id] = "dl"; return n; });
    var r = await downloadZohoFile(doc.downloadUrl, doc.fileName);
    if (r && !r.success) {
      setDl(function(p) { var n = Object.assign({}, p); n[doc.id] = "idle"; return n; });
      sw({ title: "Download Failed", html: "Could not download <strong>" + doc.fileName + "</strong>.", icon: "error" });
   } else {
  setDl(function(p) { var n = Object.assign({}, p); n[doc.id] = "done"; return n; });
  setTimeout(function() {
    setDl(function(p) { var n = Object.assign({}, p); n[doc.id] = "idle"; return n; });
  }, 2000);
}
  }

  return (
    <div className="fu">
      <button className="bck" onClick={onBack}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> BUK Money Tax</button>
      <h3 style={{ fontSize: 19, fontWeight: 800, color: "#092727", marginBottom: 5 }}>Completed Tax Returns</h3>
      <p style={{ color: "var(--G4)", fontSize: 13, marginBottom: 18, lineHeight: 1.6 }}>completed documents from your advisor, organised by year.</p>
      {loading && <div style={{ textAlign: "center", padding: "36px 0" }}><div className="sa" style={{ width: 34, height: 34, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto", display: "block" }} /></div>}
      {!loading && groups.length === 0 && <div style={{ textAlign: "center", padding: "44px 0" }}><div style={{ fontSize: 40, marginBottom: 12 }}>📋</div><div style={{ fontWeight: 600, color: "var(--G6)", marginBottom: 4 }}>No completed returns yet</div><div style={{ fontSize: 12, color: "var(--G4)" }}>Your advisor will upload them here once ready.</div></div>}
      {!loading && groups.map(function(g) {
        return (
          <div key={g.year} style={{ marginBottom: 12 }}>
            <div className="yfolder" onClick={function() { setOpenYear(openYear === g.year ? null : g.year); }}>
              <div style={{ width: 42, height: 42, borderRadius: 11, background: "linear-gradient(135deg,#fefce8,#fef9c3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#b45309" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, color: "#ffffff", fontSize: 14, marginBottom: 2 }}>{g.year}</div>
                <div style={{ fontSize: 12, color: "var(--G4)" }}>{g.docs.length} completed return{g.docs.length !== 1 ? "s" : ""}</div>
              </div>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--G4)" strokeWidth="2.5" style={{ flexShrink: 0, transition: "transform .2s", transform: openYear === g.year ? "rotate(90deg)" : "none" }}><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            {openYear === g.year && (
              <div className="fi" style={{ paddingLeft: 12, borderLeft: "2px solid var(--G2)", marginLeft: 20, marginTop: 4 }}>
                {g.docs.map(function(d, i) {
                  var dstate = dl[d.id];
                  return (
                    <div key={d.id || i} style={{ background: "#fff", border: "1px solid var(--G2)", borderRadius: "var(--R12)", padding: "12px 14px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", boxShadow: "var(--S1)" }}>
                      <div style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 0 }}>
                        <div style={{ width: 36, height: 36, borderRadius: "var(--R8)", background: "var(--GRL)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--GR)", flexShrink: 0 }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: "var(--G8)", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.fileName}</div>
                          <div style={{ color: "var(--G4)", fontSize: 11 }}>Ready to download</div>
                        </div>
                      </div>
                      <button onClick={function() { dload(d); }} disabled={dstate === "dl"}
                        style={{ background: dstate === "dl" ? "var(--G2)" : dstate === "done" ? "var(--GR)" : "#092727", color: dstate === "dl" ? "var(--G4)" : "#fff", border: "none", borderRadius: "var(--R8)", padding: "9px 14px", fontSize: 12, fontWeight: 700, cursor: dstate === "dl" ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 5, whiteSpace: "nowrap", transition: "all .25s", flexShrink: 0, minWidth: 100, justifyContent: "center", minHeight: 40 }}>
                        {dstate === "dl" ? <><span className="sa" style={{ width: 12, height: 12, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block" }} /> Wait…</> : dstate === "done" ? "✅ Done" : "⬇ Download"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <button className="bck" onClick={onBack} style={{ marginTop: 18 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> BUK Money Tax</button>
    </div>
  );
}

/* ══ PROTECT SECTION ══ */
/* Enquiry state + product card, shared by the Wills & Trusts and Mortgages pages.
   kind "protect" → Protect_Services_Request (Wills & Trusts); kind "maker" → Money_Maker_Requests (Mortgages) */
function useProtectEnquiry(contactRecordId, kind) {
  var isMaker = kind === "maker";
  var _r = useState([]); var reqs = _r[0]; var setReqs = _r[1];
  var _l = useState(true); var loading = _l[0]; var setLoading = _l[1];
  var _sb = useState(null); var sub = _sb[0]; var setSub = _sb[1];

  useEffect(function() {
    if (!contactRecordId) { setLoading(false); return; }
    (isMaker ? fetchMakerRequests : fetchProtectRequests)(contactRecordId).then(function(r) {
      setReqs(r); setLoading(false);
    });
  }, [contactRecordId]);

  function reqType(r) { return isMaker ? r.makerType : r.protectType; }
  function getReq(zt) { return reqs.find(function(r) { return S(reqType(r)).toLowerCase().trim() === zt.toLowerCase().trim(); }) || null; }

  function parseZohoTime(v) {
    if (!v) return null;
    var n = Number(v);
    if (!isNaN(n) && n > 1000000000000) return n;
    if (!isNaN(n) && n > 1000000000)    return n * 1000;
    var d = new Date(v); return isNaN(d.getTime()) ? null : d.getTime();
  }
  function isWithin24h(req) {
    if (!req) return false;
    var t = parseZohoTime(req.addedTime);
    if (t !== null) return (Date.now() - t) < 24 * 60 * 60 * 1000;
    return true;
  }
  function getPendingKey(zt) { return (isMaker ? "maker_pend_" : "protect_pend_") + contactRecordId + "_" + zt.replace(/\s/g,"_"); }
  function isLockedPending(zt) {
    try { var v = localStorage.getItem(getPendingKey(zt)); if (!v) return false; return (Date.now() - parseInt(v, 10)) < 24 * 60 * 60 * 1000; } catch (_e) { return false; }
  }
  function setLocalPending(zt) { try { localStorage.setItem(getPendingKey(zt), String(Date.now())); } catch (_e) {} }

  async function enquire(prod) {
    if (sub) return;
    var existingReq = getReq(prod.zt);
    var locked = isLockedPending(prod.zt);
    if (existingReq && isWithin24h(existingReq)) {
      await sw({ title: "Enquiry Already Sent",
        html: "You have already submitted an enquiry for <strong>" + prod.label + (prod.sublabel ? " " + prod.sublabel : "") + "</strong>.<br><br>" +
          "<span style='color:var(--G4);font-size:13px'>Our team will get back to you shortly. You can send another request after 24 hours.</span>",
        icon: "info", confirmButtonText: "OK" }); return;
    }
    if (locked) {
      await sw({ title: "Enquiry Already Sent",
        html: "Your enquiry for <strong>" + prod.label + (prod.sublabel ? " " + prod.sublabel : "") + "</strong> was just submitted.<br><br>" +
          "<span style='color:var(--G4);font-size:13px'>Our team will get back to you shortly. You can send another request after 24 hours.</span>",
        icon: "info", confirmButtonText: "OK" }); return;
    }
    var ok = await sw({ title: "Enquire: " + prod.label, html: "Submit an enquiry for <strong>" + prod.label + (prod.sublabel ? " " + prod.sublabel : "") + "</strong>? Our team will contact you to discuss your options.", icon: "question", showCancelButton: true, confirmButtonText: "Yes, Enquire", cancelButtonText: "Cancel" });
    if (!ok || !ok.isConfirmed) return;
    setSub(prod.id);
    var res = await (isMaker ? createMakerRequest : createProtectRequest)(contactRecordId, prod.zt);
    if (res.success) {
      var today = new Date();
      var mon = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][today.getMonth()];
      var td = String(today.getDate()).padStart(2, "0") + "-" + mon + "-" + today.getFullYear();
      setLocalPending(prod.zt);
      setReqs(function(p) { return p.concat([{ id: res.id, protectType: prod.zt, makerType: prod.zt, status: "Pending", requestDate: td, addedTime: Date.now(), raw: {} }]); });
      await sw({ title: "Enquiry Sent! 🛡️", html: "Your <strong>" + prod.label + "</strong> enquiry has been submitted. Our team will get back to you shortly.", icon: "success" });
    } else { sw({ title: "Failed", html: res.message, icon: "error" }); }
    setSub(null);
  }

  function renderProd(prod, idx) {
          var req = getReq(prod.zt);
          var s = S(req && req.status).toLowerCase();
          var isPend = isLockedPending(prod.zt) || ((s === "pending" || s.includes("progress")) && isWithin24h(req));
          return (
            <div key={prod.id} className="fu"
              style={{
                background: "linear-gradient(135deg,#092727 0%,#0d3535 100%)",
                border: "1px solid " + (isPend ? "rgba(226,242,8,.2)" : "rgba(205,43,50,.25)"),
                borderLeft: "3px solid " + (isPend ? "#e2f208" : "#cd2b32"),
                borderRadius: "var(--R16)", padding: "16px 18px", marginBottom: 10,
                boxShadow: "0 4px 16px rgba(9,39,39,.22)",
                animationDelay: (idx * 0.06) + "s",
              }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: isPend ? 10 : 0 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: "#fff", fontSize: 14, marginBottom: (req) ? 4 : 0, display: "flex", alignItems: "center", gap: 6 }}>
                    <span>{prod.label}{prod.sublabel && <span style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,.55)", marginLeft: 4 }}>{prod.sublabel}</span>}</span>
                    {prod.tip && <TipIcon tip={prod.tip} />}
                  </div>
                  {prod.description && <div style={{ fontSize: 12, color: "rgba(255,255,255,.5)", marginTop: 3 }}>{prod.description}</div>}
                  {/* FIX 2: Show enquiry date when pending */}
                  {isPend && req && req.requestDate && <div style={{ fontSize: 11, color: "rgba(255,255,255,.45)", marginTop: 3 }}>Enquiry: {req.requestDate}</div>}
                </div>
                {isPend
                  ? <span style={{ display:"inline-flex",alignItems:"center",padding:"3px 10px",borderRadius:99,fontSize:11,fontWeight:700,background:"rgba(226,242,8,.12)",color:"#e2f208",border:"1px solid rgba(226,242,8,.3)",flexShrink:0 }}>Pending</span>
                  : <button disabled={sub === prod.id} onClick={function() { enquire(prod); }}
                      style={{ background:"#cd2b32",color:"#fff",border:"none",borderRadius:"var(--R8)",padding:"8px 16px",fontSize:12,fontWeight:700,cursor:sub===prod.id?"not-allowed":"pointer",display:"inline-flex",alignItems:"center",gap:5,flexShrink:0,boxShadow:"0 2px 8px rgba(205,43,50,.35)",transition:"all .2s",minHeight:36,fontFamily:"'DM Sans',sans-serif" }}>
                      {sub === prod.id ? <span className="sa" style={{ width:13,height:13,border:"2px solid rgba(255,255,255,.4)",borderTopColor:"#fff",borderRadius:"50%",display:"inline-block" }} /> : "Enquire"}
                    </button>
                }
              </div>
              {isPend && (
                <div style={{ background:"rgba(226,242,8,.08)",borderRadius:"var(--R8)",padding:"8px 12px",fontSize:12,color:"rgba(255,255,255,.6)",border:"1px solid rgba(226,242,8,.15)",display:"flex",gap:6,alignItems:"center" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#e2f208" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  Our team will get back to you shortly. You can send another request after 24 hours..
                </div>
              )}
            </div>
          );
  }

  return { loading: loading, getReq: getReq, isLockedPending: isLockedPending, isWithin24h: isWithin24h, renderProd: renderProd };
}

function ProtectSection({ contactRecordId, onBack, cats, initialCat, backLabel, kind }) {
  // Without a `cats` prop (Wills & Trusts), categories and heading come from Zoho (Sub Service + Services forms)
  var dynamic = !cats;
  var _dc = useState(null); var dynCats = _dc[0]; var setDynCats = _dc[1];
  var _sv = useState(null); var svc = _sv[0]; var setSvc = _sv[1];
  var CATS = cats || (dynCats ? tileCats(dynCats) : []);
  var direct = dynamic && dynCats ? directProducts(dynCats) : [];

  useEffect(function() {
    if (!dynamic) return;
    fetchServices().then(function(s) { setSvc((s && s.protect) || null); }).catch(function() {});
  }, []);
  var pe = useProtectEnquiry(contactRecordId, kind || "protect");
  var loading = pe.loading, getReq = pe.getReq, isLockedPending = pe.isLockedPending, isWithin24h = pe.isWithin24h, renderProd = pe.renderProd;

  useEffect(function() {
    if (!dynamic) return;
    fetchSubServices("protect").then(function(c) { setDynCats(c); });
  }, []);
  var _ct = useState(initialCat != null ? initialCat : null); var cat = _ct[0]; var setCat = _ct[1];

  // When opened straight into a category (from another section), back returns to that section
  function closeCat() { if (initialCat != null) onBack(); else setCat(null); }


  var talkBox = (
        <div style={{ marginTop: 14, background: "var(--G1)", borderRadius: "var(--R12)", padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", border: "1px solid var(--G2)" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, color: "var(--G8)", fontSize: 13, marginBottom: 1 }}>Prefer to talk?</div>
            <div style={{ fontSize: 11, color: "var(--G4)" }}>Mon–Fri · 9am–6pm</div>
          </div>
          <button onClick={function(e) { sendEmail(e, contactRecordId); }} className="btn" style={{ padding: "9px 14px", fontSize: 13 }}>
            <MsgIcon size={14} />
            Message Us
          </button>
        </div>
  );

  if (cat !== null && CATS[cat]) {
    var c = CATS[cat];
    return (
      <div className="fu">
        <button className="bck" onClick={closeCat}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> {backLabel || (svc && svc.name) || "BUK Money Wills & Trusts"}</button>
        <h3 style={{ fontSize: 19, fontWeight: 800, color: "#092727", marginBottom: 5 }}>{c.title}</h3>
        <p style={{ color: "var(--G4)", fontSize: 13, marginBottom: 18, lineHeight: 1.6 }}>{c.description || "Enquire below — our team will be in touch to discuss your options."}</p>
        {c.products.map(renderProd)}
        {talkBox}
        <button className="bck" onClick={closeCat} style={{ marginTop: 18 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> {backLabel || (svc && svc.name) || "BUK Money Wills & Trusts"}</button>
      </div>
    );
  }

  return (
    <div className="fu">
      <button className="bck" onClick={onBack}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Dashboard</button>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: "linear-gradient(135deg,#e8f0f0,#c8dede)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#092727" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: "#092727", margin: 0 }}>{(svc && svc.name) || "BUK Money Wills & Trusts"}</h3>
          </div>
          <p style={{ color: "var(--G4)", fontSize: 13 }}>{(svc && svc.description) || "Plan ahead and protect what matters"}</p>
        </div>
        {loading ? <div className="sa" style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", display: "block" }} /> : null}
      </div>
      {dynamic && dynCats === null && <div style={{ textAlign: "center", padding: "36px 0" }}><div className="sa" style={{ width: 34, height: 34, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto", display: "block" }} /></div>}
      {dynamic && dynCats && direct.length === 0 && CATS.length === 0 && <p style={{ color: "var(--G4)", fontSize: 13, textAlign: "center", padding: "24px 0" }}>No services available yet. Please message us to discuss your options.</p>}
      {direct.map(renderProd)}
      {CATS.map(function(c, i) {
        var cPend = c.products.filter(function(p) { var rr = getReq(p.zt); return isLockedPending(p.zt) || (rr && S(rr.status).toLowerCase() === "pending" && isWithin24h(rr)); }).length;
        return (
          <div key={c.id} onClick={function() { setCat(i); }} className="fu"
            style={{ background:"linear-gradient(135deg,#092727 0%,#0d3535 100%)",borderRadius:"var(--R16)",border:"1px solid rgba(226,242,8,.18)",boxShadow:"0 4px 16px rgba(9,39,39,.22)",padding:"15px 16px",display:"flex",alignItems:"center",gap:14,cursor:"pointer",marginBottom:10,transition:"transform .22s cubic-bezier(.22,1,.36,1),box-shadow .22s",position:"relative",overflow:"hidden",animationDelay:(i*0.06)+"s",borderLeft:"3px solid #e2f208" }}
            onMouseOver={function(e){e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 24px rgba(9,39,39,.32)";}}
            onMouseOut={function(e){e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="0 4px 16px rgba(9,39,39,.22)";}}>
            <div style={{ flex:1,minWidth:0 }}>
              <div style={{ fontWeight:700,color:"#fff",fontSize:14,marginBottom:3 }}>{c.title}</div>
              <div style={{ fontSize:11,color:"rgba(255,255,255,.5)",marginBottom:6 }}>{tileSubtitle(c)}</div>
              <div style={{ display:"flex",gap:5,flexWrap:"wrap" }}>
                {cPend>0&&<span style={{ display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:99,fontSize:11,fontWeight:700,background:"rgba(226,242,8,.12)",color:"#e2f208",border:"1px solid rgba(226,242,8,.3)" }}>{cPend} pending</span>}
                {cPend===0&&!loading&&<span style={{ display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:99,fontSize:11,fontWeight:700,background:"rgba(255,255,255,.08)",color:"rgba(255,255,255,.55)" }}>Tap to enquire</span>}
                {loading&&<div className="sk" style={{ height:18,width:70,borderRadius:99,opacity:.4 }}/>}
              </div>
            </div>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(226,242,8,.7)" strokeWidth="2.5"><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
        );
      })}
      <button className="bck" onClick={onBack} style={{ marginTop: 18 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Dashboard</button>
    </div>
  );
}

/* ══ MORTGAGES SECTION (opened from the BUK Money Maker card) — all content comes from Zoho ══ */
function MakerSection({ contactRecordId, onBack }) {
  var _pc = useState(null); var pcat = _pc[0]; var setPcat = _pc[1];
  var _dc = useState(null); var dynCats = _dc[0]; var setDynCats = _dc[1];
  var _sv = useState(null); var svc = _sv[0]; var setSvc = _sv[1];
  // Zoho Sub Service records linked to this service: ticked "Show As Tile" products go on this page, the rest in tiles
  var tiles = dynCats ? tileCats(dynCats) : [];
  var direct = dynCats ? directProducts(dynCats) : [];
  var pe = useProtectEnquiry(contactRecordId, "maker");

  useEffect(function() {
    fetchServices().then(function(s) { setSvc((s && s.maker) || null); }).catch(function() {});
    fetchSubServices("maker").then(function(c) { setDynCats(c); });
  }, []);

  if (pcat !== null) {
    return <ProtectSection contactRecordId={contactRecordId} cats={tiles} kind="maker" initialCat={pcat} backLabel={(svc && svc.name) || "BUK Money Mortgages"} onBack={function() { setPcat(null); }} />;
  }

  return (
    <div className="fu">
      <button className="bck" onClick={onBack}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Dashboard</button>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: "linear-gradient(135deg,#092727,#0d3535)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#e2f208" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: "#092727", margin: 0 }}>{(svc && svc.name) || "BUK Money Mortgages"}</h3>
          </div>
          <p style={{ color: "var(--G4)", fontSize: 13 }}>{(svc && svc.description) || "Mortgage & protection advice, you can trust"}</p>
        </div>
        {pe.loading ? <div className="sa" style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", display: "block" }} /> : null}
      </div>
      {dynCats === null && <div style={{ textAlign: "center", padding: "36px 0" }}><div className="sa" style={{ width: 34, height: 34, borderRadius: "50%", border: "3px solid var(--G1)", borderTopColor: "#092727", margin: "0 auto", display: "block" }} /></div>}
      {dynCats && direct.length === 0 && tiles.length === 0 && <p style={{ color: "var(--G4)", fontSize: 13, textAlign: "center", padding: "24px 0" }}>No services available yet. Please message us to discuss your options.</p>}
      {direct.map(pe.renderProd)}
      {tiles.map(function(c, i) {
        return (
          <div key={c.id} onClick={function() { setPcat(i); }} className="fu"
            style={{ background:"linear-gradient(135deg,#092727 0%,#0d3535 100%)",borderRadius:"var(--R16)",border:"1px solid rgba(226,242,8,.18)",boxShadow:"0 4px 16px rgba(9,39,39,.22)",padding:"15px 16px",display:"flex",alignItems:"center",gap:14,cursor:"pointer",marginBottom:10,transition:"transform .22s cubic-bezier(.22,1,.36,1),box-shadow .22s",position:"relative",overflow:"hidden",animationDelay:(i*0.06)+"s",borderLeft:"3px solid #e2f208" }}
            onMouseOver={function(e){e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 24px rgba(9,39,39,.32)";}}
            onMouseOut={function(e){e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="0 4px 16px rgba(9,39,39,.22)";}}>
            <div style={{ flex:1,minWidth:0 }}>
              <div style={{ fontWeight:700,color:"#fff",fontSize:14,marginBottom:3 }}>{c.title}</div>
              <div style={{ fontSize:11,color:"rgba(255,255,255,.5)",marginBottom:6 }}>{tileSubtitle(c)}</div>
              <span style={{ display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:99,fontSize:11,fontWeight:700,background:"rgba(255,255,255,.08)",color:"rgba(255,255,255,.55)" }}>Tap to enquire</span>
            </div>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(226,242,8,.7)" strokeWidth="2.5"><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
        );
      })}
      <div style={{ background: "var(--G1)", borderRadius: "var(--R12)", padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", border: "1px solid var(--G2)" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: "var(--G8)", fontSize: 13, marginBottom: 1 }}>Prefer to speak to an advisor?</div>
          <div style={{ fontSize: 11, color: "var(--G4)" }}>Mon–Fri · 9am–6pm</div>
        </div>
        <button onClick={function(e) { sendEmail(e, contactRecordId); }} className="btn" style={{ padding: "9px 14px", fontSize: 13 }}>
          <MsgIcon size={14} />
          Message Us
        </button>
      </div>
      <button className="bck" onClick={onBack} style={{ marginTop: 18 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg> Dashboard</button>
    </div>
  );
}

async function welcome(name, pkg, fee) {
  if (typeof window === "undefined" || !window.Swal) return;
  await window.Swal.fire({
    title: "🎉 Welcome" + (name ? ", " + name : "") + "!",
    html: "<div style=\"text-align:center\"><p style=\"font-size:14px;color:#4a6060;line-height:1.7;margin-bottom:14px\">Your BUK Money portal is <strong style=\"color:#092727\">active and ready</strong>.</p>" + (pkg ? "<div style=\"background:#e8f0f0;border:1px solid #d0e4e4;border-radius:10px;padding:12px 16px;text-align:left\"><div style=\"font-size:10px;color:#8fa8a8;letter-spacing:1.5px;font-weight:700;text-transform:uppercase;margin-bottom:5px\">Your Active Plan</div><div style=\"font-size:17px;font-weight:800;color:#092727;margin-bottom:3px\">" + pkg + "</div>" + (fee > 0 ? "<div style=\"font-size:13px;color:#4a6060\">£" + fee.toLocaleString() + " / month</div>" : "") + "</div>" : "") + "</div>",
    confirmButtonText: "Get Started →",
    allowOutsideClick: false,
  });
}
function Dashboard({ data, isNewLogin }) {
  var _a = useState(null); var active = _a[0]; var setActive = _a[1];
  var shown = useRef(false);
  var _tp = useState(0); var taxPct = _tp[0]; var setTaxPct = _tp[1];
  var _tl = useState(false); var taxLoaded = _tl[0]; var setTaxLoaded = _tl[1];
  var _sv = useState({}); var services = _sv[0]; var setServices = _sv[1];

  useEffect(function() {
    fetchServices().then(function(s) { setServices(s || {}); }).catch(function() {});
  }, []);

  function svcText(key, field, fallback) {
    var s = services[key];
    return (s && s[field]) || fallback;
  }

  useEffect(function() {
    if (isNewLogin && !shown.current) {
      shown.current = true;
      var raw2 = data.contactName;
      var fn = "";
      if (raw2) {
        if (typeof raw2 === "object") {
          fn = String(raw2.first_name || raw2.First_Name || "").trim();
          if (!fn) { var dv = String(raw2.display_value || "").trim(); fn = dv.split(" ").filter(function(p) { return !p.match(/^(Mr|Mrs|Ms|Miss|Dr|Prof|Rev)\.?$/i); })[0] || ""; }
        } else {
          fn = String(raw2).trim().split(" ").filter(function(p) { return !p.match(/^(Mr|Mrs|Ms|Miss|Dr|Prof|Rev)\.?$/i); })[0] || "";
        }
      }
      setTimeout(function() { welcome(fn, (data.package && data.package.name) || "", (data.package && data.package.monthlyFee) || 0); }, 500);
    }
  }, [isNewLogin]);

  useEffect(function() {
    if (!data.recordId || taxLoaded) return;
    fetchTaxCompletedDocs(data.recordId).then(function(d) { setTaxPct(Math.min(Math.round((d.length / TAX_TOTAL) * 100), 100)); setTaxLoaded(true); }).catch(function() { setTaxLoaded(true); });
  }, [data.recordId]);

  if (active === "tax")     return <TaxSection     contactRecordId={data.recordId} onBack={function() { setActive(null); }} />;
  if (active === "protect") return <ProtectSection contactRecordId={data.recordId} onBack={function() { setActive(null); }} />;
  if (active === "maker")   return <MakerSection   contactRecordId={data.recordId} onBack={function() { setActive(null); }} />;

  var fname = (function() {
    var raw = data.contactName;
    if (!raw) return "";
    if (typeof raw === "object") {
      var fn2 = raw.first_name || raw.First_Name || null;
      if (fn2 && String(fn2).trim()) return String(fn2).trim();
      var dv2 = String(raw.display_value || raw.zc_display_value || "").trim();
      return dv2.split(" ").filter(function(p) { return !p.match(/^(Mr|Mrs|Ms|Miss|Dr|Prof|Rev)\.?$/i); })[0] || "";
    }
    return String(raw).trim().split(" ").filter(function(p) { return !p.match(/^(Mr|Mrs|Ms|Miss|Dr|Prof|Rev)\.?$/i); })[0] || "";
  })();

  return (
    <div className="fu">
      {fname && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 9, color: "var(--G4)", letterSpacing: 1.8, fontWeight: 700, textTransform: "uppercase", marginBottom: 3 }}>Welcome back</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#092727" }}>Hello, {fname}</div>
        </div>
      )}
      <button className="tax-hero" onClick={function() { setActive("tax"); }}>
        <div className="tax-hero-inner">
          <div className="tax-hero-yaccent" />
          <div className="tax-hero-ydot" />
          <div className="tax-hero-title">{svcText("tax", "name", "BUK Money Tax")}</div>
          <div className="tax-hero-sub">{svcText("tax", "description", "Upload documents, view submissions & download completed returns")}</div>
          <div className="tax-hero-footer">
            <div className="tax-hero-cta">
              Open Tax Portal
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
          </div>
        </div>
      </button>
      <div className="svc fu" onClick={function() { setActive("protect"); }} style={{ animationDelay: "0.1s" }}>
        <div className="sico" style={{ background: "#cd2b32", color: "#fff" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, color: "var(--G8)", fontSize: 14, marginBottom: 2 }}>{svcText("protect", "name", "BUK Money Wills & Trusts")}</div>
          <div style={{ color: "var(--G4)", fontSize: 12 }}>{svcText("protect", "description", "Plan ahead and protect what matters")}</div>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--G4)" strokeWidth="2.5" style={{ flexShrink: 0 }}><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </div>
      <div className="svc fu" onClick={function() { setActive("maker"); }} style={{ animationDelay: "0.18s" }}>
        <div className="sico" style={{ background: "linear-gradient(135deg,#092727,#0d3535)", color: "#e2f208" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, color: "var(--G8)", fontSize: 14, marginBottom: 2 }}>{svcText("maker", "name", "BUK Money Mortgages")}</div>
          <div style={{ color: "var(--G4)", fontSize: 12 }}>{svcText("maker", "description", "Mortgage & protection advice, you can trust")}</div>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--G4)" strokeWidth="2.5" style={{ flexShrink: 0 }}><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </div>
    </div>
  );
}
/* ══ REGISTER SCREEN ══ */
function RegisterScreen({ email: emailProp, onRegistered }) {
  var resolvedEmail = (function() {
    try { var p = window.__zohoInitParams; if (p && p.loginUser && String(p.loginUser).trim()) return String(p.loginUser).trim(); } catch (_e) {}
    return emailProp || "";
  })();

  var _px = useState("Mr");   var prefix     = _px[0]; var setPrefix     = _px[1];
  var _fn = useState("");     var firstName  = _fn[0]; var setFirstName  = _fn[1];
  var _ln = useState("");     var lastName   = _ln[0]; var setLastName   = _ln[1];
  var _ph = useState("");     var phoneNum   = _ph[0]; var setPhoneNum   = _ph[1];
  var _a1 = useState("");     var addrLine1  = _a1[0]; var setAddrLine1  = _a1[1];
  var _a2 = useState("");     var addrLine2  = _a2[0]; var setAddrLine2  = _a2[1];
  var _ci = useState("");     var distCity   = _ci[0]; var setDistCity   = _ci[1];
  var _pc = useState("");     var postalCode = _pc[0]; var setPostalCode = _pc[1];
  var _sv = useState(false);  var saving     = _sv[0]; var setSaving     = _sv[1];
  var _er = useState({});     var errors     = _er[0]; var setErrors     = _er[1];


  function validate() {
    var e = {};
    if (!firstName.trim())  e.firstName  = "Please enter your first name.";
    if (!lastName.trim())   e.lastName   = "Please enter your last name.";
    if (!phoneNum.trim())   e.phoneNum   = "Please enter your mobile or phone number.";
    else if (!/^[0-9\s\+\-\(\)]{7,15}$/.test(phoneNum.trim())) e.phoneNum = "Please enter a valid UK phone number (e.g. 07700 900000).";
    if (!addrLine1.trim())  e.addrLine1  = "Please enter the first line of your address.";
    if (!distCity.trim())   e.distCity   = "Please enter your town or city.";
    if (!postalCode.trim()) e.postalCode = "Please enter your postcode.";
    return e;
  }

  async function handleSubmit() {
    var e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setSaving(true);
    try {
      var res = await createContactRecord({
        prefix: prefix,
        firstName: firstName,
        lastName: lastName,
        email: resolvedEmail,
        phone: phoneNum.trim(),
        addrLine1: addrLine1,
        addrLine2: addrLine2,
        distCity: distCity,
        postalCode: postalCode,
        country: "United Kingdom",
      });
      if (!res.success) { await sw({ title: "Registration Failed", html: res.message || "Please try again or call us.", icon: "error" }); setSaving(false); return; }
      onRegistered({ recordId: res.recordId, contactName: firstName.trim() + " " + lastName.trim() });
    } catch (err) {
      await sw({ title: "Error", html: (err && err.message) || "Something went wrong.", icon: "error" });
      setSaving(false);
    }
  }

  function Lbl({ text, required }) {
    return (
      <label className="lbl" style={{ display: "block", marginBottom: 7 }}>
        {text}{required && <span style={{ color: "var(--R)", marginLeft: 3 }}>*</span>}
      </label>
    );
  }
  function ErrMsg({ msg }) {
    if (!msg) return null;
    return <div style={{ fontSize: 12, color: "var(--R)", marginTop: 5, fontWeight: 600 }}>⚠ {msg}</div>;
  }
  function Divider({ title, optional }) {
    return (
      <div style={{ fontSize: 11, color: "var(--G4)", letterSpacing: 1.3, fontWeight: 700, textTransform: "uppercase", marginBottom: 14, marginTop: 4, paddingTop: 14, borderTop: "1px solid var(--G2)" }}>
        {title}{optional && <span style={{ color: "var(--G4)", fontWeight: 500, letterSpacing: 0, textTransform: "none" }}> (optional)</span>}
      </div>
    );
  }
  return (
    <Page>
      <div className="card fu" style={{ padding: "28px 22px 32px", maxWidth: 500, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 22 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "var(--NL)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#092727" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
          </div>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: "#092727", marginBottom: 2, letterSpacing: -.2 }}>Create Your Account</h2>
            <p style={{ color: "var(--G4)", fontSize: 13, lineHeight: 1.5 }}>Complete your details to get started.</p>
          </div>
        </div>
        <div style={{ background: "var(--NL)", border: "1px solid var(--G2)", borderRadius: "var(--R8)", padding: "10px 14px", marginBottom: 5, display: "flex", gap: 9, alignItems: "flex-start" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#092727" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
          <p style={{ fontSize: 12, color: "var(--G6)", lineHeight: 1.6 }}>
            No account was found for <strong style={{ color: "#092727" }}>{resolvedEmail}</strong>. Please fill in your details below to register.
          </p>
        </div>

        {Object.keys(errors).length > 0 && (
          <div style={{ background: "var(--RL)", border: "1.5px solid var(--R)", borderRadius: "var(--R8)", padding: "12px 14px", marginBottom: 18, display: "flex", gap: 9, alignItems: "flex-start" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--R)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <p style={{ fontSize: 13, color: "var(--R)", fontWeight: 600, lineHeight: 1.5 }}>Please correct the errors highlighted below before continuing.</p>
          </div>
        )}

        <Divider title="Personal Details" />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 0 }}>
          <div style={{ flex: "0 0 90px", minWidth: 80 }}>
            <Lbl text="Title" />
            <select value={prefix} onChange={function(e) { setPrefix(e.target.value); }} style={selectSty(false)}>
              {PREFIXES.map(function(p) { return <option key={p} value={p}>{p}</option>; })}
            </select>
          </div>
          <div style={{ flex: "1 1 120px", minWidth: 0 }}>
            <Lbl text="First Name" required={true} />
            <input type="text" value={firstName} onChange={function(e) { setFirstName(e.target.value); if (errors.firstName) setErrors(function(p) { var n = Object.assign({}, p); delete n.firstName; return n; }); }}
              placeholder="e.g. John" autoComplete="given-name" style={inputSty(errors.firstName, false)} />
            <ErrMsg msg={errors.firstName} />
          </div>
          <div style={{ flex: "1 1 120px", minWidth: 0 }}>
            <Lbl text="Last Name" required={true} />
            <input type="text" value={lastName} onChange={function(e) { setLastName(e.target.value); if (errors.lastName) setErrors(function(p) { var n = Object.assign({}, p); delete n.lastName; return n; }); }}
              placeholder="e.g. Smith" autoComplete="family-name" style={inputSty(errors.lastName, false)} />
            <ErrMsg msg={errors.lastName} />
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <Lbl text="Email" required={true} />
          <div style={{ position: "relative" }}>
            <input type="email" value={resolvedEmail} readOnly style={Object.assign({}, inputSty(false, true), { paddingRight: 40 })} />
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--G4)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
          </div>
          <div style={{ fontSize: 11, color: "var(--G4)", marginTop: 5 }}>Auto-filled from your login — cannot be changed here.</div>
        </div>

        
        <div style={{ marginBottom: 16 }}>
          <Lbl text="Mobile / Phone Number" required={true} />
          <input type="tel" value={phoneNum}
            onChange={function(e) { setPhoneNum(e.target.value); if (errors.phoneNum) setErrors(function(p) { var n = Object.assign({}, p); delete n.phoneNum; return n; }); }}
            placeholder="e.g. 07700 900000"
            autoComplete="tel"
            style={inputSty(errors.phoneNum, false)} />
          <ErrMsg msg={errors.phoneNum} />
          <div style={{ fontSize: 11, color: "var(--G4)", marginTop: 5 }}>Enter your full UK number including the leading 0.</div>
        </div>

        <Divider title="Address" />

        <div style={{ marginBottom: 16 }}>
          <Lbl text="Address Line 1" required={true} />
          <input type="text" value={addrLine1} onChange={function(e) { setAddrLine1(e.target.value); if (errors.addrLine1) setErrors(function(p) { var n = Object.assign({}, p); delete n.addrLine1; return n; }); }}
            placeholder="e.g. 12 High Street" autoComplete="address-line1" style={inputSty(errors.addrLine1, false)} />
          <ErrMsg msg={errors.addrLine1} />
        </div>

        <div style={{ marginBottom: 6 }}>
          <Lbl text="Address Line 2" />
          <input type="text" value={addrLine2} onChange={function(e) { setAddrLine2(e.target.value); }}
            placeholder="e.g. Flat 3, Apartment Block" autoComplete="address-line2" style={inputSty(false, false)} />
        </div>

        <div style={{ display: "flex", gap: 12, marginBottom: 6, flexWrap: "wrap" }}>
         <div style={{ flex: "1 1 140px", minWidth: 0 }}>
  <Lbl text="Town / City" required={true} />
  <input type="text" value={distCity}
    onChange={function(e) { setDistCity(e.target.value); if (errors.distCity) setErrors(function(p) { var n = Object.assign({}, p); delete n.distCity; return n; }); }}
    placeholder="e.g. Nottingham" autoComplete="address-level2" style={inputSty(errors.distCity, false)} />
  <ErrMsg msg={errors.distCity} />
</div>

<div style={{ flex: "0 0 140px", minWidth: 110 }}>
  <Lbl text="Postcode" required={true} />
  <input type="text" value={postalCode}
    onChange={function(e) { setPostalCode(e.target.value); if (errors.postalCode) setErrors(function(p) { var n = Object.assign({}, p); delete n.postalCode; return n; }); }}
    placeholder="e.g. NG1 1AA" autoComplete="postal-code" style={inputSty(errors.postalCode, false)} />
  <ErrMsg msg={errors.postalCode} />
</div>
        </div>

        <p style={{ fontSize: 11, color: "var(--G4)", marginBottom: 18 }}>
          <span style={{ color: "var(--R)" }}>*</span> Required fields
        </p>

        <button className="btn" onClick={handleSubmit} disabled={saving} style={{ width: "100%", justifyContent: "center", padding: "14px 20px", fontSize: 15, gap: 8 }}>
          {saving
            ? <><span className="sa" style={{ width: 15, height: 15, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block" }} /> Creating account…</>
            : <>Create Account <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg></>
          }
        </button>
      </div>
    </Page>
  );
}

/* ══ MAIN APP ══ */
export default function App() {
  var _st = useState(1);    var step         = _st[0]; var setStep         = _st[1];
  var _da = useState({});   var data         = _da[0]; var setData         = _da[1];
  var _lo = useState(true); var loading      = _lo[0]; var setLoading      = _lo[1];
  var _nf = useState(false);var notFound     = _nf[0]; var setNotFound     = _nf[1];
  var _em = useState("");   var email        = _em[0]; var setEmail        = _em[1];
  var emailRef = useRef("");
  var _wa = useState(false);var waitApproval = _wa[0]; var setWaitApproval = _wa[1];
  var _sp = useState(false);var showPay      = _sp[0]; var setShowPay      = _sp[1];
  var _rs = useState(null); var rSubId       = _rs[0]; var setRSubId       = _rs[1];
  var _ri = useState(null); var recId        = _ri[0]; var setRecId        = _ri[1];
  var _nl = useState(false);var newLogin     = _nl[0]; var setNewLogin     = _nl[1];
  var _sr = useState(false);var showRegister = _sr[0]; var setShowRegister = _sr[1];

  useEffect(function() {
    (async function() {
      try {
        await initZoho();
        var directEmail = "";
        try {
          var initP = window.__zohoInitParams || (await ZOHO.CREATOR.UTIL.getInitParams());
          directEmail = (initP && initP.loginUser) ? String(initP.loginUser).trim() : "";
        } catch (_ie) { directEmail = ""; }
        var res = await checkUserPackageStatus();
        var em = directEmail || res.email || "";
        var ps = res.portalStatus;
        var agc = res.activateGC;
        var sid = res.subscriptionId;
        var rid = res.recordId;
        var nf = res.notFound;
        var cr = res.contactRecord;
        setEmail(em); emailRef.current = em; setRecId(rid);
        _setGlobalContactId(rid);

        if (nf) { setShowRegister(true); setLoading(false); return; }

        setData(function(p) { return Object.assign({}, p, { recordId: rid }); });

        var cname = (function() {
          if (!cr) return "";
          var raw = cr.Name || cr.Full_Name || cr.Contact_Name || (cr.First_Name != null ? S(cr.First_Name) + " " + S(cr.Last_Name || "") : "") || "";
          return S(raw);
        })();

        if (ps === "Active") {
          var pkg = null;
          if (cr) {
            try {
              var rp = cr.Packages || cr.Package || null;
              var pi = rp ? (typeof rp === "object" ? (rp.ID || rp.id || null) : String(rp)) : null;
              if (pi) pkg = await fetchPackageById(pi);
              if (!pkg) {
                var res2 = await fetchPackages();
                var p2 = res2.packages;
                pkg = p2.find(function(p3) { return (pi && String(p3.zohoId) === String(pi)) || (cr.Package_Name && p3.name === cr.Package_Name); }) || null;
              }
            } catch (e2) { console.warn(e2); }
          }
          setData(function(p) { return Object.assign({}, p, { recordId: rid, package: pkg, contactName: cname }); });
          setNewLogin(true); setStep(4);
          return;
        }

        if (agc && sid && String(sid).trim()) { setRSubId(sid); setShowPay(true); setLoading(false); return; }
        if (agc && !sid) { setWaitApproval(true); setLoading(false); return; }

        setData(function(p) { return Object.assign({}, p, { contactName: cname }); });
        setStep(1);
      } catch (e3) {
        console.error(e3); setStep(1);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function next(d) { setData(function(p) { return Object.assign({}, p, d || {}); }); setStep(function(s) { return s + 1; }); }
  function back() { setStep(function(s) { return s - 1; }); }
  function a2done(d) { setData(function(p) { return Object.assign({}, p, d || {}); }); setWaitApproval(true); }
  function handleRegistered(payload) {
    setShowRegister(false);
    setRecId(payload.recordId);
    _setGlobalContactId(payload.recordId);
    setData(function(p) { return Object.assign({}, p, { recordId: payload.recordId, contactName: payload.contactName }); });
    setStep(1);
  }

  if (loading) return <Loading />;
  if (showRegister) return <RegisterScreen email={emailRef.current || email} onRegistered={handleRegistered} />;
  if (notFound) return <NotFound email={email} />;

  if (waitApproval) return (
    <Waiting recordId={recId} onApproved={function() { setWaitApproval(false); setShowPay(false); setNewLogin(true); setStep(4); }} />
  );

  if (showPay) {
    return (
      <Page>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          <PayScreen subscriptionId={rSubId} recordId={recId}
            onDone={function() { setShowPay(false); setWaitApproval(true); }}
          />
        </div>
      </Page>
    );
  }

  return (
    <>
      <CSS />
      <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11" />
      {/* FIX 1: MessageModal always mounted here at app root — registered before any button click */}
   
      <MessageModal />
<InfoModal />
      <div style={{ height: "100vh", background: "var(--BG)", fontFamily: "'DM Sans',sans-serif", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {step < 4 && <TopBar />}
        <Header recordId={recId} />
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", WebkitOverflowScrolling: "touch" }}>
          <div style={{ maxWidth: 720, margin: "0 auto", padding: "16px 12px 52px" }}>
            {step < 4 && (
              <div className="st" style={{ background: "#fff", borderRadius: "var(--R20) var(--R20) 0 0", padding: "18px 22px 4px", border: "1px solid var(--G2)", borderBottom: "none", boxShadow: "0 -2px 10px rgba(9,39,39,.04)" }}>
                <StepBar cur={step} />
              </div>
            )}
            {step < 4 && (
              <div className="mc" style={{ background: "#fff", borderRadius: "0 0 var(--R20) var(--R20)", padding: "24px 22px 28px", border: "1px solid var(--G2)", borderTop: "none", boxShadow: "var(--S2)" }}>
                {step === 1 && <Step1 onNext={next} />}
                {step === 2 && <Step2 data={data} onNext={a2done} onBack={back} />}
              </div>
            )}
            {step === 4 && <Dashboard data={data} isNewLogin={newLogin} />}
          </div>
        </div>
        <Footer />
      </div>
    </>
  );
}