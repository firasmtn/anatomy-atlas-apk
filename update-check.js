(function () {
  (function () {
  const CURRENT_APP_VERSION = "1.1.1";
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
    modal.style.cssText =
      "position:fixed;inset:0;background:rgba(6,15,18,0.78);backdrop-filter:blur(6px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;";

    const title = (isForce ? "تحديث إجباري " : "تحديث جديد ") + "(v" + data.version + ")";
    const msg = data.message || data.notes || "يتوفر إصدار أحدث من التطبيق.";

    modal.innerHTML = `
      <div style="
        background:linear-gradient(165deg,#10262b 0%,#0b191d 100%);
        border:1px solid rgba(212,175,55,0.45);
        box-shadow:0 20px 50px rgba(0,0,0,0.55);
        border-radius:20px;
        padding:24px 20px;
        max-width:350px;
        width:100%;
        text-align:center;
        color:#f1f5f9;
        font-family:inherit;
      ">
        <div style="
          display:inline-flex;align-items:center;gap:6px;
          background:rgba(212,175,55,0.14);
          color:#f3d27a;
          border:1px solid rgba(212,175,55,0.3);
          padding:4px 12px;border-radius:999px;
          font-size:12px;font-weight:600;margin-bottom:12px;
        ">أطلس التشريح</div>

        <h3 style="color:#f8fafc;margin:0 0 8px;font-size:19px;font-weight:700;">${title}</h3>
        <p style="font-size:14px;line-height:1.65;color:#cbd5e1;margin:0;">${msg}</p>

        <div id="dlBox" style="display:none;margin-top:16px;">
          <div style="background:#071215;border-radius:999px;height:10px;overflow:hidden;border:1px solid rgba(212,175,55,0.28);">
            <div id="dlBar" style="height:100%;width:0%;background:linear-gradient(90deg,#c59b27,#f3d27a);transition:width 0.15s;"></div>
          </div>
          <div id="dlText" style="margin-top:8px;font-size:12.5px;color:#f3d27a;">جاري التحميل: 0%</div>
        </div>

        <div style="display:flex;gap:10px;justify-content:center;margin-top:20px;flex-wrap:wrap;">
          <button id="updateNowBtn" style="
            flex:1;min-width:135px;
            background:linear-gradient(135deg,#e2be55,#c39622);
            color:#0b171a;
            padding:11px 18px;
            border-radius:14px;
            border:none;
            font-weight:700;
            font-size:14px;
            cursor:pointer;
          ">تحديث الآن</button>
          ${
            isForce
              ? ""
              : `<button id="laterBtn" style="
                  background:rgba(148,163,184,0.12);
                  color:#cbd5e1;
                  padding:11px 16px;
                  border-radius:14px;
                  border:1px solid rgba(148,163,184,0.25);
                  font-size:14px;
                  cursor:pointer;
                ">لاحقاً</button>`
          }
        </div>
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
    modal.style.cssText =
      "position:fixed;inset:0;background:rgba(6,15,18,0.78);backdrop-filter:blur(6px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;";

    const title = (isForce ? "تحديث إجباري " : "تحديث جديد ") + "(v" + data.version + ")";
    const msg = data.message || data.notes || "يتوفر إصدار أحدث من التطبيق.";

    modal.innerHTML = `
      <div style="
        background:linear-gradient(165deg,#10262b 0%,#0b191d 100%);
        border:1px solid rgba(212,175,55,0.45);
        box-shadow:0 20px 50px rgba(0,0,0,0.55);
        border-radius:20px;
        padding:24px 20px;
        max-width:350px;
        width:100%;
        text-align:center;
        color:#f1f5f9;
        font-family:inherit;
      ">
        <div style="
          display:inline-flex;align-items:center;gap:6px;
          background:rgba(212,175,55,0.14);
          color:#f3d27a;
          border:1px solid rgba(212,175,55,0.3);
          padding:4px 12px;border-radius:999px;
          font-size:12px;font-weight:600;margin-bottom:12px;
        ">أطلس التشريح</div>

        <h3 style="color:#f8fafc;margin:0 0 8px;font-size:19px;font-weight:700;">${title}</h3>
        <p style="font-size:14px;line-height:1.65;color:#cbd5e1;margin:0;">${msg}</p>

        <div id="dlBox" style="display:none;margin-top:16px;">
          <div style="background:#071215;border-radius:999px;height:10px;overflow:hidden;border:1px solid rgba(212,175,55,0.28);">
            <div id="dlBar" style="height:100%;width:0%;background:linear-gradient(90deg,#c59b27,#f3d27a);transition:width 0.15s;"></div>
          </div>
          <div id="dlText" style="margin-top:8px;font-size:12.5px;color:#f3d27a;">جاري التحميل: 0%</div>
        </div>

        <div style="display:flex;gap:10px;justify-content:center;margin-top:20px;flex-wrap:wrap;">
          <button id="updateNowBtn" style="
            flex:1;min-width:135px;
            background:linear-gradient(135deg,#e2be55,#c39622);
            color:#0b171a;
            padding:11px 18px;
            border-radius:14px;
            border:none;
            font-weight:700;
            font-size:14px;
            cursor:pointer;
          ">تحديث الآن</button>
          ${
            isForce
              ? ""
              : `<button id="laterBtn" style="
                  background:rgba(148,163,184,0.12);
                  color:#cbd5e1;
                  padding:11px 16px;
                  border-radius:14px;
                  border:1px solid rgba(148,163,184,0.25);
                  font-size:14px;
                  cursor:pointer;
                ">لاحقاً</button>`
          }
        </div>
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
