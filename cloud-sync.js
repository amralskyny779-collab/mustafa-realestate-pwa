/* ==========================================================================
   مزامنة Firebase Firestore السحابية اللحظية - عقارات المصطفى PWA
   ========================================================================== */

const CLOUD_CONFIG_KEY = 'mustafa_re_cloud_config_v1';
const CLOUD_DEVICE_ID_KEY = 'mustafa_re_device_id_v1';
const FIREBASE_SDK_VER = '10.12.2';

let cloudApp = null;
let cloudDb = null;
let cloudAuth = null;
let cloudUnsubDoc = null;
let cloudApplyingRemote = false;
let cloudPushTimer = null;
let cloudStatus = 'off'; // 'off' | 'connecting' | 'online' | 'error' | 'auth_needed'
let cloudLastError = '';
let cloudLastSyncAt = null;
let cloudSdkPromise = null;
let cloudAuthUser = null;

function getDeviceId() {
  let id = localStorage.getItem(CLOUD_DEVICE_ID_KEY);
  if (!id) {
    id = 'dev_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(CLOUD_DEVICE_ID_KEY, id);
  }
  return id;
}

function getCloudConfig() {
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {
    enabled: false,
    officeCode: 'mustafa-realestate',
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  };
}

function saveCloudConfigObj(cfg) {
  localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cfg));
}

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-cloud-src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') return resolve();
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', reject, { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.dataset.cloudSrc = src;
    s.onload = () => { s.dataset.loaded = '1'; resolve(); };
    s.onerror = () => reject(new Error('تعذر تحميل مكتبة Firebase — تأكد من الإنترنت'));
    document.head.appendChild(s);
  });
}

