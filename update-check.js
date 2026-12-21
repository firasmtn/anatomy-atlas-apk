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

  async function downloadWithProgress(url, onProgress) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("فشل تحميل الملف");
    const total = Number(res.headers.get("content-length") || 0);
    if (!res.body || !total) {
      const blob = await res.blob();
      onProgress(100);
      return blob;
    }
    const reader = res.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.length;
      onProgress(Math.min(99, Math.round((loaded / total) * 100)));
    }
    onProgress(100);
    return new Blob(chunks, { type: "application/vnd.android.package-archive" });
  }

  function showModal(data) {
    if (document.getElementById("updateModal")) return;
    const isForce = Boolean(data.force);
    const modal = document.createElement("div");
    modal.id = "updateModal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:99999;display:flex;align-items:center;justify-content:center;direction:rtl;";
    const title = (isForce ? "تحديث جديد إجباري " : "تحديث جديد ") + "(v" + data.version + ")";
    const msg = data.message || data.notes || "يتوفر إصدار أحدث من التطبيق.";

    modal.innerHTML = `
      <div style="background:#132a23;border:1px solid #d4af37;border-radius:16px;padding:24px;max-width:340px;width:90%;text-align:center;color:#fff;font-family:inherit;">
        <h3 style="color:#d4af37;margin-top:0;">${title}</h3>
        <p style="font-size:14px;line-height:1.6;color:#e2e8f0;">${msg}</p>
        <div id="dlBox" style="display:none;margin-top:14px;">
          <div style="background:#0b1915;border-radius:999px;height:10px;overflow:hidden;border:1px solid rgba(212,175,55,0.4);">
            <div id="dlBar" style="height:100%;width:0%;background:#d4af37;transition:width 0.15s;"></div>
          </div>
          <div id="dlText" style="margin-top:8px;font-size:13px;color:#d4af37;">جاري التحميل: 0%</div>
        </div>
        <button id="updateNowBtn" style="margin-top:16px;background:#d4af37;color:#0f172a;padding:10px 28px;border-radius:24px;border:none;font-weight:bold;cursor:pointer;">تحديث الآن</button>
        ${isForce ? "" : `<button id="laterBtn" style="margin-top:10px;margin-right:8px;background:transparent;color:#cbd5e1;padding:8px 18px;border-radius:24px;border:1px solid #475569;cursor:pointer;">لاحقاً</button>`}
      </div>`;

    if (isForce) modal.addEventListener("click", e => e.stopPropagation());
    document.body.appendChild(modal);

    const laterBtn = document.getElementById("laterBtn");
    if (laterBtn) laterBtn.onclick = () => modal.remove();

    const btn = document.getElementById("updateNowBtn");
    const dlBox = document.getElementById("dlBox");
    const dlBar = document.getElementById("dlBar");
    const dlText = document.getElementById("dlText");

    btn.onclick = async () => {
      btn.disabled = true;
      btn.textContent = "جاري التحميل...";
      dlBox.style.display = "block";
      try {
        const blob = await downloadWithProgress(data.url, pct => {
          dlBar.style.width = pct + "%";
          dlText.textContent = "جاري التحميل: " + pct + "%";
        });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = "anatomy-atlas-update.apk";
        document.body.appendChild(a);
        a.click();
        a.remove();
        dlText.textContent = "اكتمل التحميل — افتح الملف من التنزيلات للتثبيت.";
        btn.disabled = false;
        btn.textContent = "إعادة فتح الملف";
        btn.onclick = () => window.open(blobUrl, "_blank");
      } catch (err) {
        dlBox.style.display = "none";
        btn.disabled = false;
        btn.textContent = "تحديث الآن";
        window.open(data.url, "_blank", "noopener");
      }
    };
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
