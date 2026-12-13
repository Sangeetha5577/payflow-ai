// Admin Operations & Business Analytics Portal (Module H)

async function renderAdminDashboard(days = 90) {
  setHeader('Business Analytics Dashboard', 'PayFlow AI › Admin Analytics', `
    <select id="admDays" class="form-control" style="width:160px;" onchange="renderAdminDashboard(this.value)">
      <option value="30" ${days==30?'selected':''}>Last 30 Days</option>
      <option value="90" ${days==90?'selected':''}>Last 90 Days</option>
      <option value="180" ${days==180?'selected':''}>Last 180 Days</option>
    </select>
  `);
  const res = await api(`/api/admin/analytics?days=${days}`);
  const d = res.data;
  const p = d.primary_metrics;
  const a = d.additional_metrics;

  document.getElementById('viewRoot').innerHTML = `
    <div class="demo-banner mb-2">${esc(d.demo_label)}</div>
    <h3 style="color:var(--navy);margin:0 0 10px;">Primary Business Metrics (Pillar 1 Focus)</h3>
    <div class="grid grid-3">
      <div class="card card-hero"><div class="kpi-label">Wallet Retention Rate</div><div class="kpi-value">${p.wallet_retention_rate_pct}%</div><div class="text-xs mt-1">Customers maintaining active wallet balances</div></div>
      <div class="card"><div class="kpi-label">Transactions / Active User</div><div class="kpi-value">${p.transactions_per_active_user}</div></div>
      <div class="card"><div class="kpi-label">Average Wallet Balance</div><div class="kpi-value">${inr(p.average_wallet_balance)}</div></div>
    </div>

    <h3 style="color:var(--navy);margin:20px 0 10px;">Ecosystem &amp; BFSI Metrics (Pillars 1, 2 &amp; 3)</h3>
    <div class="grid grid-3">
      <div class="card"><div class="kpi-label">Active Users / Merchants</div><div class="kpi-value">${a.active_users} / ${a.active_merchants}</div><div class="text-xs text-muted">Merchant adoption (verified): ${a.merchant_adoption_pct}%</div></div>
      <div class="card"><div class="kpi-label">Total Wallet Spending</div><div class="kpi-value">${inr(a.total_wallet_spending)}</div><div class="text-xs text-muted">ATV: ${inr(a.average_transaction_value)} · Repeat rate: ${a.repeat_transaction_rate_pct}%</div></div>
      <div class="card"><div class="kpi-label">Savings / BFSI / Payouts</div><div class="kpi-value" style="font-size:1.25rem;">${a.savings_challenge_participation_pct}% · ${a.bfsi_discovery_engagement} · ${inr(a.merchant_payout_volume)}</div><div class="text-xs text-muted">Challenge Participation · BFSI Views · Payout Vol.</div></div>
    </div>

    <div class="card mt-3">
      <strong style="color:var(--navy);">Wallet Spending Volume Trend (Demo Data)</strong>
      <div style="height:260px;"><canvas id="admTrendChart"></canvas></div>
    </div>
  `;
  if (d.spending_trend.length) {
    renderBarOrLineChart('admTrendChart', 'bar', d.spending_trend.map(t => t.month), [{ label: 'Wallet Spend Volume (₹)', data: d.spending_trend.map(t => t.volume), backgroundColor: '#002970' }]);
  }
}