async function ensureFirebaseSdk() {
  if (window.firebase && window.firebase.firestore) return;
  if (!cloudSdkPromise) {
    cloudSdkPromise = (async () => {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VER}`;
      await loadScriptOnce(`${base}/firebase-app-compat.js`);
      await loadScriptOnce(`${base}/firebase-auth-compat.js`);
      await loadScriptOnce(`${base}/firebase-firestore-compat.js`);
    })().catch((err) => {
      cloudSdkPromise = null;
      throw err;
    });
  }
  await cloudSdkPromise;
}

function sanitizeCode(code) {
  return String(code || 'mustafa-realestate').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'mustafa-realestate';
}

function getCloudStatusLabel() {
  if (cloudStatus === 'online') return 'متصل سحابياً';
  if (cloudStatus === 'connecting') return 'جاري الاتصال...';
  if (cloudStatus === 'auth_needed') return 'يلزم تسجيل الدخول';
  if (cloudStatus === 'error') return 'تعذر الاتصال';
  return 'محلي فقط';
}

function updateCloudBadgeUI() {
  const el = document.getElementById('cloud-status-pill');
  if (!el) return;
  el.className = `cloud-pill cloud-${cloudStatus}`;
  const icon = cloudStatus === 'online' ? '●' : cloudStatus === 'connecting' ? '◌' : (cloudStatus === 'error' || cloudStatus === 'auth_needed') ? '!' : '○';
  el.textContent = `${icon} ${getCloudStatusLabel()}`;
  el.title = cloudLastError || (cloudLastSyncAt ? `آخر مزامنة: ${new Date(cloudLastSyncAt).toLocaleTimeString('ar-IQ')}` : 'إعدادات المزامنة السحابية');
}

function setCloudStatus(status, errMsg = '') {
  cloudStatus = status;
  cloudLastError = errMsg || '';
  updateCloudBadgeUI();
}

function stopCloudListeners() {
  if (typeof cloudUnsubDoc === 'function') {
    try { cloudUnsubDoc(); } catch {}
    cloudUnsubDoc = null;
  }
}

function getOfficeDocRef(cfg) {
  return cloudDb.collection('offices').doc(sanitizeCode(cfg.officeCode));
}

async function initCloudSync() {
  stopCloudListeners();
  const cfg = getCloudConfig();
  if (!cfg.enabled || !cfg.apiKey || !cfg.projectId) {
    setCloudStatus('off');
    return false;
  }
  setCloudStatus('connecting');
  try {
    await ensureFirebaseSdk();
    const fbCfg = {
      apiKey: cfg.apiKey.trim(),
      authDomain: (cfg.authDomain || `${cfg.projectId.trim()}.firebaseapp.com`).trim(),
      projectId: cfg.projectId.trim(),
      appId: (cfg.appId || '').trim()
    };
    const appName = `re_${fbCfg.projectId}`;
    const existing = (window.firebase.apps || []).find((a) => a.name === appName);
    cloudApp = existing || window.firebase.initializeApp(fbCfg, appName);
    cloudDb = cloudApp.firestore();
    cloudAuth = cloudApp.auth ? cloudApp.auth() : null;
    try { await cloudDb.enablePersistence({ synchronizeTabs: true }); } catch {}
    if (cloudAuth) {
      cloudAuthUser = cloudAuth.currentUser || null;
      cloudAuth.onAuthStateChanged((u) => { cloudAuthUser = u || null; });
    }
    attachCloudListeners(cfg);
    return true;
  } catch (err) {
    setCloudStatus('error', err?.message || 'فشل تهيئة Firebase');
    return false;
  }
}

function attachCloudListeners(cfg) {
  stopCloudListeners();
  if (!cloudDb) return;
  const myDeviceId = getDeviceId();
  let firstSnapshot = true;

  cloudUnsubDoc = getOfficeDocRef(cfg).onSnapshot(
    (snap) => {
      setCloudStatus('online');
      cloudLastSyncAt = Date.now();
      updateCloudBadgeUI();
      if (!snap.exists) { firstSnapshot = false; return; }
      const remote = snap.data();
      if (!remote || !remote.payload) { firstSnapshot = false; return; }
      const remoteTs = Number(remote.updatedAt) || 0;
      const localTs = Number(localStorage.getItem('mustafa_re_updated_at') || 0);
      if (remote.updatedBy === myDeviceId && !firstSnapshot) return;
      firstSnapshot = false;
      if (remoteTs > localTs) {
        try {
          const parsed = typeof remote.payload === 'string' ? JSON.parse(remote.payload) : remote.payload;
          const def = getDefaultState();
          cloudApplyingRemote = true;
          state = { ...def, ...parsed, settings: { ...def.settings, ...(parsed.settings || {}) } };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          localStorage.setItem('mustafa_re_updated_at', String(remoteTs));
          renderCurrentView();
        } catch {} finally {
          cloudApplyingRemote = false;
        }
      }
    },
    (err) => {
      const code = String(err?.code || '');
      if (code.includes('permission-denied')) setCloudStatus('auth_needed', 'قواعد الحماية تتطلب تسجيل دخول الإدارة');
      else setCloudStatus('error', err?.message || 'انقطع الاتصال السحابي');
    }
  );
}

function scheduleCloudPush() {
  if (cloudApplyingRemote) return;
  const ts = Date.now();
  localStorage.setItem('mustafa_re_updated_at', String(ts));
  const cfg = getCloudConfig();
  if (!cfg.enabled || !cloudDb || cloudStatus === 'off') return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => { pushStateToCloud(false); }, 650);
}

async function pushStateToCloud(showMessage = true) {
  const cfg = getCloudConfig();
  if (!cfg.enabled || !cloudDb) {
    if (showMessage) showToast('الربط السحابي غير مفعّل بعد', 'error');
    return false;
  }
  try {
    const ts = Date.now();
    localStorage.setItem('mustafa_re_updated_at', String(ts));
    await getOfficeDocRef(cfg).set({
      officeName: state.settings.officeName || '',
      updatedAt: ts,
      updatedBy: getDeviceId(),
      payload: JSON.stringify(state)
    }, { merge: true });
    cloudLastSyncAt = ts;
    setCloudStatus('online');
    if (showMessage) showToast('تم حفظ ومزامنة جميع البيانات على السحابة', 'success');
    return true;
  } catch (err) {
    const code = String(err?.code || '');
    setCloudStatus(code.includes('permission-denied') ? 'auth_needed' : 'error', err?.message || 'فشل الرفع');
    if (showMessage) showToast(`تعذر الرفع: ${cloudLastError}`, 'error');
    return false;
  }
}

async function pullStateFromCloud(showMessage = true) {
  const cfg = getCloudConfig();
  if (!cfg.enabled || !cloudDb) {
    if (showMessage) showToast('الربط السحابي غير مفعّل بعد', 'error');
    return false;
  }
  try {
    const snap = await getOfficeDocRef(cfg).get();
    if (!snap.exists || !snap.data()?.payload) {
      if (showMessage) showToast('لا توجد نسخة سحابية بعد — اضغط رفع البيانات أولاً');
      return false;
    }
    const remote = snap.data();
    const parsed = typeof remote.payload === 'string' ? JSON.parse(remote.payload) : remote.payload;
    const def = getDefaultState();
    cloudApplyingRemote = true;
    state = { ...def, ...parsed, settings: { ...def.settings, ...(parsed.settings || {}) } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem('mustafa_re_updated_at', String(remote.updatedAt || Date.now()));
    cloudApplyingRemote = false;
    setCloudStatus('online');
    renderCurrentView();
    if (showMessage) showToast('تم جلب أحدث البيانات من السحابة', 'success');
    return true;
  } catch (err) {
    cloudApplyingRemote = false;
    setCloudStatus('error', err?.message || 'فشل جلب البيانات');
    if (showMessage) showToast(`تعذر الجلب: ${cloudLastError}`, 'error');
    return false;
  }
}

async function cloudSignInAdmin(email, password) {
  if (!cloudAuth) { showToast('فعّل الاتصال السحابي أولاً', 'error'); return; }
  try {
    const res = await cloudAuth.signInWithEmailAndPassword(email.trim(), password);
    cloudAuthUser = res.user;
    showToast(`تم تسجيل الدخول: ${res.user.email}`, 'success');
    attachCloudListeners(getCloudConfig());
    openCloudSettingsModal();
  } catch (err) {
    showToast(`فشل تسجيل الدخول: ${err?.message || ''}`, 'error');
  }
}

async function cloudSignOutAdmin() {
  if (!cloudAuth) return;
  await cloudAuth.signOut();
  cloudAuthUser = null;
  openCloudSettingsModal();
}

function parseFirebaseConfigInput(rawText) {
  const m = String(rawText || '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch {
    try {
      const normalized = m[0]
        .replace(/\/\/.*$/gm, '')
        .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/'/g, '"')
        .replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(normalized);
    } catch { return null; }
  }
}

function handlePasteFirebaseConfig() {
  const area = document.getElementById('fb-paste-area');
  const parsed = parseFirebaseConfigInput(area?.value || '');
  if (!parsed || !parsed.apiKey || !parsed.projectId) {
    showToast('الصق كود firebaseConfig كما يظهر من موقع Firebase', 'error');
    return;
  }
  const form = area.closest('form');
  if (!form) return;
  if (parsed.apiKey) form.apiKey.value = parsed.apiKey;
  if (parsed.authDomain) form.authDomain.value = parsed.authDomain;
  if (parsed.projectId) form.projectId.value = parsed.projectId;
  if (parsed.appId) form.appId.value = parsed.appId;
  showToast('تم تعبئة الحقول تلقائياً', 'success');
}

function getFirestoreRulesText() {
  return `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /offices/{officeId} {
      allow read, write: if request.auth != null;
    }
  }
}`;
}

function copyFirestoreRules() {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(getFirestoreRulesText()).then(() => showToast('تم نسخ قواعد الحماية', 'success')).catch(() => {});
  }
}

function openCloudSettingsModal() {
  const cfg = getCloudConfig();
  const signedInHtml = cloudAuthUser
    ? `<div class="alert-banner" style="background:#f0fdf4; border-color:#86efac; color:#166534;">
         <div class="alert-banner-top" style="margin:0;">
           <span style="font-size:0.8rem;"><strong>✓ متصل:</strong> ${escapeHTML(cloudAuthUser.email)}</span>
           <button type="button" class="btn btn-sm btn-danger" onclick="cloudSignOutAdmin()">خروج</button>
         </div>
       </div>`
    : (cfg.enabled && cfg.apiKey ? `
       <div class="card" style="background:var(--surface-muted);">
         <div style="font-size:0.8rem; font-weight:800; margin-bottom:6px;">تسجيل دخول الإدارة</div>
         <div class="form-row" style="margin-bottom:6px;">
           <input id="cloud-login-email" type="email" class="input" placeholder="البريد الإلكتروني" />
           <input id="cloud-login-pass" type="password" class="input" placeholder="كلمة المرور" />
         </div>
         <button type="button" class="btn btn-sm btn-primary btn-block" onclick="cloudSignInAdmin(document.getElementById('cloud-login-email').value, document.getElementById('cloud-login-pass').value)">دخول للسحابة</button>
       </div>` : '');

  openModal(
    'الربط السحابي (Firebase Firestore)',
    `
    <div class="alert-banner ${cloudStatus === 'online' ? '' : (cloudStatus === 'error' || cloudStatus === 'auth_needed' ? 'danger' : '')}" style="${cloudStatus === 'online' ? 'background:#f0fdf4; border-color:#86efac; color:#166534;' : ''}">
      <div class="alert-banner-top" style="margin:0;">
        <strong style="font-size:0.85rem;">الحالة: ${escapeHTML(getCloudStatusLabel())}</strong>
        ${cfg.enabled ? `<span class="badge badge-navy">${escapeHTML(sanitizeCode(cfg.officeCode))}</span>` : ''}
      </div>
      ${cloudLastError ? `<div style="font-size:0.74rem; margin-top:4px;">${escapeHTML(cloudLastError)}</div>` : ''}
    </div>
    ${signedInHtml}
    <form onsubmit="saveCloudSettingsForm(event)">
      <div class="form-group" style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="chk-cloud-enabled" name="enabled" ${cfg.enabled ? 'checked' : ''} />
        <label for="chk-cloud-enabled" style="font-size:0.86rem; font-weight:800;">تفعيل المزامنة السحابية وحفظ البيانات</label>
      </div>
      <div class="form-group">
        <label class="form-label">كود المكتب (موحد لكل هواتف المكتب)</label>
        <input required name="officeCode" class="input" value="${escapeHTML(cfg.officeCode || 'mustafa-realestate')}" />
      </div>
      <div class="card" style="background:var(--surface-muted);">
        <label class="form-label">لصق سريع لكود firebaseConfig:</label>
        <textarea id="fb-paste-area" class="input" rows="3" style="direction:ltr; font-family:monospace; font-size:0.74rem;" placeholder='const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };'></textarea>
        <button type="button" class="btn btn-sm btn-secondary btn-block" style="margin-top:6px;" onclick="handlePasteFirebaseConfig()">تعبئة تلقائية</button>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Project ID</label><input name="projectId" class="input" style="direction:ltr;" value="${escapeHTML(cfg.projectId || '')}" /></div>
        <div class="form-group"><label class="form-label">API Key</label><input name="apiKey" class="input" style="direction:ltr;" value="${escapeHTML(cfg.apiKey || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Auth Domain</label><input name="authDomain" class="input" style="direction:ltr;" value="${escapeHTML(cfg.authDomain || '')}" /></div>
        <div class="form-group"><label class="form-label">App ID</label><input name="appId" class="input" style="direction:ltr;" value="${escapeHTML(cfg.appId || '')}" /></div>
      </div>
      <button type="submit" class="btn btn-primary btn-block">حفظ وتفعيل الربط السحابي</button>
    </form>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
      <button type="button" class="btn btn-secondary" onclick="pushStateToCloud(true)">↑ رفع البيانات</button>
      <button type="button" class="btn btn-secondary" onclick="pullStateFromCloud(true)">↓ جلب من السحابة</button>
    </div>
    <hr style="border:none; border-top:1px solid var(--border); margin:14px 0;" />
    <pre style="direction:ltr; text-align:left; background:#0f172a; color:#e2e8f0; padding:10px; border-radius:10px; font-size:0.68rem; overflow-x:auto; margin:0 0 8px;">${escapeHTML(getFirestoreRulesText())}</pre>
    <button type="button" class="btn btn-sm btn-secondary btn-block" onclick="copyFirestoreRules()">نسخ قواعد الحماية</button>
    `
  );
}

async function saveCloudSettingsForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const enabled = Boolean(fd.get('enabled'));
  const cfg = {
    enabled,
    officeCode: sanitizeCode(fd.get('officeCode')),
    projectId: fd.get('projectId').trim(),
    apiKey: fd.get('apiKey').trim(),
    authDomain: fd.get('authDomain').trim(),
    appId: fd.get('appId').trim()
  };
  if (enabled && (!cfg.projectId || !cfg.apiKey)) {
    showToast('أدخل Project ID و API Key', 'error');
    return;
  }
  saveCloudConfigObj(cfg);
  if (enabled) {
    const ok = await initCloudSync();
    if (ok) showToast('تم تفعيل الربط السحابي بنجاح', 'success');
  } else {
    stopCloudListeners();
    setCloudStatus('off');
    showToast('تم إيقاف المزامنة السحابية');
  }
  openCloudSettingsModal();
}
