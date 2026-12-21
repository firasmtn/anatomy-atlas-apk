(function () {
  const CURRENT_APP_VERSION = "1.0.0";
  const VERSION_JSON_URL = "https://raw.githubusercontent.com/firasmtn/anatomy-atlas-apk/main/version.json";

  function parseVer(v) {
    return String(v || "0.0.0").split(".").map(n => parseInt(n, 10) || 0);
  }

  function isNewerVersion(remote, local) {
    const r = parseVer(remote);
    const l = parseVer(local);
    for (let i = 0; i < Math.max(r.length, l.length); i++) {
      const a = r[i] || 0;
      const b = l[i] || 0;
      if (a > b) return true;
      if (a < b) return false;
    }
    return false;
  }

  function showModal(data) {
    if (document.getElementById("updateModal")) return;
    const modal = document.createElement("div");
    modal.id = "updateModal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:99999;display:flex;align-items:center;justify-content:center;direction:rtl;";
    const title = (data.force ? "تحديث جديد إجباري " : "تحديث جديد ") + "(v" + data.version + ")";
    const msg = data.message || data.notes || "يتوفر إصدار أحدث من التطبيق. يرجى التحديث الآن للاستمرار.";
    modal.innerHTML = `
      <div style="background:#132a23;border:1px solid #d4af37;border-radius:16px;padding:24px;max-width:320px;width:90%;text-align:center;color:#fff;font-family:inherit;">
        <h3 style="color:#d4af37;margin-top:0;">${title}</h3>
        <p style="font-size:14px;line-height:1.6;color:#e2e8f0;">${msg}</p>
        <a href="${data.url}" target="_blank" rel="noopener" style="display:inline-block;margin-top:14px;background:#d4af37;color:#0f172a;padding:10px 28px;border-radius:24px;text-decoration:none;font-weight:bold;">تحديث الآن</a>
      </div>`;
    document.body.appendChild(modal);
  }

  async function checkForAppUpdate() {
    try {
      const res = await fetch(VERSION_JSON_URL + "?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.version && isNewerVersion(data.version, CURRENT_APP_VERSION) && data.url) {
        showModal(data);
      }
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", checkForAppUpdate);
  } else {
    checkForAppUpdate();
  }
})();
