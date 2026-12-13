let CURRENT_USER = null;
let CURRENT_VIEW = 'dashboard';

const MENUS = {
  customer: [
    { section: 'Wallet & Payments', items: [
      { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
      { id: 'wallet', label: 'My Wallet & Pay', icon: '💳' },
      { id: 'where_money', label: 'Where Did Money Go?', icon: '🔍' },
      { id: 'transactions', label: 'History & Statements', icon: '📄' },
    ]},
    { section: 'AI & Savings', items: [
      { id: 'ai', label: 'AI Money Intelligence', icon: '🧠' },
      { id: 'savings', label: 'Savings, Bills & Split', icon: '🎯' },
      { id: 'bfsi', label: 'BFSI Hub (Edu/Demo)', icon: '🏦' },
      { id: 'rewards', label: 'Rewards & Offers', icon: '🎁' },
    ]},
    { section: 'Trust & Account', items: [
      { id: 'security', label: 'Security & Scam AI', icon: '🛡️' },
      { id: 'profile', label: 'Profile & Settings', icon: '⚙️' },
    ]},
  ],
  merchant: [
    { section: 'Merchant Ecosystem', items: [
      { id: 'merchant_dash', label: 'Merchant Dashboard', icon: '📊' },
      { id: 'merchant_collect', label: 'Payment Collection', icon: '📲' },
      { id: 'merchant_payouts', label: 'Payouts & Bulk CSV', icon: '💸' },
      { id: 'merchant_analytics', label: 'Analytics & Insights', icon: '📈' },
      { id: 'merchant_loyalty', label: 'Loyalty & Offers', icon: '🏅' },
    ]},
    { section: 'Account', items: [
      { id: 'profile', label: 'Profile & Security', icon: '⚙️' },
    ]},
  ],
  admin: [
    { section: 'Platform Operations', items: [
      { id: 'admin_dash', label: 'Business Analytics', icon: '📊' },
      { id: 'admin_users', label: 'Users & Merchants', icon: '👥' },
      { id: 'admin_monitor', label: 'Tx & AI Monitoring', icon: '🛡️' },
      { id: 'admin_settings', label: 'Platform Settings', icon: '⚙️' },
    ]},
    { section: 'Account', items: [
      { id: 'profile', label: 'Admin Profile', icon: '👤' },
    ]},
  ],
};

function setHeader(title, breadcrumbText, actionsHtml = '') {
  document.getElementById('pageTitle').textContent = title;
  document.getElementById('breadcrumb').textContent = breadcrumbText;
  document.getElementById('pageActions').innerHTML = actionsHtml;
}

function buildSidebar(role) {
  let groups = MENUS[role] || MENUS.customer;
  if (role === 'merchant' && CURRENT_USER?.merchant?.platform_type && CURRENT_USER.merchant.platform_type !== 'retail') {
    const ptype = CURRENT_USER.merchant.platform_type.toUpperCase();
    groups = [
      { section: `${ptype} Platform Hub`, items: [
        { id: 'merchant_dash', label: `${ptype} Dashboard`, icon: '🚀' },
        { id: 'merchant_payouts', label: 'Creator & Gig Payouts', icon: '💸' },
        { id: 'merchant_collect', label: 'Payment Links & QR', icon: '📲' },
        { id: 'merchant_analytics', label: 'Platform Analytics', icon: '📈' },
        { id: 'merchant_loyalty', label: 'Rewards & Profile', icon: '🏅' },
      ]},
      { section: 'Account', items: [{ id: 'profile', label: 'Profile & Security', icon: '⚙️' }] },
    ];
  }
  const nav = document.getElementById('sidebarNav');
  nav.innerHTML = groups.map(g => `
    <div class="sidebar-section">${esc(g.section)}</div>
    ${g.items.map(it => `
      <button class="nav-item ${CURRENT_VIEW===it.id?'active':''}" data-view="${it.id}" onclick="navigateTo('${it.id}')">
        <span>${it.icon}</span><span class="nav-label">${esc(it.label)}</span>
      </button>`).join('')}
  `).join('');
}

async function navigateTo(view, subArg = null) {
  CURRENT_VIEW = view;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
  document.getElementById('sidebar').classList.remove('mobile-open');
  document.getElementById('viewRoot').innerHTML = `<div class="card empty-state"><div class="spinner"></div><p class="mt-2">Loading...</p></div>`;

  try {
    switch (view) {
      case 'dashboard': await renderCustomerDashboard(); break;
      case 'wallet': await renderCustomerWallet(subArg || 'overview'); break;
      case 'where_money': await renderWhereDidMyMoneyGo(); break;
      case 'transactions': await renderCustomerTransactions(subArg || ''); break;
      case 'ai': await renderCustomerAI(); break;
      case 'savings': await renderCustomerSavings(subArg || 'goals'); break;
      case 'bfsi': await renderCustomerBFSI(); break;
      case 'rewards': await renderCustomerRewards(); break;
      case 'security': await renderCustomerSecurity(); break;
      case 'profile': await renderUserProfile(); break;

      case 'merchant_dash': await renderMerchantDashboard(); break;
      case 'merchant_collect': await renderMerchantCollect(); break;
      case 'merchant_payouts': await renderMerchantPayouts(); break;
      case 'merchant_analytics': await renderMerchantAnalytics(); break;
      case 'merchant_loyalty': await renderMerchantLoyaltyAndOffers(); break;

      case 'admin_dash': await renderAdminDashboard(); break;
      case 'admin_users': await renderAdminUsersMerchants(); break;
      case 'admin_monitor': await renderAdminMonitoringAndAI(); break;
      case 'admin_settings': await renderAdminSettings(); break;
      default: await renderCustomerDashboard();
    }
  } catch (err) {
    document.getElementById('viewRoot').innerHTML = `<div class="card empty-state"><strong>Error loading view</strong><p class="text-sm">${esc(err.message)}</p></div>`;
    showToast(err.message, 'error');
  }
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('collapsed'); }
function toggleMobileSidebar() { document.getElementById('sidebar').classList.toggle('mobile-open'); }

async function logoutUser() {
  await api('/api/auth/logout', 'POST', {});
  window.location.href = '/';
}

async function refreshNotifications(type = 'all') {
  try {
    const res = await api(`/api/notifications?type=${encodeURIComponent(type)}`);
    document.getElementById('notifBadge').textContent = res.data.unread_count;
    document.getElementById('notifList').innerHTML = res.data.items.map(n => `
      <div class="card mb-2" style="padding:12px;background:${n.is_read?'#fff':'#f0f9ff'};">
        <div class="flex justify-between"><strong class="text-sm">${esc(n.title)}</strong><span class="badge badge-blue">${esc(n.notif_type)}</span></div>
        <div class="text-xs text-muted mt-1">${esc(n.message)}</div>
        <div class="text-xs text-muted mt-1">${fmtDate(n.created_at)}</div>
      </div>`).join('') || '<div class="empty-state">No notifications for this filter.</div>';
  } catch {}
}

function toggleNotifications() {
  const dr = document.getElementById('notifDrawer');
  dr.classList.toggle('hidden');
  if (!dr.classList.contains('hidden')) refreshNotifications();
}

async function markAllNotificationsRead() {
  await api('/api/notifications/read-all', 'POST', {});
  refreshNotifications();
}

function handleGlobalSearch() {
  const q = document.getElementById('globalSearchInput').value.trim();
  if (!q) return;
  if (CURRENT_USER.role === 'customer') {
    navigateTo('transactions', q);
  } else if (CURRENT_USER.role === 'merchant') {
    navigateTo('merchant_analytics');
  } else {
    navigateTo('admin_monitor');
  }
}

// Voice Wallet Assistant
function openVoiceModal() { document.getElementById('voiceModal').classList.remove('hidden'); }
function closeVoiceModal() { document.getElementById('voiceModal').classList.add('hidden'); }

function startBrowserVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const st = document.getElementById('voiceStatus');
  if (!SR) {
    st.textContent = 'Browser speech recognition not supported here — type your question above as fallback.';
    return;
  }
  const rec = new SR();
  rec.lang = 'en-IN';
  st.textContent = 'Listening... Speak your wallet question.';
  rec.onresult = ev => {
    const text = ev.results[0][0].transcript;
    document.getElementById('voiceQueryInput').value = text;
    st.textContent = 'Heard: "' + text + '"';
    submitVoiceQuery();
  };
  rec.onerror = () => { st.textContent = 'Voice input unavailable — please use text input fallback.'; };
  rec.start();
}

