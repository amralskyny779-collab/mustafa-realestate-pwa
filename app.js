/* ==========================================================================
   تطبيق عقارات المصطفى - PWA المتكامل لإدارة مكتب العقارات والدلالية
   ========================================================================== */

const STORAGE_KEY = 'mustafa_realestate_v1';

const todayISO = () => new Date().toISOString().slice(0, 10);

const formatMoney = (num) => {
  const n = Number(num) || 0;
  return n.toLocaleString('en-US') + ' د.ع';
};

function formatWhatsAppPhone(phone) {
  let clean = String(phone || '').replace(/[^\d]/g, '');
  if (clean.startsWith('00')) clean = clean.slice(2);
  if (clean.startsWith('07') && clean.length === 11) clean = '964' + clean.slice(1);
  else if (clean.startsWith('7') && clean.length === 10) clean = '964' + clean;
  return clean;
}

function openWhatsApp(phone, message) {
  const formatted = formatWhatsAppPhone(phone);
  if (!formatted) {
    showToast('رقم الواتساب غير صالح — يرجى إضافته أولاً', 'error');
    return false;
  }
  window.open(`https://wa.me/${formatted}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  return true;
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function daysBetweenISO(fromISO, toISO) {
  if (!fromISO || !toISO) return 999;
  const d1 = new Date(`${fromISO}T00:00:00`).getTime();
  const d2 = new Date(`${toISO}T00:00:00`).getTime();
  return Math.round((d2 - d1) / 86400000);
}

function addMonthsISO(isoDate, monthsToAdd) {
  const d = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date();
  if (Number.isNaN(d.getTime())) return todayISO();
  d.setMonth(d.getMonth() + monthsToAdd);
  return d.toISOString().slice(0, 10);
}

function formatTime12h(hhmm) {
  if (!hhmm || !String(hhmm).includes(':')) return '-';
  const [h, m] = String(hhmm).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const p = h >= 12 ? 'م' : 'ص';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${p}`;
}

function defaultOfficeLogoSvg(size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`;
}

function getOfficeLogoHtml(size = 24) {
  if (state?.settings?.officeLogo) {
    return `<img src="${state.settings.officeLogo}" alt="شعار المكتب" />`;
  }
  return defaultOfficeLogoSvg(size);
}

function compressImageToDataUrl(file, maxSize = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('invalid'));
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getDefaultState() {
  const today = todayISO();
  const nextMonth = addMonthsISO(today, 1);
  return {
    settings: {
      officeName: 'عقارات المصطفى',
      officeLogo: '',
      officeAddress: 'البصرة مناوي لجم',
      adminPhone: '07705798533',
      defaultCommissionPct: 2,
      rentAlertDays: 5,
      autoPrint: true,
      pinCode: ''
    },
    properties: [
      {
        id: 'pr1',
        code: 'P-101',
        plotNo: '145/22',
        title: 'بيت حديث طابقين — مناوي لجم',
        type: 'بيت',
        purpose: 'بيع',
        district: 'مناوي لجم',
        address: 'البصرة - قرب الشارع الرئيسي',
        area: 200,
        rooms: 4,
        floors: 2,
        price: 380000000,
        ownerName: 'أبو علي الشمري',
        ownerPhone: '07701234567',
        status: 'متاح',
        photo: '',
        notes: 'واجهة 10م، كراج يسع سيارتين، طابو صرف',
        createdAt: today
      },
      {
        id: 'pr2',
        code: 'P-102',
        plotNo: '88/14',
        title: 'شقة مؤثثة 3 غرف — العشار',
        type: 'شقة',
        purpose: 'إيجار',
        district: 'العشار',
        address: 'البصرة - قرب الكورنيش',
        area: 140,
        rooms: 3,
        floors: 1,
        price: 1200000,
        ownerName: 'سعد الجبوري',
        ownerPhone: '07809876543',
        status: 'متاح',
        photo: '',
        notes: 'طابق رابع، مصعد، خدمات 24 ساعة',
        createdAt: today
      },
      {
        id: 'pr3',
        code: 'P-103',
        plotNo: '308/11',
        title: 'قطعة أرض سكنية ركن — مناوي باشا',
        type: 'أرض',
        purpose: 'بيع',
        district: 'مناوي باشا',
        address: 'البصرة - شارع تجاري 20م',
        area: 300,
        rooms: 0,
        floors: 0,
        price: 450000000,
        ownerName: 'كريم الدليمي',
        ownerPhone: '07715554433',
        status: 'محجوز',
        photo: '',
        notes: 'طابو ملك صرف',
        createdAt: today
      }
    ],
    clients: [
      {
        id: 'cl1',
        name: 'حيدر عبد الله',
        phone: '07701112233',
        role: 'شراء',
        preferredType: 'بيت',
        preferredDistrict: 'مناوي لجم',
        maxBudget: 400000000,
        minArea: 150,
        notes: 'يفضل بيت طابقين قرب الشارع العام'
      },
      {
        id: 'cl2',
        name: 'مهند كريم',
        phone: '07802223344',
        role: 'إيجار',
        preferredType: 'شقة',
        preferredDistrict: 'العشار',
        maxBudget: 1500000,
        minArea: 100,
        notes: 'مستعجل، عائلة صغيرة'
      }
    ],
    visits: [
      {
        id: 'v1',
        propertyId: 'pr1',
        clientId: 'cl1',
        date: today,
        time: '16:30',
        status: 'مجدولة',
        notes: 'معاينة أولى مع العائلة'
      }
    ],
    contracts: [
      {
        id: 'ct1',
        contractNo: 'C-501',
        type: 'إيجار',
        propertyId: 'pr2',
        clientId: 'cl2',
        startDate: today,
        endDate: addMonthsISO(today, 12),
        amount: 1200000,
        deposit: 1200000,
        commission: 600000,
        nextDueDate: addMonthsISO(today, 1),
        status: 'نشط',
        notes: 'عقد سنوي قابل للتجديد'
      }
    ],
    payments: [
      {
        id: 'pm1',
        receiptNo: '1001',
        category: 'دلالية / عمولة',
        payerName: 'مهند كريم',
        phone: '07802223344',
        propertyId: 'pr2',
        amount: 600000,
        paymentMethod: 'نقدي',
        date: today,
        time: '13:15',
        note: 'عمولة تأجير شقة الكرادة'
      }
    ],
    expenses: [
      {
        id: 'ex1',
        voucherNo: '2001',
        category: 'إعلانات وتسويق',
        title: 'تمويل إعلانات فيسبوك للعقارات',
        recipient: 'شركة تسويق',
        amount: 100000,
        paymentMethod: 'زين كاش',
        date: today,
        time: '11:00',
        note: ''
      }
    ],
    carContracts: [
      {
        id: 'car1',
        contractNo: 'CAR-701',
        makeModel: 'تويوتا كامري',
        year: '2022',
        color: 'أبيض لؤلؤي',
        plateNo: 'البصرة 45821',
        chassisNo: '4T1B11HK5NU000123',
        mileage: '38,000 كم',
        sellerName: 'أحمد حسن',
        sellerPhone: '07703334455',
        sellerIdNo: '',
        buyerName: 'علي جاسم',
        buyerPhone: '07804445566',
        buyerIdNo: '',
        totalPrice: 32000000,
        paidAmount: 25000000,
        commission: 250000,
        date: today,
        time: '12:00',
        notes: 'خالية من الحوادث، تسليم فوري مع السنوية'
      }
    ],
    notifications: []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const def = getDefaultState();
    const mergedSettings = { ...def.settings, ...(parsed.settings || {}) };
    if (!mergedSettings.officeAddress || mergedSettings.officeAddress === 'بغداد') {
      mergedSettings.officeAddress = 'البصرة مناوي لجم';
    }
    if (!mergedSettings.adminPhone) {
      mergedSettings.adminPhone = '07705798533';
    }
    if (mergedSettings.autoPrint === undefined) {
      mergedSettings.autoPrint = true;
    }
    return {
      ...def,
      ...parsed,
      settings: mergedSettings,
      properties: parsed.properties || [],
      clients: parsed.clients || [],
      visits: parsed.visits || [],
      contracts: parsed.contracts || [],
      carContracts: parsed.carContracts || [],
      payments: parsed.payments || [],
      expenses: parsed.expenses || [],
      notifications: parsed.notifications || []
    };
  } catch {
    return getDefaultState();
  }
}

let state = loadState();
let currentView = 'home';
let propSearch = '';
let propPurposeFilter = 'all';
let propStatusFilter = 'all';
let clientSearch = '';
let clientRoleFilter = 'all';
let contractsSubTab = 'contracts'; // 'contracts' | 'cars' | 'visits'
let globalSearchQuery = '';
let financeSubTab = 'payments';    // 'payments' | 'expenses'
let deferredInstallPrompt = null;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (typeof scheduleCloudPush === 'function') scheduleCloudPush();
}

function showToast(msg, type = 'default') {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-overlay').hidden = false;
}

function closeModal() {
  document.getElementById('modal-overlay').hidden = true;
  document.getElementById('modal-body').innerHTML = '';
}

function pushNotification(title, body) {
  if (!state.notifications) state.notifications = [];
  state.notifications.unshift({ id: uid('n'), title, body, date: todayISO(), time: new Date().toTimeString().slice(0, 5), read: false });
  if (state.notifications.length > 60) state.notifications = state.notifications.slice(0, 60);
  saveState();
  updateNotifBadge();
}

function getDueAlerts() {
  const alertDays = Math.max(1, Number(state.settings.rentAlertDays) || 5);
  const rentAlerts = (state.contracts || [])
    .filter((c) => c.type === 'إيجار' && c.status === 'نشط' && c.nextDueDate)
    .map((c) => ({ contract: c, days: daysBetweenISO(todayISO(), c.nextDueDate) }))
    .filter((x) => x.days <= alertDays)
    .sort((a, b) => a.days - b.days);

  const todayVisits = (state.visits || [])
    .filter((v) => v.status === 'مجدولة' && v.date >= todayISO() && daysBetweenISO(todayISO(), v.date) <= 2);

  return { rentAlerts, todayVisits, total: rentAlerts.length + todayVisits.length };
}

function updateNotifBadge() {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  const unread = (state.notifications || []).filter((n) => !n.read).length;
  const due = getDueAlerts().total;
  const count = unread + due;
  if (count > 0) {
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.hidden = false;
  } else {
    badge.hidden = true;
  }
}

function openNotificationsModal() {
  (state.notifications || []).forEach((n) => { n.read = true; });
  saveState();
  updateNotifBadge();
  const alerts = getDueAlerts();

  openModal(
    'التنبيهات ومواعيد الإيجارات والمعاينات',
    `
    ${alerts.rentAlerts.length > 0 ? `
      <div class="section-header" style="margin-top:0;"><h3 class="section-title">تنبيهات الإيجار (${alerts.rentAlerts.length})</h3></div>
      ${alerts.rentAlerts.map((a) => {
        const cl = state.clients.find((x) => x.id === a.contract.clientId);
        const pr = state.properties.find((x) => x.id === a.contract.propertyId);
        const statusTxt = a.days < 0 ? `متأخر ${Math.abs(a.days)} يوم` : a.days === 0 ? 'يستحق اليوم' : `بعد ${a.days} يوم`;
        return `
          <div class="alert-banner ${a.days < 0 ? 'danger' : ''}">
            <div class="alert-banner-top">
              <strong style="font-size:0.84rem;">${escapeHTML(cl?.name || '-')} • ${escapeHTML(pr?.title || '')}</strong>
              <span class="badge ${a.days < 0 ? 'badge-danger' : 'badge-warning'}">${statusTxt}</span>
            </div>
            <div class="item-meta">الإيجار: ${formatMoney(a.contract.amount)} • الموعد: ${a.contract.nextDueDate}</div>
            <div class="item-actions" style="margin-top:6px;">
              <button class="btn btn-sm btn-whatsapp" onclick="sendRentReminderWhatsApp('${a.contract.id}')">تذكير واتساب</button>
              <button class="btn btn-sm btn-primary" onclick="markRentPaid('${a.contract.id}')">تسجيل قبض الشهر</button>
            </div>
          </div>
        `;
      }).join('')}
    ` : ''}

    ${alerts.todayVisits.length > 0 ? `
      <div class="section-header"><h3 class="section-title">معاينات قريبة (${alerts.todayVisits.length})</h3></div>
      ${alerts.todayVisits.map((v) => {
        const cl = state.clients.find((x) => x.id === v.clientId);
        const pr = state.properties.find((x) => x.id === v.propertyId);
        return `
          <div class="item-card">
            <div class="item-title" style="font-size:0.86rem;">${escapeHTML(pr?.title || 'عقار')}</div>
            <div class="item-meta">العميل: ${escapeHTML(cl?.name || '-')} • ${v.date} الساعة ${formatTime12h(v.time)}</div>
            <div class="item-actions" style="margin-top:6px;">
              <button class="btn btn-sm btn-whatsapp" onclick="sendVisitWhatsApp('${v.id}')">تذكير العميل</button>
            </div>
          </div>
        `;
      }).join('')}
    ` : ''}

    <div class="section-header"><h3 class="section-title">سجل النشاط</h3></div>
    ${(state.notifications || []).length === 0
      ? '<div class="empty-state">لا توجد تنبيهات إضافية حالياً.</div>'
      : state.notifications.slice(0, 20).map((n) => `
          <div class="list-row">
            <div>
              <div style="font-size:0.84rem; font-weight:800;">${escapeHTML(n.title)}</div>
              <div class="item-meta">${escapeHTML(n.body)}</div>
            </div>
            <span class="item-meta">${formatTime12h(n.time)}</span>
          </div>
        `).join('')
    }
    `
  );
}

function getFinanceSummary() {
  const totalIncome = (state.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalExpenses = (state.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const availSaleVal = (state.properties || [])
    .filter((p) => p.purpose === 'بيع' && p.status === 'متاح')
    .reduce((s, p) => s + (Number(p.price) || 0), 0);
  return { totalIncome, totalExpenses, netProfit: totalIncome - totalExpenses, availSaleVal };
}

function getMatchingPropertiesForClient(client) {
  return (state.properties || []).filter((p) => {
    if (p.status !== 'متاح') return false;
    if (client.role === 'شراء' && p.purpose !== 'بيع') return false;
    if (client.role === 'إيجار' && p.purpose !== 'إيجار') return false;
    if (client.preferredType && client.preferredType !== 'الكل' && p.type !== client.preferredType) return false;
    if (client.preferredDistrict && p.district && !p.district.toLowerCase().includes(client.preferredDistrict.trim().toLowerCase())) return false;
    if (Number(client.maxBudget) > 0 && Number(p.price) > Number(client.maxBudget)) return false;
    if (Number(client.minArea) > 0 && Number(p.area) < Number(client.minArea)) return false;
    return true;
  });
}

function switchView(viewName) {
  currentView = viewName;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.getElementById(`view-${viewName}`).classList.add('active');
  document.querySelectorAll('.nav-item').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === viewName));
  renderCurrentView();
}

function getArabicWeekday(isoDate) {
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const d = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date();
  return Number.isNaN(d.getTime()) ? '' : days[d.getDay()];
}

function getContractBrandBannerHtml(isCar = false) {
  const logoHtml = state?.settings?.officeLogo
    ? `<img src="${state.settings.officeLogo}" alt="شعار" />`
    : (isCar
      ? `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>`
      : defaultOfficeLogoSvg(28));
  if (isCar) {
    return `
      <div class="pc-banner car">
        <div class="pc-brand-side">
          <div class="pc-logo-box" style="background:#b91c1c; color:#fff;">${logoHtml}</div>
        </div>
        <div class="pc-center-title">
          <div class="pc-office-name">مكتب المصطفى</div>
          <div class="pc-office-sub">لكتابة عقود السيارات</div>
          <div class="pc-office-sub" style="font-size:0.7rem; color:#475569;">وكتابة كافة العقود الرسمية</div>
          <div class="pc-contact-mini">${escapeHTML(getOfficeContactLine())}</div>
        </div>
        <div class="pc-brand-side">
          <div class="pc-logo-box" style="background:#0f2942; color:#f3d27a;">${defaultOfficeLogoSvg(26)}</div>
        </div>
      </div>
    `;
  }
  return `
    <div class="pc-banner">
      <div class="pc-brand-side">
        <div class="pc-logo-box" style="background:#065f46; color:#d1fae5;">${logoHtml}</div>
        <span class="pc-slogan">بيتك علينا</span>
      </div>
      <div class="pc-center-title">
        <div class="pc-office-name">${escapeHTML(state.settings.officeName || 'عقارات المصطفى')}</div>
        <div class="pc-office-sub">بيع وشراء إيجار في كافة مناطق البصرة</div>
        <div class="pc-contact-mini">${escapeHTML(getOfficeContactLine())}</div>
      </div>
      <div class="pc-brand-side">
        <div class="pc-logo-box">${getOfficeLogoHtml(26)}</div>
      </div>
    </div>
  `;
}

function getOfficeContactLine() {
  const addr = state.settings.officeAddress || 'البصرة مناوي لجم';
  const ph = state.settings.adminPhone || '07705798533';
  return `${addr} • ${ph}`;
}

function maybeAutoPrint(forceFlag = null) {
  const should = forceFlag !== null ? Boolean(forceFlag) : Boolean(state.settings.autoPrint);
  if (!should) return;
  setTimeout(() => {
    try { window.print(); } catch {}
  }, 420);
}

function sendClientOffersWhatsApp(clientId) {
  const cl = state.clients.find((x) => x.id === clientId);
  if (!cl) return;
  const matches = getMatchingPropertiesForClient(cl);
  const availAll = state.properties.filter((p) => p.status === 'متاح');
  const list = (matches.length > 0 ? matches : availAll).slice(0, 5);
  const heading = matches.length > 0 ? 'لدينا عروض عقارية جديدة مطابقة لطلبك' : 'نود تذكيركم بأحدث العروض المتوفرة داخل مكتبنا';
  const itemsTxt = list.length === 0
    ? 'حالياً تتوفر لدينا عروض جديدة عند التواصل.'
    : list.map((p, i) => `${i + 1}. ${p.title}\n   📍 ${p.district}${p.plotNo ? ` | رقم القطعة: ${p.plotNo}` : ''} | ${p.area || 0} م²\n   💰 ${formatMoney(p.price)}${p.purpose === 'إيجار' ? ' شهرياً' : ''}`).join('\n\n');
  const msg = `السلام عليكم ${cl.name} المحترم،\nتحية من ${state.settings.officeName} (${getOfficeContactLine()}).\n${heading}:\n\n${itemsTxt}\n\nللاستفسار أو حجز معاينة يرجى التواصل معنا أو زيارة المكتب.`;
  openWhatsApp(cl.phone, msg);
}

function buildGlobalSearchResultsHtml(qRaw) {
  const q = String(qRaw || '').trim().toLowerCase();
  if (!q) return '';

  const clientHits = state.clients.filter((c) =>
    (c.name || '').toLowerCase().includes(q) ||
    (c.phone || '').includes(q) ||
    (c.preferredDistrict || '').toLowerCase().includes(q)
  ).slice(0, 5);

  const propHits = state.properties.filter((p) =>
    (p.plotNo || '').toLowerCase().includes(q) ||
    (p.code || '').toLowerCase().includes(q) ||
    (p.district || '').toLowerCase().includes(q) ||
    (p.address || '').toLowerCase().includes(q) ||
    (p.title || '').toLowerCase().includes(q) ||
    (p.ownerName || '').toLowerCase().includes(q)
  ).slice(0, 5);

  const carHits = (state.carContracts || []).filter((c) =>
    (c.buyerName || '').toLowerCase().includes(q) ||
    (c.sellerName || '').toLowerCase().includes(q) ||
    (c.plateNo || '').toLowerCase().includes(q) ||
    (c.makeModel || '').toLowerCase().includes(q)
  ).slice(0, 4);

  if (clientHits.length === 0 && propHits.length === 0 && carHits.length === 0) {
    return `<div class="item-meta" style="text-align:center; padding:8px 0;">لا توجد نتائج مطابقة لـ «${escapeHTML(qRaw)}»</div>`;
  }

  return `
    ${clientHits.map((c) => `
      <div class="search-hit">
        <div style="min-width:0;">
          <div style="font-size:0.84rem; font-weight:800; color:var(--primary-dark);">👤 ${escapeHTML(c.name)}</div>
          <div class="item-meta">${escapeHTML(c.phone)} • ${escapeHTML(c.role)}${c.preferredDistrict ? ` • ${escapeHTML(c.preferredDistrict)}` : ''}</div>
        </div>
        <button class="btn btn-sm btn-whatsapp" onclick="sendClientOffersWhatsApp('${c.id}')">تذكير بالعروض</button>
      </div>
    `).join('')}
    ${propHits.map((p) => `
      <div class="search-hit">
        <div style="min-width:0;">
          <div style="font-size:0.84rem; font-weight:800; color:var(--primary-dark);">🏠 ${escapeHTML(p.title)}</div>
          <div class="item-meta">${p.plotNo ? `قطعة: <strong>${escapeHTML(p.plotNo)}</strong> • ` : ''}${escapeHTML(p.district)} • ${formatMoney(p.price)}</div>
        </div>
        <button class="btn btn-sm btn-gold" onclick="openPropertyCardDoc('${p.id}')">عرض</button>
      </div>
    `).join('')}
    ${carHits.map((c) => `
      <div class="search-hit">
        <div style="min-width:0;">
          <div style="font-size:0.84rem; font-weight:800; color:var(--primary-dark);">🚗 ${escapeHTML(c.makeModel)} ${escapeHTML(c.year || '')}</div>
          <div class="item-meta">لوحة: ${escapeHTML(c.plateNo || '-')} • المشتري: ${escapeHTML(c.buyerName || '-')}</div>
        </div>
        <button class="btn btn-sm btn-secondary" onclick="openCarContractDoc('${c.id}')">العقد</button>
      </div>
    `).join('')}
  `;
}

function onGlobalSearchInput(val) {
  globalSearchQuery = val;
  const box = document.getElementById('global-search-results');
  if (box) box.innerHTML = buildGlobalSearchResultsHtml(val);
}

function renderHeader() {
  document.getElementById('header-office-name').textContent = state.settings.officeName || 'عقارات المصطفى';
  document.getElementById('header-subtitle').textContent = getOfficeContactLine();
  const logoEl = document.getElementById('header-brand-logo');
  if (logoEl) logoEl.innerHTML = getOfficeLogoHtml(22);
  const pinLogo = document.getElementById('pin-brand-logo');
  if (pinLogo && state.settings.officeLogo) pinLogo.innerHTML = getOfficeLogoHtml(26);
  updateNotifBadge();
  if (typeof updateCloudBadgeUI === 'function') updateCloudBadgeUI();
}

function renderCurrentView() {
  renderHeader();
  if (currentView === 'home') renderHome();
  else if (currentView === 'properties') renderPropertiesView();
  else if (currentView === 'clients') renderClientsView();
  else if (currentView === 'contracts') renderContractsView();
  else if (currentView === 'finance') renderFinanceView();
}

/* ==========================================================================
   INSTALL PWA HELPER
   ========================================================================== */
function isStandaloneInstalled() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function triggerInstallApp() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(() => {
      deferredInstallPrompt = null;
      renderCurrentView();
    });
  } else {
    openModal(
      'تثبيت تطبيق عقارات المصطفى على الهاتف',
      `
      <div class="card" style="background:var(--primary-soft); border-color:transparent;">
        <div style="font-weight:800; color:var(--primary-dark); margin-bottom:6px;">📱 على هواتف أندرويد (Chrome):</div>
        <div class="item-meta" style="color:var(--primary-dark);">اضغط القائمة <strong>⋮</strong> بأعلى المتصفح ← اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</div>
      </div>
      <div class="card" style="background:var(--gold-soft); border-color:transparent;">
        <div style="font-weight:800; color:var(--gold-text); margin-bottom:6px;">🍎 على هواتف آيفون (Safari):</div>
        <div class="item-meta" style="color:var(--gold-text);">اضغط زر <strong>المشاركة (↑)</strong> بأسفل الشاشة ← اختر <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</div>
      </div>
      <div class="item-meta" style="text-align:center;">بعد التثبيت يعمل التطبيق بأيقونته الخاصة ويحفظ كافة البيانات تلقائياً حتى بدون إنترنت!</div>
      `
    );
  }
}

/* ==========================================================================
   1. HOME VIEW
   ========================================================================== */
function renderHome() {
  const fin = getFinanceSummary();
  const availCount = state.properties.filter((p) => p.status === 'متاح').length;
  const activeContracts = state.contracts.filter((c) => c.status === 'نشط').length;
  const alerts = getDueAlerts();

  document.getElementById('view-home').innerHTML = `
    <div class="card-hero">
      <div class="hero-label">صافي أرباح المكتب (المدفوعات والعمولات - المصروفات)</div>
      <div class="hero-value">${formatMoney(fin.netProfit)}</div>
      <div class="hero-row">
        <div>
          <div class="hero-mini-label">المدفوعات / العمولات</div>
          <div class="hero-mini-val">${formatMoney(fin.totalIncome)}</div>
        </div>
        <div>
          <div class="hero-mini-label">المصروفات</div>
          <div class="hero-mini-val">${formatMoney(fin.totalExpenses)}</div>
        </div>
      </div>
    </div>

    <div class="global-search-card">
      <div class="global-search-title">🔎 بحث سريع (اسم الزبون / رقم القطعة / مكان القطعة / لوحة سيارة)</div>
      <input type="search" class="input" placeholder="اكتب اسم الزبون أو رقم القطعة مثل 145/22 أو المنطقة..." value="${escapeHTML(globalSearchQuery)}" oninput="onGlobalSearchInput(this.value)" />
      <div id="global-search-results" class="global-search-results">${buildGlobalSearchResultsHtml(globalSearchQuery)}</div>
    </div>

    ${!isStandaloneInstalled() ? `
      <div class="install-banner">
        <div>
          <strong style="font-size:0.84rem;">📲 ثبّت التطبيق على شاشة موبايلك</strong>
          <div style="font-size:0.72rem;">يشتغل أوفلاين ويحفظ كل بياناتك</div>
        </div>
        <button class="btn btn-sm btn-gold" onclick="triggerInstallApp()">تثبيت الآن</button>
      </div>
    ` : ''}

    ${alerts.total > 0 ? `
      <div class="alert-banner ${alerts.rentAlerts.some((x) => x.days < 0) ? 'danger' : ''}">
        <div class="alert-banner-top">
          <strong style="font-size:0.85rem;">🔔 تنبيهات: ${alerts.rentAlerts.length} إيجار • ${alerts.todayVisits.length} معاينة</strong>
          <button class="btn btn-sm btn-secondary" onclick="openNotificationsModal()">عرض الكل</button>
        </div>
        <div style="font-size:0.75rem;">اضغط للمتابعة وإرسال تذكير واتساب</div>
      </div>
    ` : ''}

    <div class="stats-grid">
      <div class="stat-card" onclick="switchView('properties')" style="cursor:pointer;">
        <div class="stat-label">العقارات المتاحة</div>
        <div class="stat-value">${availCount}</div>
        <div class="stat-sub">من أصل ${state.properties.length} عقار</div>
      </div>
      <div class="stat-card" onclick="switchView('clients')" style="cursor:pointer;">
        <div class="stat-label">العملاء والطلبات</div>
        <div class="stat-value">${state.clients.length}</div>
        <div class="stat-sub">${activeContracts} عقد نشط</div>
      </div>
    </div>

    <div class="section-header">
      <h2 class="section-title">إجراءات سريعة</h2>
    </div>
    <div class="quick-actions">
      <button class="action-tile" onclick="openPropertyModal()">
        <span class="action-icon bg-navy">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>
        </span>
        <span>+ إضافة عقار</span>
      </button>
      <button class="action-tile" onclick="openClientModal()">
        <span class="action-icon bg-gold">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
        </span>
        <span>+ طلب عميل</span>
      </button>
      <button class="action-tile" onclick="openVisitModal()">
        <span class="action-icon bg-green">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        </span>
        <span>جدولة معاينة</span>
      </button>
      <button class="action-tile" onclick="openContractModal()">
        <span class="action-icon bg-navy">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </span>
        <span>عقد جديد</span>
      </button>
      <button class="action-tile" onclick="financeSubTab='payments'; openPaymentModal()">
        <span class="action-icon bg-gold">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
        </span>
        <span>المدفوعات (وصل قبض)</span>
      </button>
      <button class="action-tile" onclick="financeSubTab='expenses'; openExpenseModal()">
        <span class="action-icon bg-red">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        </span>
        <span>تسجيل مصروفات</span>
      </button>
      <button class="action-tile full-span" style="justify-content:center; border-color:#bae6fd; background:#f0f9ff;" onclick="contractsSubTab='cars'; openCarContractModal()">
        <span class="action-icon" style="background:#e0f2fe; color:#0369a1;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>
        </span>
        <span style="color:#0c4a6e;">+ عقد بيع سيارة جديد (مع طباعة تلقائية)</span>
      </button>
    </div>

    <div class="section-header">
      <h2 class="section-title">أحدث العقارات المتاحة</h2>
      <button class="btn btn-sm btn-secondary" onclick="switchView('properties')">عرض الكل</button>
    </div>
    ${state.properties.filter((p) => p.status === 'متاح').slice(0, 2).map((p) => renderPropertyCardHtml(p)).join('') || '<div class="empty-state">لا توجد عقارات متاحة حالياً.</div>'}
  `;
}

/* ==========================================================================
   2. PROPERTIES VIEW
   ========================================================================== */
function statusBadgeClass(st) {
  if (st === 'متاح') return 'badge-success';
  if (st === 'محجوز') return 'badge-warning';
  return 'badge-danger';
}

function renderPropertyCardHtml(p) {
  const placeholderSvg = `<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`;
  const matches = state.clients.filter((cl) => getMatchingPropertiesForClient(cl).some((mp) => mp.id === p.id)).length;
  return `
    <div class="prop-card">
      <div class="prop-photo-wrap">
        ${p.photo ? `<img src="${p.photo}" alt="${escapeHTML(p.title)}" />` : placeholderSvg}
        <div class="prop-badges-top">
          <div style="display:flex; gap:5px;">
            <span class="badge ${p.purpose === 'بيع' ? 'badge-solid-navy' : 'badge-solid-gold'}">${escapeHTML(p.purpose)}</span>
            <span class="badge ${statusBadgeClass(p.status)}">${escapeHTML(p.status)}</span>
          </div>
          <span class="badge" style="background:rgba(15,41,66,0.75); color:#fff;">${escapeHTML(p.code || '')}</span>
        </div>
        <div class="prop-price-tag">${formatMoney(p.price)}${p.purpose === 'إيجار' ? ' / شهرياً' : ''}</div>
      </div>
      <div class="prop-body">
        <h3 class="item-title">${escapeHTML(p.title)}</h3>
        <div class="item-meta">📍 ${escapeHTML(p.district || '')}${p.address ? ` • ${escapeHTML(p.address)}` : ''}</div>
        <div class="prop-specs">
          <span class="spec-pill">${escapeHTML(p.type)}</span>
          ${p.plotNo ? `<span class="spec-pill" style="background:var(--gold-soft); color:var(--gold-text); border-color:#e6c46e;">قطعة: ${escapeHTML(p.plotNo)}</span>` : ''}
          <span class="spec-pill">${p.area || 0} م²</span>
          ${p.rooms > 0 ? `<span class="spec-pill">${p.rooms} غرف</span>` : ''}
          ${p.floors > 0 ? `<span class="spec-pill">${p.floors} طابق</span>` : ''}
          ${p.ownerName ? `<span class="spec-pill">المالك: ${escapeHTML(p.ownerName)}</span>` : ''}
        </div>
        <div class="item-actions">
          <button class="btn btn-sm btn-whatsapp" onclick="sharePropertyWhatsApp('${p.id}')">مشاركة واتساب</button>
          <button class="btn btn-sm btn-gold" onclick="openPropertyCardDoc('${p.id}')">بطاقة / طباعة</button>
          ${matches > 0 ? `<button class="btn btn-sm btn-primary" onclick="openPropertyMatchesModal('${p.id}')">عملاء مطابقون (${matches})</button>` : ''}
          <button class="btn btn-sm btn-secondary" onclick="openPropertyModal('${p.id}')">تعديل</button>
          <button class="btn btn-sm btn-danger" onclick="deleteProperty('${p.id}')">حذف</button>
        </div>
      </div>
    </div>
  `;
}

function renderPropertiesView() {
  const q = propSearch.trim().toLowerCase();
  const filtered = state.properties.filter((p) => {
    const mSearch = !q || (p.title || '').toLowerCase().includes(q) || (p.district || '').toLowerCase().includes(q) || (p.plotNo || '').toLowerCase().includes(q) || (p.address || '').toLowerCase().includes(q) || (p.code || '').toLowerCase().includes(q) || (p.ownerName || '').toLowerCase().includes(q);
    const mPur = propPurposeFilter === 'all' || p.purpose === propPurposeFilter;
    const mSt = propStatusFilter === 'all' || p.status === propStatusFilter;
    return mSearch && mPur && mSt;
  });

  document.getElementById('view-properties').innerHTML = `
    <div class="section-header" style="margin-top:0;">
      <h2 class="section-title">سجل العقارات (${state.properties.length})</h2>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-sm btn-secondary" onclick="exportPropertiesCSV()">Excel</button>
        <button class="btn btn-sm btn-primary" onclick="openPropertyModal()">+ عقار جديد</button>
      </div>
    </div>
    <div class="toolbar">
      <input type="search" class="input" placeholder="ابحث بالمنطقة، النوع، الكود أو المالك..." value="${escapeHTML(propSearch)}" oninput="propSearch=this.value; renderPropertiesView()" />
      <select class="select" style="max-width:110px;" onchange="propStatusFilter=this.value; renderPropertiesView()">
        <option value="all" ${propStatusFilter === 'all' ? 'selected' : ''}>كل الحالات</option>
        <option value="متاح" ${propStatusFilter === 'متاح' ? 'selected' : ''}>متاح</option>
        <option value="محجوز" ${propStatusFilter === 'محجوز' ? 'selected' : ''}>محجوز</option>
        <option value="مباع" ${propStatusFilter === 'مباع' ? 'selected' : ''}>مباع</option>
        <option value="مؤجّر" ${propStatusFilter === 'مؤجّر' ? 'selected' : ''}>مؤجّر</option>
      </select>
    </div>
    <div class="chip-row">
      <button class="chip ${propPurposeFilter === 'all' ? 'active' : ''}" onclick="propPurposeFilter='all'; renderPropertiesView()">الكل (${state.properties.length})</button>
      <button class="chip ${propPurposeFilter === 'بيع' ? 'active' : ''}" onclick="propPurposeFilter='بيع'; renderPropertiesView()">للبيع (${state.properties.filter((p) => p.purpose === 'بيع').length})</button>
      <button class="chip ${propPurposeFilter === 'إيجار' ? 'active' : ''}" onclick="propPurposeFilter='إيجار'; renderPropertiesView()">للإيجار (${state.properties.filter((p) => p.purpose === 'إيجار').length})</button>
    </div>
    ${filtered.length === 0 ? '<div class="empty-state">لا توجد عقارات مطابقة للبحث.</div>' : filtered.map((p) => renderPropertyCardHtml(p)).join('')}
  `;
}

let tempPropertyPhoto = null;
async function handlePropertyPhotoInput(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    tempPropertyPhoto = await compressImageToDataUrl(file, 640, 0.78);
    const prev = document.getElementById('prop-photo-preview');
    if (prev) prev.innerHTML = `<img src="${tempPropertyPhoto}" alt="صورة العقار" />`;
    showToast('تم تحميل صورة العقار', 'success');
  } catch { showToast('اختر صورة صالحة', 'error'); }
}

function openPropertyModal(propId = null) {
  const p = propId ? state.properties.find((x) => x.id === propId) : null;
  tempPropertyPhoto = p?.photo || '';
  const autoCode = `P-${101 + state.properties.length}`;

  openModal(
    p ? 'تعديل بيانات العقار' : 'إضافة عقار جديد',
    `
    <form onsubmit="savePropertyForm(event, '${propId || ''}')">
      <div class="form-group">
        <label class="form-label">صورة العقار (اختياري)</label>
        <div class="upload-box">
          <div id="prop-photo-preview" class="upload-preview">${p?.photo ? `<img src="${p.photo}" alt="" />` : '🏠'}</div>
          <div style="display:flex; flex-direction:column; gap:6px; flex:1;">
            <label class="btn btn-sm btn-secondary" style="cursor:pointer;">رفع صورة العقار<input type="file" accept="image/*" hidden onchange="handlePropertyPhotoInput(event)" /></label>
            ${p?.photo ? `<button type="button" class="btn btn-sm btn-danger" onclick="tempPropertyPhoto=''; document.getElementById('prop-photo-preview').innerHTML='🏠';">إزالة</button>` : ''}
          </div>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">عنوان العرض / وصف مختصر</label>
        <input required name="title" class="input" placeholder="مثال: بيت حديث طابقين — المنصور" value="${escapeHTML(p?.title || '')}" />
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">نوع العرض</label>
          <select name="purpose" class="select">
            <option value="بيع" ${p?.purpose === 'بيع' ? 'selected' : ''}>بيع</option>
            <option value="إيجار" ${p?.purpose === 'إيجار' ? 'selected' : ''}>إيجار</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">نوع العقار</label>
          <select name="type" class="select">
            ${['بيت', 'شقة', 'أرض', 'محل تجاري', 'عمارة', 'مزرعة'].map((t) => `<option value="${t}" ${p?.type === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">المنطقة</label><input required name="district" class="input" placeholder="المنصور / الكرادة..." value="${escapeHTML(p?.district || '')}" /></div>
        <div class="form-group"><label class="form-label">العنوان التفصيلي</label><input name="address" class="input" placeholder="قرب / شارع..." value="${escapeHTML(p?.address || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">السعر (د.ع)</label><input required type="number" min="0" name="price" class="input" value="${p?.price ?? ''}" /></div>
        <div class="form-group"><label class="form-label">المساحة (م²)</label><input type="number" min="0" name="area" class="input" value="${p?.area ?? ''}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">عدد الغرف</label><input type="number" min="0" name="rooms" class="input" value="${p?.rooms ?? 0}" /></div>
        <div class="form-group"><label class="form-label">عدد الطوابق</label><input type="number" min="0" name="floors" class="input" value="${p?.floors ?? 1}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">اسم المالك</label><input name="ownerName" class="input" placeholder="اسم صاحب العقار" value="${escapeHTML(p?.ownerName || '')}" /></div>
        <div class="form-group"><label class="form-label">هاتف المالك</label><input type="tel" name="ownerPhone" class="input" placeholder="0770xxxxxxx" value="${escapeHTML(p?.ownerPhone || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">الحالة</label>
          <select name="status" class="select">
            ${['متاح', 'محجوز', 'مباع', 'مؤجّر'].map((s) => `<option value="${s}" ${p?.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label class="form-label">كود العقار</label><input name="code" class="input" value="${escapeHTML(p?.code || autoCode)}" /></div>
      </div>
      <div class="form-group"><label class="form-label">رقم القطعة / المقاطعة</label><input name="plotNo" class="input" placeholder="مثال: 145/22" value="${escapeHTML(p?.plotNo || '')}" /></div>
      <div class="form-group"><label class="form-label">ملاحظات ومواصفات</label><textarea name="notes" class="input" rows="2">${escapeHTML(p?.notes || '')}</textarea></div>
      <button type="submit" class="btn btn-primary btn-block">${p ? 'حفظ التعديلات' : 'إضافة العقار'}</button>
    </form>
    `
  );
}

function savePropertyForm(e, propId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const existing = propId ? state.properties.find((x) => x.id === propId) : null;
  const data = {
    ...(existing || {}),
    id: propId || uid('pr'),
    code: fd.get('code').trim(),
    plotNo: (fd.get('plotNo') || '').trim(),
    title: fd.get('title').trim(),
    purpose: fd.get('purpose'),
    type: fd.get('type'),
    district: fd.get('district').trim(),
    address: fd.get('address').trim(),
    price: Number(fd.get('price')) || 0,
    area: Number(fd.get('area')) || 0,
    rooms: Number(fd.get('rooms')) || 0,
    floors: Number(fd.get('floors')) || 0,
    ownerName: fd.get('ownerName').trim(),
    ownerPhone: fd.get('ownerPhone').trim(),
    status: fd.get('status'),
    photo: tempPropertyPhoto !== null ? tempPropertyPhoto : (existing?.photo || ''),
    notes: fd.get('notes').trim(),
    createdAt: existing?.createdAt || todayISO()
  };
  if (propId) {
    const idx = state.properties.findIndex((x) => x.id === propId);
    if (idx !== -1) state.properties[idx] = data;
    showToast('تم تحديث بيانات العقار', 'success');
  } else {
    state.properties.unshift(data);
    pushNotification('إضافة عقار جديد', `${data.title} — ${formatMoney(data.price)}`);
    showToast('تم إضافة العقار بنجاح', 'success');
  }
  saveState();
  closeModal();
  renderCurrentView();
}

function deleteProperty(id) {
  if (!confirm('حذف هذا العقار نهائياً؟')) return;
  state.properties = state.properties.filter((p) => p.id !== id);
  saveState();
  showToast('تم حذف العقار');
  renderCurrentView();
}

function buildPropertyShareText(p) {
  return `عرض عقاري من ${state.settings.officeName}\n━━━━━━━━━━━━━━━━\n🏠 ${p.title}\n• النوع: ${p.type} (${p.purpose})\n• الكود: ${p.code || '-'}${p.plotNo ? ` | رقم القطعة: ${p.plotNo}` : ''}\n• المنطقة: ${p.district}${p.address ? ' - ' + p.address : ''}\n• المساحة: ${p.area || 0} م²\n${p.rooms > 0 ? `• الغرف: ${p.rooms} | الطوابق: ${p.floors || 1}\n` : ''}• السعر: ${formatMoney(p.price)}${p.purpose === 'إيجار' ? ' شهرياً' : ''}\n${p.notes ? `• التفاصيل: ${p.notes}\n` : ''}━━━━━━━━━━━━━━━━\nللاستفسار والمعاينة: ${state.settings.officeName} (${getOfficeContactLine()})`;
}

function sharePropertyWhatsApp(propId, targetPhone = '') {
  const p = state.properties.find((x) => x.id === propId);
  if (!p) return;
  const txt = buildPropertyShareText(p);
  if (targetPhone) openWhatsApp(targetPhone, txt);
  else window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
}

function openPropertyCardDoc(propId) {
  const p = state.properties.find((x) => x.id === propId);
  if (!p) return;
  openModal(
    'بطاقة تفاصيل العقار',
    `
    <div class="official-doc">
      <div class="doc-header">
        <div class="doc-brand">
          <div class="doc-logo">${getOfficeLogoHtml(24)}</div>
          <div>
            <div style="font-weight:800; color:var(--primary-dark);">${escapeHTML(state.settings.officeName)}</div>
            <div style="font-size:0.72rem; color:var(--text-muted);">${escapeHTML(getOfficeContactLine())} • كود: ${escapeHTML(p.code || '-')}${p.plotNo ? ` • قطعة: ${escapeHTML(p.plotNo)}` : ''}</div>
          </div>
        </div>
        <span class="doc-badge">${escapeHTML(p.purpose)} • ${escapeHTML(p.status)}</span>
      </div>
      ${p.photo ? `<img src="${p.photo}" alt="" style="width:100%; height:190px; object-fit:cover; border-radius:10px; margin-bottom:10px;" />` : ''}
      <div class="doc-amount">
        <strong style="font-size:0.9rem;">${escapeHTML(p.title)}</strong>
        <strong style="font-size:1.1rem; color:var(--primary);">${formatMoney(p.price)}</strong>
      </div>
      <div class="doc-grid">
        <div class="doc-field"><div class="doc-field-label">النوع</div><div class="doc-field-val">${escapeHTML(p.type)}</div></div>
        <div class="doc-field"><div class="doc-field-label">المساحة</div><div class="doc-field-val">${p.area || 0} م²</div></div>
        <div class="doc-field"><div class="doc-field-label">المنطقة</div><div class="doc-field-val">${escapeHTML(p.district || '-')}</div></div>
        <div class="doc-field"><div class="doc-field-label">الغرف / الطوابق</div><div class="doc-field-val">${p.rooms || 0} / ${p.floors || 0}</div></div>
        <div class="doc-field full"><div class="doc-field-label">العنوان</div><div class="doc-field-val">${escapeHTML(p.address || '-')}</div></div>
        <div class="doc-field"><div class="doc-field-label">المالك</div><div class="doc-field-val">${escapeHTML(p.ownerName || '-')}</div></div>
        <div class="doc-field"><div class="doc-field-label">هاتف المالك</div><div class="doc-field-val">${escapeHTML(p.ownerPhone || '-')}</div></div>
        ${p.notes ? `<div class="doc-field full"><div class="doc-field-label">ملاحظات</div><div class="doc-field-val">${escapeHTML(p.notes)}</div></div>` : ''}
      </div>
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;" class="no-print">
      <button class="btn btn-primary" onclick="window.print()">طباعة البطاقة</button>
      <button class="btn btn-whatsapp" onclick="sharePropertyWhatsApp('${p.id}')">مشاركة واتساب</button>
    </div>
    `
  );
}

function openPropertyMatchesModal(propId) {
  const p = state.properties.find((x) => x.id === propId);
  if (!p) return;
  const matched = state.clients.filter((cl) => getMatchingPropertiesForClient(cl).some((mp) => mp.id === p.id));
  openModal(
    `عملاء مناسبون لعقار: ${p.title}`,
    matched.length === 0 ? '<div class="empty-state">لا يوجد عملاء مطابقون حالياً.</div>' : matched.map((cl) => `
      <div class="item-card">
        <div class="item-title">${escapeHTML(cl.name)}</div>
        <div class="item-meta">${escapeHTML(cl.phone)} • ميزانية حتى: ${formatMoney(cl.maxBudget)}</div>
        <div class="item-actions" style="margin-top:6px;">
          <button class="btn btn-sm btn-whatsapp" onclick="sharePropertyWhatsApp('${p.id}', '${escapeHTML(cl.phone)}')">إرسال العقار للعميل</button>
        </div>
      </div>
    `).join('')
  );
}

function exportPropertiesCSV() {
  const headers = ['الكود', 'رقم القطعة', 'العنوان', 'الغرض', 'النوع', 'المنطقة', 'المساحة م2', 'السعر د.ع', 'الحالة', 'المالك', 'الهاتف'];
  const rows = state.properties.map((p) => [p.code, p.plotNo || '', p.title, p.purpose, p.type, p.district, p.area, p.price, p.status, p.ownerName, p.ownerPhone]);
  const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = `mustafa-properties-${todayISO()}.csv`;
  a.click();
  showToast('تم تصدير سجل العقارات (Excel/CSV)', 'success');
}

/* ==========================================================================
   3. CLIENTS & SMART MATCHING VIEW
   ========================================================================== */
function renderClientsView() {
  const q = clientSearch.trim().toLowerCase();
  const filtered = state.clients.filter((c) => {
    const mSearch = !q || (c.name || '').toLowerCase().includes(q) || (c.phone || '').includes(q) || (c.preferredDistrict || '').toLowerCase().includes(q);
    const mRole = clientRoleFilter === 'all' || c.role === clientRoleFilter;
    return mSearch && mRole;
  });

  document.getElementById('view-clients').innerHTML = `
    <div class="section-header" style="margin-top:0;">
      <h2 class="section-title">العملاء والطلبات (${state.clients.length})</h2>
      <button class="btn btn-sm btn-primary" onclick="openClientModal()">+ عميل جديد</button>
    </div>
    <div class="toolbar">
      <input type="search" class="input" placeholder="ابحث بالاسم، الهاتف أو المنطقة..." value="${escapeHTML(clientSearch)}" oninput="clientSearch=this.value; renderClientsView()" />
    </div>
    <div class="chip-row">
      <button class="chip ${clientRoleFilter === 'all' ? 'active' : ''}" onclick="clientRoleFilter='all'; renderClientsView()">الكل</button>
      <button class="chip ${clientRoleFilter === 'شراء' ? 'active' : ''}" onclick="clientRoleFilter='شراء'; renderClientsView()">يبحث عن شراء</button>
      <button class="chip ${clientRoleFilter === 'إيجار' ? 'active' : ''}" onclick="clientRoleFilter='إيجار'; renderClientsView()">يبحث عن إيجار</button>
      <button class="chip ${clientRoleFilter === 'مالك' ? 'active' : ''}" onclick="clientRoleFilter='مالك'; renderClientsView()">مالك عقار</button>
    </div>
    ${filtered.length === 0 ? '<div class="empty-state">لا يوجد عملاء مطابقون.</div>' : filtered.map((cl) => {
      const matches = getMatchingPropertiesForClient(cl);
      return `
        <div class="item-card">
          <div class="item-top">
            <div>
              <h3 class="item-title">${escapeHTML(cl.name)}</h3>
              <div class="item-meta">${escapeHTML(cl.phone)}${cl.preferredDistrict ? ` • المنطقة: ${escapeHTML(cl.preferredDistrict)}` : ''}${cl.preferredType && cl.preferredType !== 'الكل' ? ` • ${escapeHTML(cl.preferredType)}` : ''}</div>
            </div>
            <span class="badge ${cl.role === 'شراء' ? 'badge-navy' : cl.role === 'إيجار' ? 'badge-gold' : 'badge-muted'}">${escapeHTML(cl.role)}</span>
          </div>
          ${cl.maxBudget || cl.minArea ? `
            <div class="item-stats">
              <div><div class="mini-stat-label">الميزانية حتى</div><div class="mini-stat-val">${cl.maxBudget ? formatMoney(cl.maxBudget) : '-'}</div></div>
              <div><div class="mini-stat-label">المساحة من</div><div class="mini-stat-val">${cl.minArea ? `${cl.minArea} م²` : '-'}</div></div>
              <div><div class="mini-stat-label">المطابق</div><div class="mini-stat-val" style="color:var(--success)">${matches.length} عقار</div></div>
            </div>
          ` : ''}
          ${cl.notes ? `<div class="item-meta" style="margin-bottom:8px;">${escapeHTML(cl.notes)}</div>` : ''}
          <div class="item-actions">
            <button class="btn btn-sm btn-gold" onclick="openClientMatchesModal('${cl.id}')">العقارات المطابقة (${matches.length})</button>
            <button class="btn btn-sm btn-whatsapp" onclick="sendClientOffersWhatsApp('${cl.id}')">تذكير بالعروض (واتساب)</button>
            <button class="btn btn-sm btn-secondary" onclick="openClientModal('${cl.id}')">تعديل</button>
            <button class="btn btn-sm btn-danger" onclick="deleteClient('${cl.id}')">حذف</button>
          </div>
        </div>
      `;
    }).join('')}
  `;
}

function openClientModal(clientId = null) {
  const c = clientId ? state.clients.find((x) => x.id === clientId) : null;
  openModal(
    c ? 'تعديل بيانات العميل' : 'إضافة عميل / طلب جديد',
    `
    <form onsubmit="saveClientForm(event, '${clientId || ''}')">
      <div class="form-row">
        <div class="form-group"><label class="form-label">اسم العميل</label><input required name="name" class="input" value="${escapeHTML(c?.name || '')}" /></div>
        <div class="form-group"><label class="form-label">رقم الهاتف (واتساب)</label><input required type="tel" name="phone" class="input" placeholder="0770xxxxxxx" value="${escapeHTML(c?.phone || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">نوع الطلب</label>
          <select name="role" class="select">
            <option value="شراء" ${c?.role === 'شراء' ? 'selected' : ''}>يبحث عن شراء</option>
            <option value="إيجار" ${c?.role === 'إيجار' ? 'selected' : ''}>يبحث عن إيجار</option>
            <option value="مالك" ${c?.role === 'مالك' ? 'selected' : ''}>مالك عقار</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">نوع العقار المطلوب</label>
          <select name="preferredType" class="select">
            ${['الكل', 'بيت', 'شقة', 'أرض', 'محل تجاري', 'عمارة', 'مزرعة'].map((t) => `<option value="${t}" ${c?.preferredType === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">المنطقة المفضلة</label><input name="preferredDistrict" class="input" placeholder="اختياري..." value="${escapeHTML(c?.preferredDistrict || '')}" /></div>
        <div class="form-group"><label class="form-label">أقصى ميزانية (د.ع)</label><input type="number" min="0" name="maxBudget" class="input" value="${c?.maxBudget || ''}" /></div>
      </div>
      <div class="form-group"><label class="form-label">أقل مساحة مطلوبة (م²)</label><input type="number" min="0" name="minArea" class="input" value="${c?.minArea || ''}" /></div>
      <div class="form-group"><label class="form-label">ملاحظات</label><textarea name="notes" class="input" rows="2">${escapeHTML(c?.notes || '')}</textarea></div>
      <button type="submit" class="btn btn-primary btn-block">${c ? 'حفظ التعديلات' : 'إضافة العميل'}</button>
    </form>
    `
  );
}

function saveClientForm(e, clientId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = {
    id: clientId || uid('cl'),
    name: fd.get('name').trim(),
    phone: fd.get('phone').trim(),
    role: fd.get('role'),
    preferredType: fd.get('preferredType'),
    preferredDistrict: fd.get('preferredDistrict').trim(),
    maxBudget: Number(fd.get('maxBudget')) || 0,
    minArea: Number(fd.get('minArea')) || 0,
    notes: fd.get('notes').trim()
  };
  if (clientId) {
    const idx = state.clients.findIndex((x) => x.id === clientId);
    if (idx !== -1) state.clients[idx] = data;
    showToast('تم تحديث بيانات العميل', 'success');
  } else {
    state.clients.unshift(data);
    showToast('تم إضافة العميل بنجاح', 'success');
  }
  saveState();
  closeModal();
  renderCurrentView();
}

function deleteClient(id) {
  if (!confirm('حذف هذا العميل؟')) return;
  state.clients = state.clients.filter((c) => c.id !== id);
  saveState();
  renderCurrentView();
}

function openClientMatchesModal(clientId) {
  const cl = state.clients.find((x) => x.id === clientId);
  if (!cl) return;
  const matches = getMatchingPropertiesForClient(cl);
  openModal(
    `العقارات المطابقة لـ: ${cl.name}`,
    matches.length === 0 ? '<div class="empty-state">لا توجد عقارات متاحة تطابق طلب العميل حالياً.</div>' : matches.map((p) => `
      <div class="item-card">
        <div class="item-top">
          <div><div class="item-title">${escapeHTML(p.title)}</div><div class="item-meta">${escapeHTML(p.district)} • ${p.area} م²</div></div>
          <span class="badge badge-gold">${formatMoney(p.price)}</span>
        </div>
        <div class="item-actions">
          <button class="btn btn-sm btn-whatsapp" onclick="sharePropertyWhatsApp('${p.id}', '${escapeHTML(cl.phone)}')">إرسال عبر واتساب</button>
          <button class="btn btn-sm btn-secondary" onclick="openVisitModal('${p.id}', '${cl.id}')">جدولة معاينة</button>
        </div>
      </div>
    `).join('')
  );
}

/* ==========================================================================
   4. CONTRACTS, RENTALS & VISITS VIEW
   ========================================================================== */
function renderContractsView() {
  document.getElementById('view-contracts').innerHTML = `
    <div class="segmented">
      <button class="seg-btn ${contractsSubTab === 'contracts' ? 'active' : ''}" onclick="contractsSubTab='contracts'; renderContractsView()">عقود العقارات (${state.contracts.length})</button>
      <button class="seg-btn ${contractsSubTab === 'cars' ? 'active' : ''}" onclick="contractsSubTab='cars'; renderContractsView()">عقود السيارات (${(state.carContracts || []).length})</button>
      <button class="seg-btn ${contractsSubTab === 'visits' ? 'active' : ''}" onclick="contractsSubTab='visits'; renderContractsView()">المعاينات (${state.visits.length})</button>
    </div>
    <div id="contracts-sub"></div>
  `;
  const sub = document.getElementById('contracts-sub');
  if (contractsSubTab === 'contracts') {
    sub.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title">سجل العقود والإيجارات</h2>
        <button class="btn btn-sm btn-primary" onclick="openContractModal()">+ عقد جديد</button>
      </div>
      ${state.contracts.length === 0 ? '<div class="empty-state">لا توجد عقود مسجلة بعد.</div>' : state.contracts.map((ct) => {
        const pr = state.properties.find((x) => x.id === ct.propertyId);
        const cl = state.clients.find((x) => x.id === ct.clientId);
        const dLeft = ct.type === 'إيجار' && ct.nextDueDate ? daysBetweenISO(todayISO(), ct.nextDueDate) : null;
        return `
          <div class="item-card">
            <div class="item-top">
              <div>
                <h3 class="item-title">${escapeHTML(pr?.title || 'عقار')} • ${escapeHTML(ct.contractNo || '')}</h3>
                <div class="item-meta">العميل: ${escapeHTML(cl?.name || '-')} • من ${ct.startDate} إلى ${ct.endDate || '-'}</div>
              </div>
              <span class="badge ${ct.type === 'بيع' ? 'badge-navy' : 'badge-gold'}">${escapeHTML(ct.type)} • ${escapeHTML(ct.status)}</span>
            </div>
            <div class="item-stats">
              <div><div class="mini-stat-label">${ct.type === 'إيجار' ? 'الإيجار الشهري' : 'سعر البيع'}</div><div class="mini-stat-val">${formatMoney(ct.amount)}</div></div>
              <div><div class="mini-stat-label">العربون/التأمين</div><div class="mini-stat-val">${formatMoney(ct.deposit)}</div></div>
              <div><div class="mini-stat-label">الدلالية</div><div class="mini-stat-val" style="color:var(--gold-text)">${formatMoney(ct.commission)}</div></div>
            </div>
            ${dLeft !== null ? `<div class="item-meta" style="margin-bottom:8px; font-weight:700; color:${dLeft < 0 ? 'var(--danger)' : dLeft <= 5 ? 'var(--warning)' : 'var(--success)'};">📅 موعد الإيجار القادم: ${ct.nextDueDate} (${dLeft < 0 ? `متأخر ${Math.abs(dLeft)} يوم` : dLeft === 0 ? 'اليوم' : `بعد ${dLeft} يوم`})</div>` : ''}
            <div class="item-actions">
              <button class="btn btn-sm btn-primary" onclick="openContractDoc('${ct.id}')">طباعة العقد</button>
              ${ct.type === 'إيجار' && ct.status === 'نشط' ? `<button class="btn btn-sm btn-gold" onclick="markRentPaid('${ct.id}')">قبض إيجار الشهر</button>` : ''}
              <button class="btn btn-sm btn-whatsapp" onclick="sendRentReminderWhatsApp('${ct.id}')">واتساب</button>
              <button class="btn btn-sm btn-danger" onclick="deleteContract('${ct.id}')">حذف</button>
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else if (contractsSubTab === 'cars') {
    const cars = state.carContracts || [];
    sub.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title">عقود بيع السيارات</h2>
        <button class="btn btn-sm btn-primary" onclick="openCarContractModal()">+ عقد سيارة</button>
      </div>
      ${cars.length === 0 ? '<div class="empty-state">لا توجد عقود بيع سيارات مسجلة بعد.</div>' : cars.map((c) => {
        const rem = Math.max(0, (Number(c.totalPrice) || 0) - (Number(c.paidAmount) || 0));
        return `
          <div class="item-card">
            <div class="item-top">
              <div>
                <h3 class="item-title">🚗 ${escapeHTML(c.makeModel)} ${escapeHTML(c.year || '')} • ${escapeHTML(c.contractNo || '')}</h3>
                <div class="item-meta">لوحة: <strong>${escapeHTML(c.plateNo || '-')}</strong> • اللون: ${escapeHTML(c.color || '-')} • ${c.date}</div>
                <div class="item-meta">البائع: ${escapeHTML(c.sellerName)} ← المشتري: ${escapeHTML(c.buyerName)}</div>
              </div>
              <span class="badge badge-car">بيع سيارة</span>
            </div>
            <div class="item-stats">
              <div><div class="mini-stat-label">السعر الكلي</div><div class="mini-stat-val">${formatMoney(c.totalPrice)}</div></div>
              <div><div class="mini-stat-label">الواصل / العربون</div><div class="mini-stat-val" style="color:var(--success)">${formatMoney(c.paidAmount)}</div></div>
              <div><div class="mini-stat-label">المتبقي</div><div class="mini-stat-val" style="color:${rem > 0 ? 'var(--danger)' : 'var(--success)'}">${formatMoney(rem)}</div></div>
            </div>
            <div class="item-actions">
              <button class="btn btn-sm btn-primary" onclick="openCarContractDoc('${c.id}', false)">طباعة العقد</button>
              <button class="btn btn-sm btn-whatsapp" onclick="sendCarContractWhatsApp('${c.id}', 'buyer')">واتساب المشتري</button>
              <button class="btn btn-sm btn-secondary" onclick="openCarContractModal('${c.id}')">تعديل</button>
              <button class="btn btn-sm btn-danger" onclick="deleteCarContract('${c.id}')">حذف</button>
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else {
    sub.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title">جدول المعاينات</h2>
        <button class="btn btn-sm btn-primary" onclick="openVisitModal()">+ معاينة جديدة</button>
      </div>
      ${state.visits.length === 0 ? '<div class="empty-state">لا توجد معاينات مجدولة.</div>' : state.visits.map((v) => {
        const pr = state.properties.find((x) => x.id === v.propertyId);
        const cl = state.clients.find((x) => x.id === v.clientId);
        return `
          <div class="item-card">
            <div class="item-top">
              <div>
                <h3 class="item-title">${escapeHTML(pr?.title || 'عقار')}</h3>
                <div class="item-meta">العميل: ${escapeHTML(cl?.name || '-')} • ${v.date} الساعة ${formatTime12h(v.time)}</div>
              </div>
              <span class="badge ${v.status === 'تمت' ? 'badge-success' : v.status === 'ملغاة' ? 'badge-danger' : 'badge-warning'}">${escapeHTML(v.status)}</span>
            </div>
            ${v.notes ? `<div class="item-meta" style="margin-bottom:6px;">${escapeHTML(v.notes)}</div>` : ''}
            <div class="item-actions">
              <button class="btn btn-sm btn-whatsapp" onclick="sendVisitWhatsApp('${v.id}')">تذكير العميل</button>
              ${v.status !== 'تمت' ? `<button class="btn btn-sm btn-primary" onclick="setVisitStatus('${v.id}', 'تمت')">تمت</button>` : ''}
              <button class="btn btn-sm btn-danger" onclick="deleteVisit('${v.id}')">حذف</button>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }
}

function openContractModal() {
  const pOpts = state.properties.map((p) => `<option value="${p.id}" data-price="${p.price}" data-purpose="${p.purpose}" data-district="${escapeHTML(p.district || '')}" data-plot="${escapeHTML(p.plotNo || '')}" data-owner="${escapeHTML(p.ownerName || '')}" data-ownerphone="${escapeHTML(p.ownerPhone || '')}">${escapeHTML(p.title)} (${escapeHTML(p.purpose)})</option>`).join('');
  const cOpts = state.clients.map((c) => `<option value="${c.id}" data-phone="${escapeHTML(c.phone || '')}">${escapeHTML(c.name)} (${escapeHTML(c.phone)})</option>`).join('');
  const autoNo = `C-${501 + state.contracts.length}`;
  openModal(
    'إنشاء عقد بيع / إيجار (نموذج المكتب الرسمي)',
    `
    <form onsubmit="saveContractForm(event)">
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم العقد</label><input required name="contractNo" class="input" value="${autoNo}" /></div>
        <div class="form-group"><label class="form-label">نوع العقد</label><select name="type" class="select"><option value="بيع">عقد بيع عقار</option><option value="إيجار">عقد إيجار</option></select></div>
      </div>
      <div class="form-group"><label class="form-label">العقار</label><select required name="propertyId" class="select" onchange="const o=this.options[this.selectedIndex]; if(o&&o.dataset.price){this.form.amount.value=o.dataset.price; this.form.mahalla.value=o.dataset.district||''; this.form.plotNo.value=o.dataset.plot||''; this.form.sellerName.value=o.dataset.owner||''; this.form.sellerPhone.value=o.dataset.ownerphone||'';}">${pOpts || '<option value="">أضف عقاراً أولاً</option>'}</select></div>
      <div class="form-group"><label class="form-label">العميل (المشتري / المستأجر)</label><select required name="clientId" class="select">${cOpts || '<option value="">أضف عميلاً أولاً</option>'}</select></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">اسم البائع / المؤجّر</label><input name="sellerName" class="input" placeholder="يُعبّأ من العقار تلقائياً" /></div>
        <div class="form-group"><label class="form-label">هاتف البائع / المؤجّر</label><input name="sellerPhone" class="input" placeholder="0770xxxxxxx" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم هوية البائع / المؤجّر</label><input name="sellerIdNo" class="input" placeholder="اختياري" /></div>
        <div class="form-group"><label class="form-label">عنوان البائع / المؤجّر</label><input name="sellerAddress" class="input" value="البصرة" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم هوية المشتري / المستأجر</label><input name="buyerIdNo" class="input" placeholder="اختياري" /></div>
        <div class="form-group"><label class="form-label">عنوان المشتري / المستأجر</label><input name="buyerAddress" class="input" value="البصرة" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">المدينة</label><input name="city" class="input" value="البصرة" /></div>
        <div class="form-group"><label class="form-label">المحلة / المنطقة</label><input name="mahalla" class="input" placeholder="مناوي لجم" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">الرقم والتسلسل (القطعة)</label><input name="plotNo" class="input" placeholder="145/22" /></div>
        <div class="form-group"><label class="form-label">مدة الإيجار (للإيجار)</label><input name="durationText" class="input" value="سنة واحدة" placeholder="ستة أشهر / سنة" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">تاريخ التحرير / البدء</label><input required type="date" name="startDate" class="input" value="${todayISO()}" /></div>
        <div class="form-group"><label class="form-label">تاريخ الانتهاء</label><input type="date" name="endDate" class="input" value="${addMonthsISO(todayISO(), 12)}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">بدل البيع / الإيجار الشهري (د.ع)</label><input required type="number" min="0" name="amount" class="input" /></div>
        <div class="form-group"><label class="form-label">المبلغ المستلم / العربون (د.ع)</label><input type="number" min="0" name="deposit" class="input" value="0" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">مبلغ الدلالية (د.ع)</label><input type="number" min="0" name="commission" class="input" value="0" /></div>
        <div class="form-group"><label class="form-label">تضمينات النكول (لعقد البيع)</label><input type="number" min="0" name="penaltyAmount" class="input" value="0" placeholder="د.ع" /></div>
      </div>
      <div class="form-group"><label class="form-label">تحديث حالة العقار</label><select name="newPropStatus" class="select"><option value="auto">تلقائي (مباع/مؤجّر)</option><option value="محجوز">محجوز</option><option value="keep">بدون تغيير</option></select></div>
      <div class="form-group"><label class="form-label">الملاحظات</label><textarea name="notes" class="input" rows="2"></textarea></div>
      <div class="form-group" style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="chk-add-comm" name="addCommissionPayment" checked />
        <label for="chk-add-comm" style="font-size:0.8rem; font-weight:700;">إصدار وصل قبض تلقائي لمبلغ الدلالية</label>
      </div>
      <button type="submit" class="btn btn-primary btn-block">حفظ وطباعة العقد الرسمي</button>
    </form>
    `
  );
}

function saveContractForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const prop = state.properties.find((p) => p.id === fd.get('propertyId'));
  const cl = state.clients.find((x) => x.id === fd.get('clientId'));
  const ct = {
    id: uid('ct'),
    contractNo: fd.get('contractNo').trim(),
    type: fd.get('type'),
    propertyId: fd.get('propertyId'),
    clientId: fd.get('clientId'),
    sellerName: fd.get('sellerName').trim() || prop?.ownerName || '',
    sellerPhone: fd.get('sellerPhone').trim() || prop?.ownerPhone || '',
    sellerIdNo: fd.get('sellerIdNo').trim(),
    sellerAddress: fd.get('sellerAddress').trim() || 'البصرة',
    buyerName: cl?.name || '',
    buyerPhone: cl?.phone || '',
    buyerIdNo: fd.get('buyerIdNo').trim(),
    buyerAddress: fd.get('buyerAddress').trim() || 'البصرة',
    city: fd.get('city').trim() || 'البصرة',
    mahalla: fd.get('mahalla').trim() || prop?.district || '',
    plotNo: fd.get('plotNo').trim() || prop?.plotNo || '',
    durationText: fd.get('durationText').trim() || 'سنة واحدة',
    penaltyAmount: Number(fd.get('penaltyAmount')) || 0,
    startDate: fd.get('startDate'),
    endDate: fd.get('endDate'),
    amount: Number(fd.get('amount')) || 0,
    deposit: Number(fd.get('deposit')) || 0,
    commission: Number(fd.get('commission')) || 0,
    nextDueDate: fd.get('type') === 'إيجار' ? addMonthsISO(fd.get('startDate'), 1) : '',
    status: 'نشط',
    notes: fd.get('notes').trim()
  };
  state.contracts.unshift(ct);

  const mode = fd.get('newPropStatus');
  if (prop && mode !== 'keep') {
    prop.status = mode === 'محجوز' ? 'محجوز' : (ct.type === 'بيع' ? 'مباع' : 'مؤجّر');
  }

  if (fd.get('addCommissionPayment') && ct.commission > 0) {
    state.payments.unshift({
      id: uid('pm'),
      receiptNo: String(1001 + state.payments.length),
      category: 'دلالية / عمولة',
      payerName: cl?.name || 'عميل',
      phone: cl?.phone || '',
      propertyId: ct.propertyId,
      amount: ct.commission,
      paymentMethod: 'نقدي',
      date: todayISO(),
      time: new Date().toTimeString().slice(0, 5),
      note: `عمولة عقد #${ct.contractNo} — ${prop?.title || ''}`
    });
  }

  pushNotification(`عقد ${ct.type} جديد`, `رقم ${ct.contractNo} • ${prop?.title || ''}`);
  saveState();
  closeModal();
  showToast('تم حفظ العقد الرسمي بنجاح', 'success');
  renderCurrentView();
  openContractDoc(ct.id);
  maybeAutoPrint();
}

function openContractDoc(contractId) {
  const ct = state.contracts.find((x) => x.id === contractId);
  if (!ct) return;
  const pr = state.properties.find((x) => x.id === ct.propertyId);
  const cl = state.clients.find((x) => x.id === ct.clientId);

  const sellerName = ct.sellerName || pr?.ownerName || '';
  const sellerPhone = ct.sellerPhone || pr?.ownerPhone || '';
  const buyerName = ct.buyerName || cl?.name || '';
  const buyerPhone = ct.buyerPhone || cl?.phone || '';
  const mahalla = ct.mahalla || pr?.district || '';
  const plotNo = ct.plotNo || pr?.plotNo || '';
  const city = ct.city || 'البصرة';
  const remaining = Math.max(0, (Number(ct.amount) || 0) - (Number(ct.deposit) || 0));
  const penaltyTxt = ct.penaltyAmount > 0 ? formatMoney(ct.penaltyAmount) : '....................';

  let docHtml = '';
  if (ct.type === 'إيجار') {
    docHtml = `
      <div class="paper-contract">
        ${getContractBrandBannerHtml(false)}
        <div class="pc-date-row">
          <span>التاريخ : <span class="pc-val-inline">${escapeHTML(ct.startDate || '')}</span></span>
          <span>رقم العقد: <span class="pc-val-inline">${escapeHTML(ct.contractNo || '')}</span></span>
        </div>
        <div class="pc-doc-pill">عقد إيجار</div>
        <div class="pc-parties-grid">
          <div class="pc-party-box">
            <div class="pc-party-head">المؤجّر</div>
            <div class="pc-line"><span class="pc-line-lbl">الاسم :</span><span class="pc-line-val">${escapeHTML(sellerName)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">رقم الهوية :</span><span class="pc-line-val">${escapeHTML(ct.sellerIdNo || '')}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">العنوان :</span><span class="pc-line-val">${escapeHTML(ct.sellerAddress || '')}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">النقال :</span><span class="pc-line-val">${escapeHTML(sellerPhone)}</span></div>
          </div>
          <div class="pc-party-box">
            <div class="pc-party-head">المستأجر</div>
            <div class="pc-line"><span class="pc-line-lbl">الاسم :</span><span class="pc-line-val">${escapeHTML(buyerName)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">رقم الهوية :</span><span class="pc-line-val">${escapeHTML(ct.buyerIdNo || '')}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">العنوان :</span><span class="pc-line-val">${escapeHTML(ct.buyerAddress || '')}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">النقال :</span><span class="pc-line-val">${escapeHTML(buyerPhone)}</span></div>
          </div>
        </div>
        <div class="pc-line" style="margin-bottom:8px;">
          <span class="pc-line-lbl">المدينة :</span><span class="pc-line-val">${escapeHTML(city)}</span>
          <span class="pc-line-lbl" style="margin-right:10px;">المحلة :</span><span class="pc-line-val">${escapeHTML(mahalla)}</span>
        </div>
        <div style="font-weight:900; margin-bottom:4px;">على ما يلي :</div>
        <div class="pc-clauses">
          <div class="pc-clause">
            <strong class="pc-num">أولاً :</strong>
            أجّر المؤجّر إلى المستأجر : <span class="pc-val-inline">${escapeHTML(pr?.type || 'المحل / الشقة / الغرفة')}</span> ، والموصوفة أعلاه للمدة من تاريخ :
            <span class="pc-val-inline">${escapeHTML(ct.startDate || '')}</span> إلى تاريخ : <span class="pc-val-inline">${escapeHTML(ct.endDate || '')}</span>
            <br/>ببدل إيجار شهري وقدره <span class="pc-val-inline">${formatMoney(ct.amount)}</span> شهرياً .
            <br/>على مدة: <span class="pc-val-inline">${escapeHTML(ct.durationText || 'سنة واحدة')}</span>
          </div>
          <div class="pc-clause">
            <strong class="pc-num">ثانياً :</strong>
            للمستأجر حق العمل في المأجور خلال مدة الإيجار وليس له الحق بتأجيره إلى الغير بدون موافقة المؤجّر التحريرية وتأييد ضريبة العقار المختصة وخلافه يكون العقد ملغياً .
          </div>
          <div class="pc-clause blue">
            <strong class="pc-num">ثالثاً :</strong>
            على المستأجر دفع بدل إيجار أو القسط المستحق في ميعاده أو خلال مدة أقصاها عشرة أيام من تاريخ استحقاقه .
          </div>
          <div class="pc-clause blue">
            <strong class="pc-num">رابعاً :</strong>
            أجور الماء والكهرباء على المستأجر
          </div>
          ${ct.notes ? `<div class="pc-clause"><strong class="pc-num">ملاحظات :</strong> ${escapeHTML(ct.notes)}</div>` : ''}
        </div>
        <div class="pc-highlight-center">
          <span class="pc-highlight-bar">ملاحظة: المكتب غير مسؤول عن ما يحدث بين الطرفين ولا يعرف كلاهما للآخر وبنسختين</span>
        </div>
        <div class="pc-footer-sigs">
          <div>توقيع المؤجّر<div class="pc-sig-sub">رقم هوية الأحوال المدنية</div><div class="pc-sig-space"></div></div>
          <div>توقيع وختم المكتب<div class="pc-sig-sub">${escapeHTML(state.settings.officeName)}</div><div class="pc-sig-space"></div></div>
          <div>توقيع المستأجر<div class="pc-sig-sub">رقم هوية الأحوال المدنية</div><div class="pc-sig-space"></div></div>
        </div>
      </div>
    `;
  } else {
    docHtml = `
      <div class="paper-contract">
        ${getContractBrandBannerHtml(false)}
        <div class="pc-date-row">
          <span>التاريخ : <span class="pc-val-inline">${escapeHTML(ct.startDate || '')}</span></span>
          <span>رقم العقد: <span class="pc-val-inline">${escapeHTML(ct.contractNo || '')}</span></span>
        </div>
        <div class="pc-parties-grid">
          <div class="pc-party-box">
            <div class="pc-party-head">الطرف الأول (البائع)</div>
            <div class="pc-line"><span class="pc-line-lbl">الاسم :</span><span class="pc-line-val">${escapeHTML(sellerName)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">رقم الهوية :</span><span class="pc-line-val">${escapeHTML(ct.sellerIdNo || '')}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">نقال :</span><span class="pc-line-val">${escapeHTML(sellerPhone)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">العنوان / المحافظة :</span><span class="pc-line-val">${escapeHTML(ct.sellerAddress || '')}</span></div>
          </div>
          <div class="pc-party-box">
            <div class="pc-party-head">الطرف الثاني (المشتري)</div>
            <div class="pc-line"><span class="pc-line-lbl">الاسم :</span><span class="pc-line-val">${escapeHTML(buyerName)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">رقم الهوية :</span><span class="pc-line-val">${escapeHTML(ct.buyerIdNo || '')}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">نقال :</span><span class="pc-line-val">${escapeHTML(buyerPhone)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">العنوان / المحافظة :</span><span class="pc-line-val">${escapeHTML(ct.buyerAddress || '')}</span></div>
          </div>
        </div>
        <div class="pc-watermark"><div style="font-size:2.4rem; font-weight:900; color:#0e7490;">بيتك علينا</div></div>
        <div class="pc-clauses">
          <div style="font-weight:900; margin-bottom:4px;">قد تم الاتفاق بين الطرفين على عقد هذه المقاولة بالشروط الآتية :</div>
          <div class="pc-clause">
            <strong class="pc-num">أولاً :</strong>
            يعترف الطرف الأول بأن قد باع للفريق الثاني العقار المفصل بما يلي :
            <div class="pc-line" style="margin-top:3px;">
              <span class="pc-line-lbl">نوع العقار :</span><span class="pc-line-val">${escapeHTML(pr?.type || '')}</span>
              <span class="pc-line-lbl">الرقم والتسلسل :</span><span class="pc-line-val">${escapeHTML(plotNo)}</span>
              <span class="pc-line-lbl">المساحة :</span><span class="pc-line-val">${pr?.area ? `${pr.area} م²` : ''}</span>
              <span class="pc-line-lbl">المحلة :</span><span class="pc-line-val">${escapeHTML(mahalla)}</span>
            </div>
          </div>
          <div class="pc-clause">
            <strong class="pc-num">ثانياً :</strong>
            <div class="pc-line"><span class="pc-line-lbl">إن بدل البيع المتفق عليه :</span><span class="pc-line-val">${formatMoney(ct.amount)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">المبلغ المستلم :</span><span class="pc-line-val">${formatMoney(ct.deposit)}</span></div>
            <div class="pc-line"><span class="pc-line-lbl">المبلغ المتبقي :</span><span class="pc-line-val">${formatMoney(remaining)}</span></div>
          </div>
          <div class="pc-clause">
            <strong class="pc-num">ثالثاً :</strong>
            إذا امتنع الطرف الأول عن إجراء التقرير أو نكل البيع بأية صورة كانت فإنه ملزم بإعادة العربون إلى الطرف الثاني وما عدا ذلك يتعهد بتأدية تضمينات إلى الفريق الثاني قدرها (<span class="pc-val-inline">${penaltyTxt}</span>) دون الحاجة إلى إنذار رسمي .
          </div>
          <div class="pc-clause">
            <strong class="pc-num">رابعاً :</strong>
            جميع الرسوم على المشتري والضريبة على البائع .
          </div>
          <div class="pc-clause">
            <strong class="pc-num">خامساً :</strong>
            يتعهد الطرفان بأن يدفع كل منهما دلالية قدرها (2%) إلى المكتب الذي توسط بعقد البيع بمجرد التوقيع على هذه المقالة وإذا نكل أحد الطرفين عن تنفيذ شروط هذا العقد يتعهد بتأدية ضعفي الدلالية المذكورة أعلاه كما وأنه في حالة وقوع التراضي بين الطرفين على إبطال هذا العقد فإنهما يكونان ملزمين بتأدية الدلالية مهما بلغت .
          </div>
          <div class="pc-clause">
            <strong class="pc-num">سادساً :</strong>
            إذا نكل أحد الطرفين فإنه ملزم بدفع مبلغ قدره (<span class="pc-val-inline">${penaltyTxt}</span>) .
          </div>
          <div class="pc-clause" style="font-weight:800;">
            وبناءً على حصول التراضي والإيجاب حرر هذا العقد في ${escapeHTML(city)} بتاريخ : <span class="pc-val-inline">${escapeHTML(ct.startDate || '')}</span>
          </div>
          <div><span class="pc-highlight-bar">الدلالية لا تسترجع لأي سبب كان</span></div>
          <div><span class="pc-highlight-bar">المكتب غير مسؤول عن ما يحدث بين الطرفين مجرد كتابة عقد فقط</span></div>
          <div style="margin-top:6px;">
            <strong style="color:#0f2942;">الملاحظات :</strong>
            <div class="pc-notes-lines">${escapeHTML(ct.notes || '')}</div>
            <div class="pc-notes-lines"></div>
          </div>
        </div>
        <div class="pc-footer-sigs">
          <div>الطرف الأول (البائع)<div class="pc-sig-space"></div></div>
          <div class="pc-sig-mid">( المكتب وسطاء وليس كفلاء )</div>
          <div>الطرف الثاني (المشتري)<div class="pc-sig-space"></div></div>
        </div>
      </div>
    `;
  }

  openModal(
    ct.type === 'إيجار' ? 'عقد إيجار رسمي (عقارات المصطفى)' : 'عقد بيع عقار رسمي (عقارات المصطفى)',
    `
    ${docHtml}
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;" class="no-print">
      <button class="btn btn-primary" onclick="window.print()">طباعة العقد (A4)</button>
      <button class="btn btn-whatsapp" onclick="sendRentReminderWhatsApp('${ct.id}')">إرسال واتساب</button>
    </div>
    `
  );
}

function markRentPaid(contractId) {
  const ct = state.contracts.find((x) => x.id === contractId);
  if (!ct) return;
  const cl = state.clients.find((x) => x.id === ct.clientId);
  const pr = state.properties.find((x) => x.id === ct.propertyId);
  const pm = {
    id: uid('pm'),
    receiptNo: String(1001 + state.payments.length),
    category: 'إيجار شهري',
    payerName: cl?.name || 'مستأجر',
    phone: cl?.phone || '',
    propertyId: ct.propertyId,
    amount: ct.amount,
    paymentMethod: 'نقدي',
    date: todayISO(),
    time: new Date().toTimeString().slice(0, 5),
    note: `إيجار شهري — ${pr?.title || ''} (${ct.nextDueDate})`
  };
  state.payments.unshift(pm);
  ct.nextDueDate = addMonthsISO(ct.nextDueDate || todayISO(), 1);
  saveState();
  showToast('تم تسجيل قبض الإيجار وإصدار الوصل', 'success');
  renderCurrentView();
  openPaymentVoucherModal(pm.id);
  maybeAutoPrint();
}

function sendRentReminderWhatsApp(contractId) {
  const ct = state.contracts.find((x) => x.id === contractId);
  if (!ct) return;
  const cl = state.clients.find((x) => x.id === ct.clientId);
  const pr = state.properties.find((x) => x.id === ct.propertyId);
  const msg = `السلام عليكم ${cl?.name || ''}،\nتحية من ${state.settings.officeName}.\nتذكير بخصوص عقد (${ct.type}) للعقار: ${pr?.title || ''}\n- المبلغ: ${formatMoney(ct.amount)}${ct.nextDueDate ? `\n- موعد الاستحقاق: ${ct.nextDueDate}` : ''}\nشكراً لتعاونكم.`;
  openWhatsApp(cl?.phone, msg);
}

function deleteContract(id) {
  if (!confirm('حذف هذا العقد؟')) return;
  state.contracts = state.contracts.filter((c) => c.id !== id);
  saveState();
  renderContractsView();
}


/* ==========================================================================
   CAR SALE CONTRACTS (عقود بيع السيارات + طباعة تلقائية)
   ========================================================================== */
function openCarContractModal(carId = null) {
  const c = carId ? (state.carContracts || []).find((x) => x.id === carId) : null;
  const autoNo = `CAR-${701 + (state.carContracts || []).length}`;
  openModal(
    c ? 'تعديل عقد بيع سيارة' : 'عقد بيع ابتدائي (سيارة — مكتب المصطفى)',
    `
    <form onsubmit="saveCarContractForm(event, '${carId || ''}')">
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم العقد</label><input required name="contractNo" class="input" value="${escapeHTML(c?.contractNo || autoNo)}" /></div>
        <div class="form-group"><label class="form-label">التاريخ</label><input required type="date" name="date" class="input" value="${escapeHTML(c?.date || todayISO())}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">الطراز / نوع السيارة</label><input required name="makeModel" class="input" placeholder="مثال: تويوتا كامري" value="${escapeHTML(c?.makeModel || '')}" /></div>
        <div class="form-group"><label class="form-label">الموديل (السنة)</label><input required name="year" class="input" placeholder="2022" value="${escapeHTML(c?.year || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم السيارة (اللوحة)</label><input required name="plateNo" class="input" placeholder="البصرة 12345" value="${escapeHTML(c?.plateNo || '')}" /></div>
        <div class="form-group">
          <label class="form-label">نوع التسجيل</label>
          <select name="plateType" class="select">
            <option value="خصوصي" ${(!c?.plateType || c?.plateType === 'خصوصي') ? 'selected' : ''}>خصوصي</option>
            <option value="أجرة" ${c?.plateType === 'أجرة' ? 'selected' : ''}>أجرة</option>
            <option value="حمل" ${c?.plateType === 'حمل' ? 'selected' : ''}>حمل</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">اللون</label><input name="color" class="input" placeholder="أبيض لؤلؤي" value="${escapeHTML(c?.color || '')}" /></div>
        <div class="form-group"><label class="form-label">العداد / الممشى</label><input name="mileage" class="input" placeholder="38,000 كم" value="${escapeHTML(c?.mileage || '')}" /></div>
      </div>
      <div class="form-group"><label class="form-label">رقم الشاصي (VIN)</label><input name="chassisNo" class="input" style="direction:ltr;" placeholder="اختياري..." value="${escapeHTML(c?.chassisNo || '')}" /></div>
      <hr style="border:none; border-top:1px dashed var(--border); margin:8px 0;" />
      <div class="item-meta" style="font-weight:800; color:#b91c1c; margin-bottom:6px;">الطرف الأول (البائع)</div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">الاسم</label><input required name="sellerName" class="input" value="${escapeHTML(c?.sellerName || '')}" /></div>
        <div class="form-group"><label class="form-label">المهنة</label><input name="sellerJob" class="input" value="${escapeHTML(c?.sellerJob || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم الهوية</label><input name="sellerIdNo" class="input" value="${escapeHTML(c?.sellerIdNo || '')}" /></div>
        <div class="form-group"><label class="form-label">رقم الهاتف</label><input type="tel" name="sellerPhone" class="input" placeholder="0770xxxxxxx" value="${escapeHTML(c?.sellerPhone || '')}" /></div>
      </div>
      <div class="form-group"><label class="form-label">السكن</label><input name="sellerAddress" class="input" value="${escapeHTML(c?.sellerAddress || 'البصرة')}" /></div>
      <hr style="border:none; border-top:1px dashed var(--border); margin:8px 0;" />
      <div class="item-meta" style="font-weight:800; color:#b91c1c; margin-bottom:6px;">الطرف الثاني (المشتري)</div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">الاسم</label><input required name="buyerName" class="input" value="${escapeHTML(c?.buyerName || '')}" /></div>
        <div class="form-group"><label class="form-label">المهنة</label><input name="buyerJob" class="input" value="${escapeHTML(c?.buyerJob || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم الهوية</label><input name="buyerIdNo" class="input" value="${escapeHTML(c?.buyerIdNo || '')}" /></div>
        <div class="form-group"><label class="form-label">رقم الهاتف (واتساب)</label><input type="tel" name="buyerPhone" class="input" placeholder="0780xxxxxxx" value="${escapeHTML(c?.buyerPhone || '')}" /></div>
      </div>
      <div class="form-group"><label class="form-label">السكن</label><input name="buyerAddress" class="input" value="${escapeHTML(c?.buyerAddress || 'البصرة')}" /></div>
      <hr style="border:none; border-top:1px dashed var(--border); margin:8px 0;" />
      <div class="form-row">
        <div class="form-group"><label class="form-label">بمبلغ قدره (السعر الكلي د.ع)</label><input required type="number" min="0" name="totalPrice" class="input" value="${c?.totalPrice ?? ''}" /></div>
        <div class="form-group"><label class="form-label">قبض البائع (الواصل د.ع)</label><input type="number" min="0" name="paidAmount" class="input" value="${c?.paidAmount ?? 0}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">الدلالية / العمولة (د.ع)</label><input type="number" min="0" name="commission" class="input" value="${c?.commission ?? 0}" /></div>
        <div class="form-group"><label class="form-label">الساعة</label><input type="time" name="time" class="input" value="${escapeHTML(c?.time || new Date().toTimeString().slice(0, 5))}" /></div>
      </div>
      <div class="form-group"><label class="form-label">الملاحظات</label><textarea name="notes" class="input" rows="2">${escapeHTML(c?.notes || '')}</textarea></div>
      ${!carId ? `
        <div class="form-group" style="display:flex; align-items:center; gap:8px;">
          <input type="checkbox" id="chk-car-comm" name="addCommissionPayment" checked />
          <label for="chk-car-comm" style="font-size:0.8rem; font-weight:700;">إصدار وصل قبض تلقائي لمبلغ الدلالية</label>
        </div>
      ` : ''}
      <div class="form-group" style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="chk-car-print" name="autoPrintNow" ${state.settings.autoPrint !== false ? 'checked' : ''} />
        <label for="chk-car-print" style="font-size:0.8rem; font-weight:700;">🖨 طباعة العقد تلقائياً بعد الحفظ</label>
      </div>
      <button type="submit" class="btn btn-primary btn-block">${c ? 'حفظ التعديلات وفتح العقد' : 'حفظ وطباعة عقد بيع السيارة'}</button>
    </form>
    `
  );
}

function saveCarContractForm(e, carId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  if (!state.carContracts) state.carContracts = [];
  const data = {
    id: carId || uid('car'),
    contractNo: fd.get('contractNo').trim(),
    date: fd.get('date'),
    time: fd.get('time') || new Date().toTimeString().slice(0, 5),
    makeModel: fd.get('makeModel').trim(),
    year: fd.get('year').trim(),
    color: fd.get('color').trim(),
    plateNo: fd.get('plateNo').trim(),
    plateType: fd.get('plateType') || 'خصوصي',
    chassisNo: fd.get('chassisNo').trim(),
    mileage: fd.get('mileage').trim(),
    sellerName: fd.get('sellerName').trim(),
    sellerJob: fd.get('sellerJob').trim(),
    sellerPhone: fd.get('sellerPhone').trim(),
    sellerIdNo: fd.get('sellerIdNo').trim(),
    sellerAddress: fd.get('sellerAddress').trim(),
    buyerName: fd.get('buyerName').trim(),
    buyerJob: fd.get('buyerJob').trim(),
    buyerPhone: fd.get('buyerPhone').trim(),
    buyerIdNo: fd.get('buyerIdNo').trim(),
    buyerAddress: fd.get('buyerAddress').trim(),
    totalPrice: Number(fd.get('totalPrice')) || 0,
    paidAmount: Number(fd.get('paidAmount')) || 0,
    commission: Number(fd.get('commission')) || 0,
    notes: fd.get('notes').trim()
  };

  if (carId) {
    const idx = state.carContracts.findIndex((x) => x.id === carId);
    if (idx !== -1) state.carContracts[idx] = data;
    showToast('تم تحديث عقد السيارة', 'success');
  } else {
    state.carContracts.unshift(data);
    if (fd.get('addCommissionPayment') && data.commission > 0) {
      state.payments.unshift({
        id: uid('pm'),
        receiptNo: String(1001 + state.payments.length),
        category: 'دلالية / عمولة سيارة',
        payerName: data.buyerName,
        phone: data.buyerPhone,
        propertyId: '',
        amount: data.commission,
        paymentMethod: 'نقدي',
        date: data.date,
        time: data.time,
        note: `عمولة بيع سيارة ${data.makeModel} ${data.year} (${data.plateNo})`
      });
    }
    pushNotification('عقد بيع سيارة جديد', `${data.makeModel} ${data.year} • ${data.plateNo}`);
    showToast('تم حفظ عقد بيع السيارة', 'success');
  }

  const doPrint = Boolean(fd.get('autoPrintNow'));
  saveState();
  contractsSubTab = 'cars';
  switchView('contracts');
  openCarContractDoc(data.id, doPrint);
}

function openCarContractDoc(carId, autoPrintNow = false) {
  const c = (state.carContracts || []).find((x) => x.id === carId);
  if (!c) return;
  const rem = Math.max(0, (Number(c.totalPrice) || 0) - (Number(c.paidAmount) || 0));
  const dayName = getArabicWeekday(c.date);

  openModal(
    'عقد بيع سيارة ابتدائي (مكتب المصطفى)',
    `
    <div class="paper-contract">
      ${getContractBrandBannerHtml(true)}
      <div class="pc-doc-pill">عقد بيع ابتدائي</div>
      <div class="pc-date-row">
        <span>التاريخ : <span class="pc-val-inline">${escapeHTML(c.date || '')}</span></span>
        <span>رقم العقد: <span class="pc-val-inline">${escapeHTML(c.contractNo || '')}</span></span>
      </div>
      <div class="pc-parties-grid">
        <div class="pc-party-box car-box">
          <div class="pc-party-head">الطرف الأول (البائع)</div>
          <div class="pc-line"><span class="pc-line-lbl">الاسم :</span><span class="pc-line-val">${escapeHTML(c.sellerName)}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">المهنة :</span><span class="pc-line-val">${escapeHTML(c.sellerJob || '')}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">رقم الهوية :</span><span class="pc-line-val">${escapeHTML(c.sellerIdNo || '')}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">رقم الهاتف :</span><span class="pc-line-val">${escapeHTML(c.sellerPhone || '')}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">السكن :</span><span class="pc-line-val">${escapeHTML(c.sellerAddress || '')}</span></div>
        </div>
        <div class="pc-party-box car-box">
          <div class="pc-party-head">الطرف الثاني (المشتري)</div>
          <div class="pc-line"><span class="pc-line-lbl">الاسم :</span><span class="pc-line-val">${escapeHTML(c.buyerName)}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">المهنة :</span><span class="pc-line-val">${escapeHTML(c.buyerJob || '')}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">رقم الهوية :</span><span class="pc-line-val">${escapeHTML(c.buyerIdNo || '')}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">رقم الهاتف :</span><span class="pc-line-val">${escapeHTML(c.buyerPhone || '')}</span></div>
          <div class="pc-line"><span class="pc-line-lbl">السكن :</span><span class="pc-line-val">${escapeHTML(c.buyerAddress || '')}</span></div>
        </div>
      </div>

      <div style="font-weight:900; color:#b91c1c; font-size:0.78rem; margin-bottom:4px;">اتفق الطرفان حسب ما يلي :-</div>
      <div class="pc-line">
        <span class="pc-line-lbl">باع الطرف الأول للطرف الثاني السيارة المرقمة :</span>
        <span class="pc-line-val">${escapeHTML(c.plateNo || '')}</span>
        <span class="pc-line-lbl">(${escapeHTML(c.plateType || 'خصوصي')})</span>
      </div>
      <div class="pc-line">
        <span class="pc-line-lbl">موديل :</span><span class="pc-line-val">${escapeHTML(c.year || '')}</span>
        <span class="pc-line-lbl">طراز :</span><span class="pc-line-val">${escapeHTML(c.makeModel || '')}</span>
        <span class="pc-line-lbl">اللون :</span><span class="pc-line-val">${escapeHTML(c.color || '')}</span>
      </div>
      <div class="pc-line"><span class="pc-line-lbl">رقم الشاصي :</span><span class="pc-line-val" style="direction:ltr; text-align:right;">${escapeHTML(c.chassisNo || '')}</span></div>
      <div class="pc-line"><span class="pc-line-lbl">بمبلغ قدره :</span><span class="pc-line-val">${formatMoney(c.totalPrice)}</span></div>
      <div class="pc-line"><span class="pc-line-lbl">وقد قبض البائع مبلغ قدره :</span><span class="pc-line-val">${formatMoney(c.paidAmount)}</span></div>
      <div class="pc-line"><span class="pc-line-lbl">والباقي قدره :</span><span class="pc-line-val">${formatMoney(rem)}</span></div>
      <div class="pc-line"><span class="pc-line-lbl">الملاحظات :</span><span class="pc-line-val">${escapeHTML(c.notes || '')}</span></div>

      <div style="font-weight:900; color:#0f2942; font-size:0.75rem; margin-top:6px;">عُقدت هذه الاتفاقية بين الطرفين حسبما يلي :</div>
      <div class="pc-terms-box">
        <ul>
          <li>باع الطرف الأول إلى الطرف الثاني السيارة المدرجة أوصافها أعلاه بالمبلغ المحرر وقبلها بعد الكشف والفحص وأصبح منذ الآن مسؤولاً عنها ولا يحق له النكول في الشراء وكذلك لا يحق للبائع بعد استلامه للثمن والموافقة على البيع وتوقيعه العقد النكول أو الرجوع في البيع .</li>
          <li>تسلم الطرف الثاني (المشتري) السيارة المذكورة تفاصيلها وتصرف بها وقبلها على كل عيب بعد الفحص والاطلاع وأصبح منذ الآن مسؤولاً عن دفع كل مبلغ يترتب على السيارة وتعهد بعدم بيعها أو إخراجها من حوزته ما لم يسدد تمام الدين المتبقي عليها وتسجيلها باسمه في المرور .</li>
          <li>يعتبر وصل استلام المعطى بالمبلغ باطلاً عند تحويل ملكية السيارة .</li>
          <li>لا يجوز لأي من الطرفين النكول عن أي بند من بنود هذا العقد ومن ينكل يدفع مبلغاً وقدره (<strong>20%</strong>) من قيمة السيارة والمشتري مسؤول عن دفع رسوم ضريبة الدولة إن وجدت .</li>
          <li>المكتب غير مسؤول والطرفان يعرف كل منهما الآخر وتم الاتفاق خارج المكتب .</li>
        </ul>
      </div>

      <div class="pc-date-row" style="margin-top:6px;">
        <span>حرر هذا العقد في البصرة بتاريخ : <span class="pc-val-inline">${escapeHTML(c.date || '')}</span></span>
        <span>اليوم : <span class="pc-val-inline">${escapeHTML(dayName)}</span></span>
        <span>الساعة : <span class="pc-val-inline">${formatTime12h(c.time)}</span></span>
      </div>
      <div class="pc-highlight-center">
        <span class="pc-highlight-bar">ملاحظة: المكتب غير مسؤول عن ما يحدث بين الطرفين ولا يعرف كلاهما للآخر وبنسختين</span>
      </div>
      <div class="pc-footer-sigs two">
        <div>توقيع البائع<div class="pc-sig-sub">وقبول الطرف الأول</div><div class="pc-sig-space"></div></div>
        <div>الطرف الثاني المشتري<div class="pc-sig-sub">عن قرار وقبول الطرف الثاني</div><div class="pc-sig-space"></div></div>
      </div>
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;" class="no-print">
      <button class="btn btn-primary" onclick="window.print()">طباعة العقد (A4)</button>
      <button class="btn btn-whatsapp" onclick="sendCarContractWhatsApp('${c.id}', 'buyer')">إرسال واتساب</button>
    </div>
    `
  );
  if (autoPrintNow) maybeAutoPrint(true);
}

function sendCarContractWhatsApp(carId, target = 'buyer') {
  const c = (state.carContracts || []).find((x) => x.id === carId);
  if (!c) return;
  const rem = Math.max(0, (Number(c.totalPrice) || 0) - (Number(c.paidAmount) || 0));
  const phone = target === 'seller' ? c.sellerPhone : c.buyerPhone;
  const msg = `عقد بيع سيارة - ${state.settings.officeName}\n(${getOfficeContactLine()})\nرقم العقد: ${c.contractNo} | التاريخ: ${c.date}\n━━━━━━━━━━━━━━━━\n🚗 ${c.makeModel} (${c.year || ''})\n• اللوحة: ${c.plateNo || '-'} | اللون: ${c.color || '-'}\n${c.chassisNo ? `• الشاصي: ${c.chassisNo}\n` : ''}• البائع: ${c.sellerName}\n• المشتري: ${c.buyerName}\n• السعر الكلي: ${formatMoney(c.totalPrice)}\n• الواصل: ${formatMoney(c.paidAmount)}\n• المتبقي: ${formatMoney(rem)}\n• الدلالية: ${formatMoney(c.commission)}`;
  openWhatsApp(phone, msg);
}

function deleteCarContract(id) {
  if (!confirm('حذف عقد بيع السيارة هذا؟')) return;
  state.carContracts = (state.carContracts || []).filter((x) => x.id !== id);
  saveState();
  renderContractsView();
}

function openVisitModal(prePropId = '', preClientId = '') {
  const pOpts = state.properties.map((p) => `<option value="${p.id}" ${p.id === prePropId ? 'selected' : ''}>${escapeHTML(p.title)}</option>`).join('');
  const cOpts = state.clients.map((c) => `<option value="${c.id}" ${c.id === preClientId ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('');
  openModal(
    'جدولة معاينة عقار',
    `
    <form onsubmit="saveVisitForm(event)">
      <div class="form-group"><label class="form-label">العقار</label><select required name="propertyId" class="select">${pOpts}</select></div>
      <div class="form-group"><label class="form-label">العميل</label><select required name="clientId" class="select">${cOpts}</select></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">التاريخ</label><input required type="date" name="date" class="input" value="${todayISO()}" /></div>
        <div class="form-group"><label class="form-label">الوقت</label><input required type="time" name="time" class="input" value="16:00" /></div>
      </div>
      <div class="form-group"><label class="form-label">ملاحظات</label><input name="notes" class="input" placeholder="مثال: اللقاء عند مدخل المنطقة" /></div>
      <button type="submit" class="btn btn-primary btn-block">حفظ موعد المعاينة</button>
    </form>
    `
  );
}

function saveVisitForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const v = {
    id: uid('v'),
    propertyId: fd.get('propertyId'),
    clientId: fd.get('clientId'),
    date: fd.get('date'),
    time: fd.get('time'),
    status: 'مجدولة',
    notes: fd.get('notes').trim()
  };
  state.visits.unshift(v);
  const pr = state.properties.find((x) => x.id === v.propertyId);
  pushNotification('موعد معاينة جديد', `${pr?.title || ''} — ${v.date} الساعة ${formatTime12h(v.time)}`);
  saveState();
  closeModal();
  showToast('تم جدولة المعاينة', 'success');
  contractsSubTab = 'visits';
  switchView('contracts');
}

function setVisitStatus(id, status) {
  const v = state.visits.find((x) => x.id === id);
  if (v) v.status = status;
  saveState();
  renderContractsView();
}

function deleteVisit(id) {
  if (!confirm('حذف موعد المعاينة؟')) return;
  state.visits = state.visits.filter((x) => x.id !== id);
  saveState();
  renderContractsView();
}

function sendVisitWhatsApp(visitId) {
  const v = state.visits.find((x) => x.id === visitId);
  if (!v) return;
  const pr = state.properties.find((x) => x.id === v.propertyId);
  const cl = state.clients.find((x) => x.id === v.clientId);
  const msg = `السلام عليكم ${cl?.name || ''}،\nتذكير بموعد معاينة العقار من ${state.settings.officeName}:\n🏠 ${pr?.title || ''}\n📍 ${pr?.district || ''}\n📅 التاريخ: ${v.date}\n⏰ الوقت: ${formatTime12h(v.time)}\nبانتظاركم!`;
  openWhatsApp(cl?.phone, msg);
}

/* ==========================================================================
   5. FINANCE: المدفوعات والعمولات + المصروفات (منفصلة)
   ========================================================================== */
function renderFinanceView() {
  const fin = getFinanceSummary();
  document.getElementById('view-finance').innerHTML = `
    <div class="card-hero">
      <div class="hero-label">صافي أرباح المكتب (المدفوعات والعمولات - المصروفات)</div>
      <div class="hero-value">${formatMoney(fin.netProfit)}</div>
      <div class="hero-row">
        <div><div class="hero-mini-label">المدفوعات (الوارد)</div><div class="hero-mini-val">${formatMoney(fin.totalIncome)}</div></div>
        <div><div class="hero-mini-label">المصروفات (الصادر)</div><div class="hero-mini-val">${formatMoney(fin.totalExpenses)}</div></div>
      </div>
    </div>

    <div class="segmented">
      <button class="seg-btn ${financeSubTab === 'payments' ? 'active' : ''}" onclick="financeSubTab='payments'; renderFinanceView()">المدفوعات والعمولات (${state.payments.length})</button>
      <button class="seg-btn ${financeSubTab === 'expenses' ? 'active' : ''}" onclick="financeSubTab='expenses'; renderFinanceView()">المصروفات (${state.expenses.length})</button>
    </div>

    <div id="finance-sub"></div>
  `;
  const sub = document.getElementById('finance-sub');
  if (financeSubTab === 'payments') {
    sub.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title">المدفوعات ووصولات القبض</h2>
        <button class="btn btn-sm btn-primary" onclick="openPaymentModal()">+ وصل قبض</button>
      </div>
      ${state.payments.length === 0 ? '<div class="empty-state">لا توجد مدفوعات مسجلة بعد.</div>' : state.payments.map((pm) => `
        <div class="list-row">
          <div>
            <div style="font-size:0.88rem; font-weight:800;">${escapeHTML(pm.payerName)}</div>
            <div class="item-meta">#${escapeHTML(pm.receiptNo || '-')} • ${escapeHTML(pm.category)} • ${pm.date}</div>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="badge badge-success">+ ${formatMoney(pm.amount)}</span>
            <button class="btn btn-sm btn-secondary" onclick="openPaymentVoucherModal('${pm.id}')">الوصل</button>
            <button class="btn btn-sm btn-danger" onclick="deletePayment('${pm.id}')">حذف</button>
          </div>
        </div>
      `).join('')}
    `;
  } else {
    sub.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <h2 class="section-title">المصروفات</h2>
        <button class="btn btn-sm btn-primary" onclick="openExpenseModal()">+ مصروف جديد</button>
      </div>
      ${state.expenses.length === 0 ? '<div class="empty-state">لا توجد مصروفات مسجلة.</div>' : state.expenses.map((ex) => `
        <div class="list-row">
          <div>
            <div style="font-size:0.88rem; font-weight:800;">${escapeHTML(ex.title)}</div>
            <div class="item-meta">#${escapeHTML(ex.voucherNo || '-')} • ${escapeHTML(ex.category)} • ${ex.date}</div>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="badge badge-danger">- ${formatMoney(ex.amount)}</span>
            <button class="btn btn-sm btn-secondary" onclick="openExpenseVoucherModal('${ex.id}')">الوصل</button>
            <button class="btn btn-sm btn-danger" onclick="deleteExpense('${ex.id}')">حذف</button>
          </div>
        </div>
      `).join('')}
    `;
  }
}

function openPaymentModal() {
  const pOpts = state.properties.map((p) => `<option value="${p.id}">${escapeHTML(p.title)}</option>`).join('');
  openModal(
    'إصدار وصل استلام / قبض',
    `
    <form onsubmit="savePaymentForm(event)">
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">النوع</label>
          <select name="category" class="select">
            <option value="دلالية / عمولة">دلالية / عمولة</option>
            <option value="عربون">عربون</option>
            <option value="إيجار شهري">إيجار شهري</option>
            <option value="دفعة عقد">دفعة عقد</option>
            <option value="أخرى">أخرى</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label">المبلغ (د.ع)</label><input required type="number" min="1" name="amount" class="input" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">اسم الدافع</label><input required name="payerName" class="input" placeholder="اسم العميل / المستأجر" /></div>
        <div class="form-group"><label class="form-label">رقم الهاتف (اختياري)</label><input type="tel" name="phone" class="input" placeholder="0770xxxxxxx" /></div>
      </div>
      <div class="form-group"><label class="form-label">العقار المرتبط (اختياري)</label><select name="propertyId" class="select"><option value="">-- بدون عقار محدد --</option>${pOpts}</select></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">طريقة الدفع</label><select name="paymentMethod" class="select"><option value="نقدي">نقدي</option><option value="زين كاش">زين كاش</option><option value="تحويل مصرفي">تحويل مصرفي</option></select></div>
        <div class="form-group"><label class="form-label">التاريخ</label><input required type="date" name="date" class="input" value="${todayISO()}" /></div>
      </div>
      <div class="form-group"><label class="form-label">البيان / ملاحظة</label><input required name="note" class="input" placeholder="مثال: عربون شراء بيت المنصور" /></div>
      <button type="submit" class="btn btn-primary btn-block">تأكيد وإصدار وصل القبض</button>
    </form>
    `
  );
}

function savePaymentForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const pm = {
    id: uid('pm'),
    receiptNo: String(1001 + state.payments.length),
    category: fd.get('category'),
    payerName: fd.get('payerName').trim(),
    phone: fd.get('phone').trim(),
    propertyId: fd.get('propertyId'),
    amount: Number(fd.get('amount')) || 0,
    paymentMethod: fd.get('paymentMethod'),
    date: fd.get('date'),
    time: new Date().toTimeString().slice(0, 5),
    note: fd.get('note').trim()
  };
  state.payments.unshift(pm);
  saveState();
  showToast('تم إصدار وصل القبض', 'success');
  renderCurrentView();
  openPaymentVoucherModal(pm.id);
}

function openPaymentVoucherModal(id) {
  const pm = state.payments.find((x) => x.id === id);
  if (!pm) return;
  const pr = state.properties.find((x) => x.id === pm.propertyId);
  openModal(
    'وصل استلام وقبض رسمي',
    `
    <div class="official-doc">
      <div class="doc-header">
        <div class="doc-brand">
          <div class="doc-logo">${getOfficeLogoHtml(24)}</div>
          <div>
            <div style="font-weight:800; color:var(--primary-dark);">${escapeHTML(state.settings.officeName)}</div>
            <div style="font-size:0.71rem; color:var(--text-muted);">${escapeHTML(getOfficeContactLine())}</div><div style="font-size:0.71rem; color:var(--text-muted);">رقم الوصل: #${escapeHTML(pm.receiptNo)} • ${pm.date} ${pm.time ? `(${formatTime12h(pm.time)})` : ''}</div>
          </div>
        </div>
        <span class="doc-badge commission">وصل قبض • ${escapeHTML(pm.category)}</span>
      </div>
      <div class="doc-amount">
        <span style="font-weight:700;">المبلغ المستلم</span>
        <strong style="font-size:1.25rem; color:var(--success);">${formatMoney(pm.amount)}</strong>
      </div>
      <div class="doc-grid">
        <div class="doc-field full"><div class="doc-field-label">استلمنا من السيد</div><div class="doc-field-val">${escapeHTML(pm.payerName)}</div></div>
        <div class="doc-field"><div class="doc-field-label">طريقة الدفع</div><div class="doc-field-val">${escapeHTML(pm.paymentMethod || 'نقدي')}</div></div>
        <div class="doc-field"><div class="doc-field-label">العقار</div><div class="doc-field-val">${escapeHTML(pr?.title || '-')}</div></div>
        <div class="doc-field full"><div class="doc-field-label">وذلك عن</div><div class="doc-field-val">${escapeHTML(pm.note || '-')}</div></div>
      </div>
      <div class="doc-signatures">
        <div>توقيع المستلم (المكتب)<div class="sig-line">الختم والتوقيع</div></div>
        <div>توقيع الدافع<div class="sig-line">الاسم والتوقيع</div></div>
      </div>
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;" class="no-print">
      <button class="btn btn-primary" onclick="window.print()">طباعة الوصل</button>
      <button class="btn btn-whatsapp" onclick="openWhatsApp('${escapeHTML(pm.phone || '')}', 'وصل استلام وقبض - ${escapeHTML(state.settings.officeName)}\\nرقم الوصل: #${escapeHTML(pm.receiptNo)}\\nالاسم: ${escapeHTML(pm.payerName)}\\nالمبلغ: ${formatMoney(pm.amount)}\\nالبيان: ${escapeHTML(pm.note || '')}\\nالتاريخ: ${pm.date}')">إرسال واتساب</button>
    </div>
    `
  );
}

function deletePayment(id) {
  if (!confirm('حذف وصل القبض هذا؟')) return;
  state.payments = state.payments.filter((x) => x.id !== id);
  saveState();
  renderFinanceView();
}

function openExpenseModal() {
  openModal(
    'تسجيل مصروفات المكتب',
    `
    <form onsubmit="saveExpenseForm(event)">
      <div class="form-group"><label class="form-label">بيان المصروف</label><input required name="title" class="input" placeholder="مثال: إيجار المكتب / كهرباء / إعلانات" /></div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">التصنيف</label>
          <select name="category" class="select">
            <option value="إيجار المكتب">إيجار المكتب</option>
            <option value="إعلانات وتسويق">إعلانات وتسويق</option>
            <option value="كهرباء ومولدة">كهرباء ومولدة</option>
            <option value="رواتب وعمولات">رواتب وعمولات</option>
            <option value="ضيافة وقرطاسية">ضيافة وقرطاسية</option>
            <option value="أخرى">أخرى</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label">المبلغ (د.ع)</label><input required type="number" min="1" name="amount" class="input" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">المستلم / الجهة</label><input name="recipient" class="input" placeholder="اختياري..." /></div>
        <div class="form-group"><label class="form-label">التاريخ</label><input required type="date" name="date" class="input" value="${todayISO()}" /></div>
      </div>
      <div class="form-group"><label class="form-label">طريقة الدفع</label><select name="paymentMethod" class="select"><option value="نقدي">نقدي</option><option value="زين كاش">زين كاش</option><option value="تحويل مصرفي">تحويل مصرفي</option></select></div>
      <button type="submit" class="btn btn-primary btn-block">حفظ المصروف وإصدار الوصل</button>
    </form>
    `
  );
}

function saveExpenseForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const ex = {
    id: uid('ex'),
    voucherNo: String(2001 + state.expenses.length),
    title: fd.get('title').trim(),
    category: fd.get('category'),
    recipient: fd.get('recipient').trim(),
    amount: Number(fd.get('amount')) || 0,
    paymentMethod: fd.get('paymentMethod'),
    date: fd.get('date'),
    time: new Date().toTimeString().slice(0, 5),
    note: ''
  };
  state.expenses.unshift(ex);
  saveState();
  showToast('تم تسجيل المصروف', 'success');
  renderCurrentView();
  openExpenseVoucherModal(ex.id);
  maybeAutoPrint();
}

function openExpenseVoucherModal(id) {
  const ex = state.expenses.find((x) => x.id === id);
  if (!ex) return;
  openModal(
    'وصل صرف مصروفات',
    `
    <div class="official-doc">
      <div class="doc-header">
        <div class="doc-brand">
          <div class="doc-logo">${getOfficeLogoHtml(24)}</div>
          <div>
            <div style="font-weight:800; color:var(--primary-dark);">${escapeHTML(state.settings.officeName)}</div>
            <div style="font-size:0.71rem; color:var(--text-muted);">${escapeHTML(getOfficeContactLine())}</div><div style="font-size:0.71rem; color:var(--text-muted);">رقم السند: #${escapeHTML(ex.voucherNo)} • ${ex.date}</div>
          </div>
        </div>
        <span class="doc-badge expense">وصل مصروفات</span>
      </div>
      <div class="doc-amount expense">
        <span style="font-weight:700;">المبلغ المصروف</span>
        <strong style="font-size:1.25rem; color:var(--danger);">${formatMoney(ex.amount)}</strong>
      </div>
      <div class="doc-grid">
        <div class="doc-field full"><div class="doc-field-label">البيان</div><div class="doc-field-val">${escapeHTML(ex.title)}</div></div>
        <div class="doc-field"><div class="doc-field-label">التصنيف</div><div class="doc-field-val">${escapeHTML(ex.category)}</div></div>
        <div class="doc-field"><div class="doc-field-label">المستلم</div><div class="doc-field-val">${escapeHTML(ex.recipient || '-')}</div></div>
      </div>
      <div class="doc-signatures">
        <div>توقيع المستلم<div class="sig-line">الاسم والتوقيع</div></div>
        <div>إدارة المكتب<div class="sig-line">الختم والتوقيع</div></div>
      </div>
    </div>
    <button class="btn btn-primary btn-block no-print" onclick="window.print()">طباعة الوصل</button>
    `
  );
}

function deleteExpense(id) {
  if (!confirm('حذف هذا المصروف؟')) return;
  state.expenses = state.expenses.filter((x) => x.id !== id);
  saveState();
  renderFinanceView();
}

/* ==========================================================================
   SETTINGS, LOGO, INSTALL, BACKUP & PIN
   ========================================================================== */
let tempOfficeLogo = null;
async function handleOfficeLogoInput(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    tempOfficeLogo = await compressImageToDataUrl(file, 260, 0.85);
    const prev = document.getElementById('office-logo-preview');
    if (prev) prev.innerHTML = `<img src="${tempOfficeLogo}" alt="شعار المكتب" />`;
    showToast('تم تحميل شعار المكتب — اضغط حفظ الإعدادات', 'success');
  } catch { showToast('اختر صورة صالحة', 'error'); }
}

function openSettingsModal() {
  const s = state.settings;
  tempOfficeLogo = s.officeLogo || '';
  openModal(
    'الإعدادات وحفظ البيانات',
    `
    <form onsubmit="saveSettingsForm(event)">
      <div class="form-group">
        <label class="form-label">شعار المكتب (يظهر بالواجهة والعقود والوصولات)</label>
        <div class="upload-box">
          <div id="office-logo-preview" class="upload-preview">${getOfficeLogoHtml(28)}</div>
          <div style="display:flex; flex-direction:column; gap:6px; flex:1;">
            <label class="btn btn-sm btn-secondary" style="cursor:pointer;">رفع / تغيير الشعار<input type="file" accept="image/*" hidden onchange="handleOfficeLogoInput(event)" /></label>
            <button type="button" class="btn btn-sm btn-danger" onclick="tempOfficeLogo=''; document.getElementById('office-logo-preview').innerHTML=defaultOfficeLogoSvg(28);">إعادة الافتراضي</button>
          </div>
        </div>
      </div>
      <div class="form-group"><label class="form-label">اسم المكتب</label><input required name="officeName" class="input" value="${escapeHTML(s.officeName)}" /></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">العنوان</label><input name="officeAddress" class="input" value="${escapeHTML(s.officeAddress || '')}" /></div>
        <div class="form-group"><label class="form-label">هاتف الإدارة (واتساب)</label><input type="tel" name="adminPhone" class="input" value="${escapeHTML(s.adminPhone || '')}" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">تنبيه الإيجار قبل (أيام)</label><input type="number" min="1" max="30" name="rentAlertDays" class="input" value="${s.rentAlertDays || 5}" /></div>
        <div class="form-group"><label class="form-label">رمز قفل PIN (اختياري)</label><input type="password" inputmode="numeric" maxlength="6" name="pinCode" class="input" value="${escapeHTML(s.pinCode || '')}" /></div>
      </div>
      <div class="form-group" style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="chk-auto-print" name="autoPrint" ${s.autoPrint !== false ? 'checked' : ''} />
        <label for="chk-auto-print" style="font-size:0.84rem; font-weight:700;">🖨 تفعيل الطباعة التلقائية بعد حفظ العقود والوصولات</label>
      </div>
      <button type="submit" class="btn btn-primary btn-block">حفظ الإعدادات</button>
    </form>

    <hr style="border:none; border-top:1px solid var(--border); margin:14px 0;" />
    <div style="display:flex; flex-direction:column; gap:8px;">
      <button class="btn btn-gold btn-block" onclick="triggerInstallApp()">📲 تثبيت التطبيق على شاشة الهاتف</button>
      <button class="btn btn-primary btn-block" onclick="openCloudSettingsModal()">☁ الربط السحابي وحفظ البيانات (Firebase)</button>
      <button class="btn btn-secondary btn-block" onclick="exportBackup()">تصدير نسخة احتياطية (JSON)</button>
      <label class="btn btn-secondary btn-block" style="cursor:pointer;">استيراد نسخة احتياطية<input type="file" accept=".json" hidden onchange="importBackup(event)" /></label>
      <button class="btn btn-secondary btn-block" onclick="forceRefreshApp()">تحديث التطبيق (جلب آخر نسخة)</button>
      <button class="btn btn-danger btn-block" onclick="clearAllData()">تصفير كل البيانات</button>
    </div>
    `
  );
}

function saveSettingsForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  state.settings.officeName = fd.get('officeName').trim();
  state.settings.officeAddress = fd.get('officeAddress').trim();
  state.settings.adminPhone = fd.get('adminPhone').trim();
  state.settings.rentAlertDays = Math.max(1, Number(fd.get('rentAlertDays')) || 5);
  state.settings.pinCode = fd.get('pinCode').trim();
  state.settings.autoPrint = Boolean(fd.get('autoPrint'));
  if (tempOfficeLogo !== null) state.settings.officeLogo = tempOfficeLogo;
  saveState();
  closeModal();
  showToast('تم حفظ الإعدادات بنجاح', 'success');
  renderCurrentView();
}

function exportBackup() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = `mustafa-realestate-backup-${todayISO()}.json`;
  a.click();
  showToast('تم تنزيل النسخة الاحتياطية', 'success');
}

function importBackup(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(r.result);
      const def = getDefaultState();
      state = { ...def, ...parsed, settings: { ...def.settings, ...(parsed.settings || {}) } };
      saveState();
      closeModal();
      showToast('تم استيراد جميع البيانات بنجاح', 'success');
      renderCurrentView();
    } catch { showToast('ملف النسخة الاحتياطية غير صالح', 'error'); }
  };
  r.readAsText(file);
}

function clearAllData() {
  if (!confirm('تحذير: سيتم مسح جميع العقارات والعملاء والعقود والمدفوعات والمصروفات. هل أنت متأكد؟')) return;
  state = { settings: { ...state.settings }, properties: [], clients: [], visits: [], contracts: [], carContracts: [], payments: [], expenses: [], notifications: [] };
  saveState();
  closeModal();
  showToast('تم تصفير البيانات بالكامل', 'success');
  renderCurrentView();
}

function forceRefreshApp() {
  if ('caches' in window) {
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).finally(() => window.location.reload());
  } else window.location.reload();
}

function initPinLock() {
  const pin = state.settings.pinCode;
  const ov = document.getElementById('pin-lock-overlay');
  if (!pin) { ov.hidden = true; return; }
  ov.hidden = false;
  const inp = document.getElementById('pin-lock-input');
  const go = () => {
    if (inp.value === pin) { ov.hidden = true; inp.value = ''; }
    else { showToast('رمز PIN غير صحيح', 'error'); inp.value = ''; }
  };
  document.getElementById('pin-lock-submit').onclick = go;
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
}

/* ==========================================================================
   INIT
   ========================================================================== */
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (currentView === 'home') renderHome();
});

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-item').forEach((btn) => btn.addEventListener('click', () => switchView(btn.dataset.view)));
  document.getElementById('btn-notifications').addEventListener('click', openNotificationsModal);
  document.getElementById('btn-settings').addEventListener('click', openSettingsModal);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', (e) => { if (e.target.id === 'modal-overlay') closeModal(); });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').then((reg) => reg.update().catch(() => {})).catch(() => {});
  }

  initPinLock();
  renderCurrentView();
  if (typeof initCloudSync === 'function') initCloudSync();
});