async function renderAdminUsersMerchants(userSearch = '') {
  setHeader('Users & Merchants Management', 'PayFlow AI › Governance', '');
  const [uRes, mRes] = await Promise.all([api(`/api/admin/users?search=${encodeURIComponent(userSearch)}`), api('/api/admin/merchants')]);
  document.getElementById('viewRoot').innerHTML = `
    <div class="card mb-3">
      <div class="flex justify-between items-center" style="flex-wrap:wrap;gap:10px;">
        <strong style="color:var(--navy);">60. User Management</strong>
        <div class="flex gap-2">
          <input id="admUserSearch" class="form-control" placeholder="Search name, email, mobile..." value="${esc(userSearch)}" style="width:230px;">
          <button class="btn btn-primary btn-sm" onclick="renderAdminUsersMerchants(document.getElementById('admUserSearch').value)">Search</button>
        </div>
      </div>
      <div class="table-wrap mt-2">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Wallet Balance</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${uRes.data.map(u => `
              <tr>
                <td><strong>${esc(u.full_name)}</strong></td><td>${esc(u.email)}</td>
                <td><span class="badge badge-navy">${esc(u.role)}</span></td>
                <td>${inr(u.wallet_balance)}</td>
                <td><span class="badge ${u.is_active?'badge-green':'badge-red'}">${u.is_active?'Active':'Inactive'}</span></td>
                <td><button class="btn btn-outline btn-sm" onclick="toggleUser('${esc(u.public_id)}')">${u.is_active?'Deactivate':'Activate'}</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <strong style="color:var(--navy);">61. Merchant Management</strong>
      <div class="table-wrap mt-2">
        <table>
          <thead><tr><th>Business</th><th>Category</th><th>Platform</th><th>Balance</th><th>Verification</th><th>Action</th></tr></thead>
          <tbody>
            ${mRes.data.map(m => `
              <tr>
                <td><strong>${esc(m.business_name)}</strong></td><td>${esc(m.business_category)}</td>
                <td><span class="badge badge-blue">${esc(m.platform_type)}</span></td>
                <td>${inr(m.wallet_balance)}</td>
                <td><span class="badge ${m.verification_status==='demo_verified'?'badge-green':'badge-amber'}">${esc(m.verification_status)}</span></td>
                <td><button class="btn btn-primary btn-sm" onclick="verifyMerchant('${esc(m.merchant_uid)}','${m.verification_status==='demo_verified'?'demo_pending':'demo_verified'}')">Toggle Verify</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function toggleUser(uid) {
  try { await api(`/api/admin/users/${uid}/toggle-status`, 'POST', {}); showToast('User status updated', 'success'); renderAdminUsersMerchants(); }
  catch (err) { showToast(err.message, 'error'); }
}
async function verifyMerchant(uid, status) {
  await api(`/api/admin/merchants/${uid}/verify`, 'POST', { verification_status: status }); showToast('Merchant updated', 'success'); renderAdminUsersMerchants();
}

async function renderAdminMonitoringAndAI(txSearch = '', flaggedOnly = '') {
  setHeader('Transaction, Rewards & AI Monitoring', 'PayFlow AI › Monitoring', '');
  const [txRes, aiRes, offRes, rewRes, dispRes] = await Promise.all([
    api(`/api/admin/transactions?search=${encodeURIComponent(txSearch)}&flagged=${flaggedOnly}`),
    api('/api/admin/ai-monitoring'),
    api('/api/admin/offers'),
    api('/api/admin/rewards'),
    api('/api/admin/disputes'),
  ]);
  const ai = aiRes.data;
  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-3 mb-3">
      ${ai.models.map(m => `
        <div class="card">
          <div class="flex justify-between"><strong class="text-sm" style="color:var(--navy);">${esc(m.model_name)}</strong><span class="badge badge-blue">${esc(m.status)}</span></div>
          <div class="mt-2 text-sm">Samples: <strong>${m.sample_count}</strong> ${m.accuracy!==null ? `· Accuracy: <strong>${(m.accuracy*100).toFixed(1)}%</strong> (F1: ${m.macro_f1})` : ''}</div>
          <div class="text-xs text-muted mt-1">${esc(m.note)}</div>
        </div>`).join('')}
    </div>

    ${ai.system_warnings.length ? `<div class="demo-banner mb-3" style="background:var(--warning-bg);border-color:#fde68a;color:#92400e;">Warnings: ${ai.system_warnings.map(esc).join(' | ')}</div>` : ''}

    <div class="card mb-3">
      <div class="flex justify-between items-center" style="flex-wrap:wrap;gap:10px;">
        <strong style="color:var(--navy);">62. Live Transaction Monitoring</strong>
        <div class="flex gap-2">
          <input id="admTxSearch" class="form-control" placeholder="Search Tx ID or merchant..." value="${esc(txSearch)}" style="width:210px;">
          <select id="admTxFlag" class="form-control" style="width:140px;">
            <option value="" ${flaggedOnly===''?'selected':''}>All Transactions</option>
            <option value="true" ${flaggedOnly==='true'?'selected':''}>Flagged Only</option>
          </select>
          <button class="btn btn-primary btn-sm" onclick="renderAdminMonitoringAndAI(document.getElementById('admTxSearch').value, document.getElementById('admTxFlag').value)">Filter</button>
        </div>
      </div>
      <div class="table-wrap mt-2">
        <table>
          <thead><tr><th>Tx ID</th><th>Type</th><th>Merchant</th><th>Description</th><th>Amount</th><th>Flagged</th><th>Date</th></tr></thead>
          <tbody>
            ${txRes.data.slice(0,25).map(t => `
              <tr><td><code class="text-xs">${esc(t.tx_uid)}</code></td><td>${esc(t.tx_type)}</td><td>${esc(t.merchant_name||'—')}</td><td>${esc(t.item_description)}</td><td><strong>${inr(t.amount)}</strong></td><td>${t.is_flagged?'<span class="badge badge-red">Flagged</span>':'<span class="badge badge-green">Normal</span>'}</td><td class="text-xs">${fmtDate(t.created_at)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <strong style="color:var(--navy);">63. Rewards Management (Grant Demo Reward)</strong>
        <form class="flex gap-2 mt-2" style="flex-wrap:wrap;" onsubmit="grantAdminReward(event)">
          <input id="arEmail" class="form-control" placeholder="customer@payflow.demo" style="flex:1;" required>
          <input id="arTitle" class="form-control" placeholder="Bonus title" value="Wallet Loyalty Bonus (Demo)" required>
          <input id="arCash" type="number" class="form-control" value="50" style="width:90px;" required>
          <button class="btn btn-accent btn-sm" type="submit">Grant Reward</button>
        </form>
        <div class="mt-2">${rewRes.data.slice(0,8).map(r => `<div class="text-xs mt-1">• <strong>${esc(r.title)}</strong> (${inr(r.cashback_amount)}) — <span class="badge ${r.status==='redeemed'?'badge-green':'badge-blue'}">${esc(r.status)}</span></div>`).join('')}</div>
      </div>

      <div class="card">
        <strong style="color:var(--navy);">64. Platform Offers Management &amp; Disputes</strong>
        <form class="flex gap-2 mt-2" style="flex-wrap:wrap;" onsubmit="createAdminOffer(event)">
          <input id="aoTitle" class="form-control" placeholder="Offer title" style="flex:1;" required>
          <input id="aoLabel" class="form-control" placeholder="5% Cashback" style="width:140px;" required>
          <button class="btn btn-primary btn-sm" type="submit">Add Platform Offer</button>
        </form>
        <div class="mt-2">${offRes.data.map(o => `<div class="text-sm mt-1">• <strong>${esc(o.title)}</strong> (${esc(o.discount_label)}) — Used ${o.usage_count}x</div>`).join('')}</div>
        <div class="text-xs font-bold text-muted mt-3">OPEN CUSTOMER DISPUTES (${dispRes.data.length})</div>
        ${dispRes.data.slice(0,4).map(d => `<div class="text-xs mt-1">• <code>${esc(d.ticket_uid)}</code>: ${esc(d.subject)} (${esc(d.status)})</div>`).join('')}
      </div>
    </div>
  `;
}

async function grantAdminReward(e) {
  e.preventDefault();
  try {
    await api('/api/admin/rewards', 'POST', { user_email: document.getElementById('arEmail').value, title: document.getElementById('arTitle').value, cashback_amount: document.getElementById('arCash').value });
    showToast('Reward granted to user', 'success'); renderAdminMonitoringAndAI();
  } catch (err) { showToast(err.message, 'error'); }
}

async function createAdminOffer(e) {
  e.preventDefault();
  await api('/api/admin/offers', 'POST', { title: document.getElementById('aoTitle').value, discount_label: document.getElementById('aoLabel').value });
  showToast('Platform offer created', 'success'); renderAdminMonitoringAndAI();
}

async function renderAdminSettings() {
  setHeader('Platform Settings & Admin Logs', 'PayFlow AI › Settings', '');
  const res = await api('/api/admin/settings');
  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <strong style="color:var(--navy);">67. Platform Configuration</strong>
        ${res.data.settings.map(s => `
          <div class="flex justify-between items-center mt-2" style="padding-bottom:8px;border-bottom:1px solid var(--border);">
            <div><strong>${esc(s.key)}</strong><div class="text-xs text-muted">${esc(s.description)}</div></div>
            <div class="flex gap-1"><input id="set-${esc(s.key)}" class="form-control" style="width:110px;" value="${esc(s.value)}"><button class="btn btn-outline btn-sm" onclick="saveSetting('${esc(s.key)}')">Save</button></div>
          </div>`).join('')}
      </div>
      <div class="card">
        <strong style="color:var(--navy);">Admin Activity Audit Log</strong>
        ${res.data.admin_logs.map(l => `<div class="text-xs mt-2"><strong>${esc(l.action)}</strong> on ${esc(l.target_type)} (${esc(l.target_id)}) — ${esc(l.details)} <span class="text-muted">${fmtDate(l.created_at)}</span></div>`).join('') || '<div class="empty-state">No admin mutations logged yet.</div>'}
      </div>
    </div>
  `;
}

async function saveSetting(key) {
  await api('/api/admin/settings', 'PUT', { key, value: document.getElementById('set-' + key).value });
  showToast('Setting saved', 'success'); renderAdminSettings();
}