function quickVoiceAsk(q) {
  document.getElementById('voiceQueryInput').value = q;
  submitVoiceQuery();
}

async function submitVoiceQuery() {
  const q = document.getElementById('voiceQueryInput').value.trim();
  if (!q) return;
  const box = document.getElementById('voiceAnswerBox');
  box.classList.remove('hidden');
  box.innerHTML = `<div class="text-sm text-muted">Checking your wallet records...</div>`;
  try {
    const res = await api('/api/ai/assistant', 'POST', { question: q });
    box.innerHTML = `<strong>PayFlow Voice Assistant:</strong><p class="mt-1 mb-0 text-sm">${esc(res.data.answer)}</p>`;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(res.data.answer);
      utter.lang = 'en-IN';
      window.speechSynthesis.speak(utter);
    }
  } catch (err) {
    box.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
  }
}

async function submitOnboarding(e) {
  e.preventDefault();
  await api('/api/auth/onboarding', 'POST', {
    primary_goal: document.getElementById('obGoal').value,
    spending_preference: document.getElementById('obPref').value,
    monthly_income_estimate: document.getElementById('obIncome').value || 0,
  });
  document.getElementById('onboardingModal').classList.add('hidden');
  showToast('Wallet setup saved!', 'success');
}

(async function initApp() {
  try {
    const res = await api('/api/auth/me');
    CURRENT_USER = res.data;
    document.getElementById('topbarUserName').textContent = CURRENT_USER.full_name.split(' ')[0];
    document.getElementById('sidebarRoleLabel').textContent = CURRENT_USER.role.toUpperCase();
    if (CURRENT_USER.role === 'customer') {
      document.getElementById('voiceQuickBtn').classList.remove('hidden');
      if (!CURRENT_USER.onboarding_completed) {
        document.getElementById('onboardingModal').classList.remove('hidden');
      }
    }
    const defaultView = CURRENT_USER.role === 'merchant' ? 'merchant_dash' : (CURRENT_USER.role === 'admin' ? 'admin_dash' : 'dashboard');
    CURRENT_VIEW = defaultView;
    buildSidebar(CURRENT_USER.role);
    await navigateTo(defaultView);
    refreshNotifications();
  } catch {
    window.location.href = '/?auth=login';
  }
})();
