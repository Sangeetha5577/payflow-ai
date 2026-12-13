// Customer Portal Modules (Modules A, B, C, D, E, G)

async function renderCustomerDashboard() {
  setHeader('Main Dashboard', 'PayFlow AI › Customer Dashboard', `<button class="btn btn-primary btn-sm" onclick="navigateTo('wallet')">+ Add / Send Money</button>`);
  const [walletRes, aiRes, healthRes, rewardsRes, goalsRes, offersRes, billsRes] = await Promise.all([
    api('/api/wallet'),
    api('/api/ai/spending-insights'),
    api('/api/ai/financial-health'),
    api('/api/rewards'),
    api('/api/savings/goals'),
    api('/api/ai/offers'),
    api('/api/savings/bills'),
  ]);
  const w = walletRes.data;
  const ai = aiRes.data;
  const fh = healthRes.data;
  const totalSaved = goalsRes.data.reduce((a, g) => a + g.saved_amount, 0);
  const availRewards = rewardsRes.data.filter(r => r.status === 'available');
  const topOffer = offersRes.data[0];
  const bills = billsRes.data;

  function dueLabel(iso) {
    const diff = Math.round((new Date(iso + 'T00:00:00') - new Date(new Date().toISOString().slice(0,10) + 'T00:00:00')) / 86400000);
    if (diff <= 0) return 'Due Today';
    if (diff === 1) return 'Due Tomorrow';
    return `Due in ${diff} days`;
  }

  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-4">
      <div class="card card-hero">
        <div class="kpi-label">PayFlow Wallet Balance</div>
        <div class="kpi-value">${inr(w.balance)}</div>
        <div class="text-xs mt-1" style="opacity:.85;">Ledger-verified · Demo Wallet</div>
      </div>
      <div class="card">
        <div class="kpi-label">Total Money Added</div>
        <div class="kpi-value" style="color:var(--success);">${inr(w.total_added)}</div>
        <div class="text-xs text-muted mt-1">All-time wallet inflows</div>
      </div>
      <div class="card">
        <div class="kpi-label">Total Money Spent</div>
        <div class="kpi-value" style="color:var(--danger);">${inr(w.total_spent)}</div>
        <div class="text-xs text-muted mt-1">Completed wallet debits</div>
      </div>
      <div class="card">
        <div class="kpi-label">Earmarked Savings</div>
        <div class="kpi-value">${inr(totalSaved)}</div>
        <div class="text-xs text-muted mt-1">${goalsRes.data.length} active/completed goal(s)</div>
      </div>
    </div>

    <div class="card mt-3">
      <div class="flex justify-between items-center" style="flex-wrap:wrap;gap:10px;">
        <strong>Quick Wallet Actions</strong>
        <div class="flex gap-2" style="flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="navigateTo('wallet','add')">+ Add Money</button>
          <button class="btn btn-accent btn-sm" onclick="navigateTo('wallet','send')">↗ Send Money</button>
          <button class="btn btn-outline btn-sm" onclick="navigateTo('wallet','scan')">📷 Scan &amp; Pay (Demo)</button>
          <button class="btn btn-outline btn-sm" onclick="navigateTo('where_money')">🔍 Where Did My Money Go?</button>
          <button class="btn btn-outline btn-sm" onclick="openVoiceModal()">🎙 Voice Assistant</button>
        </div>
      </div>
    </div>

    <div class="grid grid-3 mt-3">
      <div class="card">
        <div class="flex justify-between items-center mb-2">
          <strong style="color:var(--navy);">Spending Breakdown by Category</strong>
          <button class="btn btn-sm btn-outline" onclick="navigateTo('ai')">Full AI Suite</button>
        </div>
        <div style="height:260px;"><canvas id="dashCatChart"></canvas></div>
      </div>

      <div class="card">
        <div class="flex justify-between items-center mb-2">
          <strong style="color:var(--navy);" class="flex items-center gap-1"><span class="bell-dot">🔔</span> Upcoming Bills</strong>
          <button class="btn btn-sm btn-outline" onclick="navigateTo('savings','subs')">Manage Bills</button>
        </div>
        <div>
          ${bills.map(b => `
            <div class="flex justify-between items-center mt-2" style="padding-bottom:10px;border-bottom:1px solid var(--border);">
              <div>
                <strong>${esc(b.biller_name)}</strong>
                <div class="text-xs text-muted">${inr(b.amount)} · ${b.status === 'paid' ? 'Paid' : esc(dueLabel(b.due_date))}</div>
              </div>
              ${b.status === 'paid'
                ? '<span class="badge badge-green">Paid</span>'
                : `<button class="btn btn-primary btn-sm" onclick="payDashboardBill('${esc(b.bill_uid)}')">Pay Now</button>`}
            </div>`).join('') || '<div class="empty-state">No upcoming bills.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="flex justify-between items-center mb-2">
          <strong style="color:var(--navy);">AI Money Detective &amp; Wellness</strong>
          <span class="badge badge-blue">Wellness ${fh.score}/100 (${esc(fh.tier)})</span>
        </div>
        <p class="text-xs text-muted">${esc(fh.disclaimer)}</p>
        <ul style="padding-left:18px;margin:10px 0;" class="text-sm">
          ${ai.insights.map(i => `<li style="margin-bottom:6px;">${esc(i)}</li>`).join('')}
        </ul>
        <div class="flex justify-between items-center mt-2" style="padding-top:10px;border-top:1px solid var(--border);">
          <span class="text-sm"><strong>${availRewards.length}</strong> reward(s) ready to claim</span>
          <button class="btn btn-sm btn-accent" onclick="navigateTo('rewards')">View Rewards &amp; Offers</button>
        </div>
        ${topOffer ? `<div class="card mt-2" style="padding:10px;background:var(--blue-soft);border-color:#bae6fd;">
          <div class="text-xs font-bold" style="color:var(--navy);">PERSONALISED RECOMMENDATION (DEMO)</div>
          <div class="text-sm"><strong>${esc(topOffer.title)}</strong> — ${esc(topOffer.description)}</div>
        </div>` : ''}
      </div>
    </div>

    <div class="card mt-3">
      <div class="flex justify-between items-center mb-2">
        <strong style="color:var(--navy);">Recent Transactions</strong>
        <button class="btn btn-sm btn-outline" onclick="navigateTo('transactions')">View Complete History</button>
      </div>
      <div class="table-wrap">
        <table class="recent-tx-table">
          <thead><tr><th>Date</th><th>Merchant / Recipient</th><th>Category</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            ${w.recent_activity.length ? w.recent_activity.map(t => `
              <tr>
                <td class="text-xs">${fmtDate(t.created_at)}</td>
                <td><strong>${esc(t.merchant_name || 'Direct')}</strong></td>
                <td><span class="badge badge-navy">${esc(t.category_name)}</span></td>
                <td>${esc(t.item_description)}</td>
                <td style="font-weight:700;color:${t.direction === 'credit' ? 'var(--success)' : 'var(--navy)'};">
                  ${t.direction === 'credit' ? '+' : '-'}${inr(t.amount)}
                </td>
                <td><span class="badge ${t.is_flagged ? 'badge-red' : 'badge-green'}">${t.is_flagged ? 'Flagged' : esc(t.status)}</span></td>
              </tr>`).join('') : '<tr><td colspan="6" class="empty-state">No transactions yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  if (ai.top_categories.length) {
    renderDoughnutChart(
      'dashCatChart',
      ai.top_categories.map(c => c.category_name),
      ai.top_categories.map(c => c.total)
    );
  }
}

async function payDashboardBill(billUid) {
  try {
    await api(`/api/savings/bills/${billUid}/pay`, 'POST', {});
    showToast('Bill Paid Successfully', 'success');
    renderCustomerDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function renderCustomerWallet(initialTab = 'overview') {
  setHeader('Smart Wallet & Payments', 'PayFlow AI › Smart Wallet', '');
  const [wRes, recRes, merchRes, refRes] = await Promise.all([
    api('/api/wallet'),
    api('/api/wallet/receive'),
    api('/api/merchant/directory'),
    api('/api/wallet/refunds'),
  ]);
  const w = wRes.data;
  const rec = recRes.data;
  const merchants = merchRes.data;
  const refunds = refRes.data;

  document.getElementById('viewRoot').innerHTML = `
    <div class="demo-banner mb-2">Simulated Demo Wallet — Ledger entries are ACID-backed. No real UPI/bank transfer occurs unless authorised integrations are configured.</div>
    <div class="tabs">
      <button class="tab-btn ${initialTab==='overview'?'active':''}" onclick="switchWalletTab('overview', this)">My Wallet</button>
      <button class="tab-btn ${initialTab==='add'?'active':''}" onclick="switchWalletTab('add', this)">Add Money</button>
      <button class="tab-btn ${initialTab==='send'?'active':''}" onclick="switchWalletTab('send', this)">Send Money</button>
      <button class="tab-btn ${initialTab==='receive'?'active':''}" onclick="switchWalletTab('receive', this)">Receive Money</button>
      <button class="tab-btn ${initialTab==='scan'?'active':''}" onclick="switchWalletTab('scan', this)">Scan &amp; Pay (Demo)</button>
      <button class="tab-btn ${initialTab==='refunds'?'active':''}" onclick="switchWalletTab('refunds', this)">Refund Tracking</button>
    </div>

    <div id="wTab-overview" class="wtab ${initialTab==='overview'?'':'hidden'}">
      <div class="grid grid-3">
        <div class="card card-hero"><div class="kpi-label">Current &amp; Available Balance</div><div class="kpi-value">${inr(w.balance)}</div><div class="text-xs mt-1">Wallet ID: ${esc(w.wallet_uid)}</div></div>
        <div class="card"><div class="kpi-label">Total Added</div><div class="kpi-value" style="color:var(--success);">${inr(w.total_added)}</div></div>
        <div class="card"><div class="kpi-label">Total Spent</div><div class="kpi-value" style="color:var(--danger);">${inr(w.total_spent)}</div></div>
      </div>
    </div>

    <div id="wTab-add" class="wtab card ${initialTab==='add'?'':'hidden'}" style="max-width:540px;">
      <h3 style="margin-top:0;color:var(--navy);">Add Money to Wallet (Demo Top-Up)</h3>
      <form onsubmit="handleAddMoney(event)">
        <div class="form-group">
          <label class="form-label">Amount (₹)</label>
          <input class="form-control" id="addAmt" type="number" min="1" max="100000" step="0.01" required value="1000">
          <div class="flex gap-1 mt-1">
            ${[500,1000,2500,5000].map(v => `<button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('addAmt').value=${v}">+₹${v}</button>`).join('')}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Funding Source (Simulated)</label>
          <select class="form-control" id="addSource">
            <option>Demo Bank NetBanking</option>
            <option>Demo Debit Card</option>
            <option>Demo Salary Auto-Load</option>
          </select>
        </div>
        <button class="btn btn-primary" type="submit">Confirm Demo Top-Up</button>
      </form>
    </div>

    <div id="wTab-send" class="wtab card ${initialTab==='send'?'':'hidden'}" style="max-width:560px;">
      <h3 style="margin-top:0;color:var(--navy);">Send Money (Wallet-to-Wallet)</h3>
      <p class="text-xs text-muted">Demo recipients: <code>priya@payflow.demo</code>, <code>merchant@payflow.demo</code>, <code>creator@payflow.demo</code></p>
      <form onsubmit="handleSendMoney(event)">
        <div class="form-group"><label class="form-label">Recipient Email, Mobile, or Wallet UID</label><input class="form-control" id="sendRec" required placeholder="priya@payflow.demo"></div>
        <div class="grid grid-2">
          <div class="form-group"><label class="form-label">Amount (₹)</label><input class="form-control" id="sendAmt" type="number" min="1" step="0.01" required></div>
          <div class="form-group"><label class="form-label">Category</label>
            <select class="form-control" id="sendCat">
              <option value="other">Other</option><option value="food">Food &amp; Groceries</option><option value="shopping">Shopping</option>
              <option value="travel">Travel</option><option value="bills">Bills</option><option value="entertainment">Entertainment</option><option value="healthcare">Healthcare</option>
            </select>
          </div>
        </div>
        <div class="form-group"><label class="form-label">Description</label><input class="form-control" id="sendDesc" required placeholder="Dinner split / Payment"></div>
        <button class="btn btn-primary" type="submit">Review &amp; Send</button>
      </form>
    </div>

    <div id="wTab-receive" class="wtab grid grid-2 ${initialTab==='receive'?'':'hidden'}">
      <div class="card">
        <h3 style="margin-top:0;color:var(--navy);">Demo Receiving Details</h3>
        <p class="text-sm"><strong>Wallet Handle:</strong> ${esc(rec.demo_handle)}</p>
        <p class="text-sm"><strong>Wallet UID:</strong> <code>${esc(rec.wallet_uid)}</code></p>
        <div id="receiveQrVisual" style="padding:16px;background:var(--bg);border-radius:12px;text-align:center;">
          <svg width="120" height="120" viewBox="0 0 120 120" style="background:#fff;padding:8px;border-radius:10px;border:1px solid var(--border);">
            <rect x="8" y="8" width="32" height="32" fill="#002970"/><rect x="14" y="14" width="20" height="20" fill="#fff"/><rect x="19" y="19" width="10" height="10" fill="#00BAF2"/>
            <rect x="80" y="8" width="32" height="32" fill="#002970"/><rect x="86" y="14" width="20" height="20" fill="#fff"/><rect x="91" y="19" width="10" height="10" fill="#00BAF2"/>
            <rect x="8" y="80" width="32" height="32" fill="#002970"/><rect x="14" y="86" width="20" height="20" fill="#fff"/><rect x="19" y="91" width="10" height="10" fill="#00BAF2"/>
            <rect x="52" y="18" width="14" height="14" fill="#002970"/><rect x="52" y="48" width="18" height="18" fill="#00BAF2"/><rect x="78" y="54" width="24" height="12" fill="#002970"/>
            <rect x="50" y="80" width="16" height="28" fill="#002970"/><rect x="76" y="82" width="28" height="24" fill="#00BAF2"/>
          </svg>
          <div class="text-xs text-muted mt-1">Payload: ${esc(rec.qr_payload)}</div>
        </div>
      </div>
      <div class="card">
        <h3 style="margin-top:0;color:var(--navy);">Simulate Incoming Payment</h3>
        <form onsubmit="handleSimReceive(event)">
          <div class="form-group"><label class="form-label">Sender Name (Demo)</label><input class="form-control" id="recSender" value="Riya Demo"></div>
          <div class="form-group"><label class="form-label">Amount (₹)</label><input class="form-control" id="recAmt" type="number" min="1" step="0.01" value="500" required></div>
          <div class="form-group"><label class="form-label">Note</label><input class="form-control" id="recNote" value="Refund / Cashback test"></div>
          <button class="btn btn-accent" type="submit">Record Simulated Receive</button>
        </form>
      </div>
    </div>

    <div id="wTab-scan" class="wtab grid grid-2 ${initialTab==='scan'?'':'hidden'}">
      <div class="card">
        <h3 style="margin-top:0;color:var(--navy);">QR Camera Scanner (Demo)</h3>
        <p class="text-xs text-muted">Note: Real UPI/Paytm QR settlement requires authorised NPCI/payment gateway integration. This simulates merchant QR payments inside PayFlow AI.</p>
        <video id="qrVideoPreview" autoplay playsinline class="hidden" style="width:100%;border-radius:12px;background:#000;max-height:220px;"></video>
        <button class="btn btn-outline btn-sm mt-1" type="button" onclick="toggleDemoCamera()">📷 Enable Browser Camera Preview</button>
        <div id="camStatus" class="text-xs text-muted mt-1"></div>
      </div>
      <div class="card">
        <h3 style="margin-top:0;color:var(--navy);">Pay Demo Merchant / Payment Request</h3>
        <form onsubmit="handleScanPay(event)">
          <div class="form-group">
            <label class="form-label">Select Demo Merchant</label>
            <select class="form-control" id="scanMerchant">
              ${merchants.map(m => `<option value="${esc(m.merchant_uid)}">${esc(m.business_name)} (${esc(m.business_category)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Or Payment Request UID (Optional)</label><input class="form-control" id="scanReqUid" placeholder="REQ-..."></div>
          <div class="form-group"><label class="form-label">Amount (₹)</label><input class="form-control" id="scanAmt" type="number" min="1" step="0.01" value="250" required></div>
          <div class="form-group"><label class="form-label">Item / Order Note</label><input class="form-control" id="scanDesc" value="Coffee &amp; Snacks QR Pay (Demo)"></div>
          <button class="btn btn-primary" type="submit">Confirm Demo QR Payment</button>
        </form>
      </div>
    </div>

    <div id="wTab-refunds" class="wtab card ${initialTab==='refunds'?'':'hidden'}">
      <div class="flex justify-between items-center mb-2">
        <h3 style="margin:0;color:var(--navy);">Refund Tracking</h3>
        <form class="flex gap-2" onsubmit="handleRequestRefund(event)">
          <input class="form-control" id="refundTxUid" placeholder="TXN-... to refund" required style="width:220px;">
          <input class="form-control" id="refundReason" placeholder="Reason" value="Demo order cancelled" style="width:180px;">
          <button class="btn btn-primary btn-sm" type="submit">Request Demo Refund</button>
        </form>
      </div>
      <div class="table-wrap">
        <table class="recent-tx-table">
          <thead><tr><th>Refund ID</th><th>Original Tx</th><th>Merchant</th><th>Amount</th><th>Reason</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            ${refunds.length ? refunds.map(r => `
              <tr>
                <td><code>${esc(r.refund_uid)}</code></td>
                <td><code>${esc(r.original_tx_uid)}</code></td>
                <td>${esc(r.merchant_name || '—')}</td>
                <td><strong>${inr(r.amount)}</strong></td>
                <td>${esc(r.reason)}</td>
                <td><span class="badge badge-green">${esc(r.status)}</span></td>
                <td class="text-xs">${fmtDate(r.created_at)}</td>
              </tr>`).join('') : '<tr><td colspan="7" class="empty-state">No refund requests recorded.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function switchWalletTab(tab, btn) {
  document.querySelectorAll('.wtab').forEach(el => el.classList.add('hidden'));
  document.getElementById('wTab-' + tab).classList.remove('hidden');
  btn.parentElement.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

async function handleAddMoney(e) {
  e.preventDefault();
  const amt = document.getElementById('addAmt').value;
  const source = document.getElementById('addSource').value;
  try {
    const res = await api('/api/wallet/add-money', 'POST', { amount: amt, source, idempotency_key: makeIdemKey('add') });
    showToast(res.message, 'success');
    renderCustomerWallet('overview');
  } catch (err) { showToast(err.message, 'error'); }
}

async function handleSendMoney(e) {
  e.preventDefault();
  const rec = document.getElementById('sendRec').value;
  const amt = document.getElementById('sendAmt').value;
  const cat = document.getElementById('sendCat').value;
  const desc = document.getElementById('sendDesc').value;
  const okConfirm = await confirmAction('Verify Wallet Transfer', `Send ${inr(amt)} to ${rec} for "${desc}"?`);
  if (!okConfirm) return;
  try {
    const res = await api('/api/wallet/send', 'POST', { recipient: rec, amount: amt, category_slug: cat, description: desc, idempotency_key: makeIdemKey('send') });
    showToast(res.message, 'success');
    renderCustomerTransactions();
  } catch (err) { showToast(err.message, 'error'); }
}

async function handleSimReceive(e) {
  e.preventDefault();
  try {
    const res = await api('/api/wallet/receive', 'POST', {
      sender_name: document.getElementById('recSender').value,
      amount: document.getElementById('recAmt').value,
      note: document.getElementById('recNote').value,
      idempotency_key: makeIdemKey('rcv')
    });
    showToast(res.message, 'success');
    renderCustomerWallet('overview');
  } catch (err) { showToast(err.message, 'error'); }
}

async function toggleDemoCamera() {
  const video = document.getElementById('qrVideoPreview');
  const status = document.getElementById('camStatus');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    status.textContent = 'Camera API unavailable in this browser. Use the manual demo payment form on the right.';
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    video.srcObject = stream;
    video.classList.remove('hidden');
    status.textContent = 'Camera preview active (Demo). Pick merchant & confirm payment on the right.';
  } catch {
    status.textContent = 'Camera permission denied or no camera attached. Use the manual demo payment option.';
  }
}

async function handleScanPay(e) {
  e.preventDefault();
  const amt = document.getElementById('scanAmt').value;
  const mSelect = document.getElementById('scanMerchant');
  const mName = mSelect.options[mSelect.selectedIndex]?.text || 'Demo Merchant';
  const okConfirm = await confirmAction('Confirm Demo QR Payment', `Pay ${inr(amt)} to ${mName}?`);
  if (!okConfirm) return;
  try {
    const res = await api('/api/wallet/scan-pay', 'POST', {
      merchant_uid: mSelect.value,
      request_uid: document.getElementById('scanReqUid').value,
      amount: amt,
      description: document.getElementById('scanDesc').value,
      idempotency_key: makeIdemKey('qr')
    });
    showToast(res.message, 'success');
    renderCustomerTransactions();
  } catch (err) { showToast(err.message, 'error'); }
}

async function handleRequestRefund(e) {
  e.preventDefault();
  try {
    const res = await api('/api/wallet/refunds', 'POST', {
      tx_uid: document.getElementById('refundTxUid').value,
      reason: document.getElementById('refundReason').value
    });
    showToast(res.message, 'success');
    renderCustomerWallet('refunds');
  } catch (err) { showToast(err.message, 'error'); }
}

// --- Complete Transactions, Receipts, Monthly Statements, Money Memory ---
async function renderCustomerTransactions(initialSearch = '') {
  const monthKey = new Date().toISOString().slice(0, 7);
  setHeader('Transactions & Statements', 'PayFlow AI › Transactions', `<input type="month" id="stmtMonthPick" class="form-control" style="width:160px;" value="${monthKey}" onchange="loadMonthlySummaryCard()"><button class="btn btn-outline btn-sm" onclick="window.open('/api/transactions/monthly-report?download=csv&month=' + document.getElementById('stmtMonthPick').value,'_blank')">⬇ Download CSV Statement</button>`);

  document.getElementById('viewRoot').innerHTML = `
    <div id="monthlySummaryRow"></div>

    <div class="card mb-2">
      <div class="grid grid-4">
        <input id="txSearch" class="form-control" placeholder="Search merchant, ID, item..." value="${esc(initialSearch)}">
        <select id="txCat" class="form-control">
          <option value="all">All Categories</option>
          <option value="food">Food &amp; Groceries</option><option value="shopping">Shopping</option>
          <option value="travel">Travel</option><option value="bills">Bills</option>
          <option value="entertainment">Entertainment</option><option value="healthcare">Healthcare</option><option value="other">Other</option>
        </select>
        <select id="txType" class="form-control">
          <option value="all">All Types</option>
          <option value="merchant_pay">Merchant Payment</option><option value="add_money">Add Money</option>
          <option value="send">Send</option><option value="receive">Receive</option><option value="refund">Refund</option>
        </select>
        <select id="txSort" class="form-control">
          <option value="newest">Newest First</option><option value="oldest">Oldest First</option>
          <option value="amount_high">Highest Amount</option><option value="amount_low">Lowest Amount</option>
        </select>
      </div>
      <div class="grid grid-4 mt-2">
        <input id="txStart" type="date" class="form-control" title="Start date">
        <input id="txEnd" type="date" class="form-control" title="End date">
        <input id="txMin" type="number" class="form-control" placeholder="Min amount ₹">
        <div class="flex gap-2">
          <input id="txMax" type="number" class="form-control" placeholder="Max amount ₹">
          <button class="btn btn-primary btn-sm" onclick="loadTxTable()">Filter</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap" id="txTableContainer"><div class="empty-state"><div class="spinner"></div></div></div>
    </div>
  `;
  loadMonthlySummaryCard();
  loadTxTable();
}

async function loadMonthlySummaryCard() {
  const m = document.getElementById('stmtMonthPick')?.value || new Date().toISOString().slice(0, 7);
  const stmtRes = await api(`/api/transactions/monthly-report?month=${encodeURIComponent(m)}`);
  const st = stmtRes.data;
  document.getElementById('monthlySummaryRow').innerHTML = `
    <div class="grid grid-4 mb-2">
      <div class="card"><div class="kpi-label">Month Opening (${esc(st.month)})</div><div class="kpi-value">${inr(st.opening_balance)}</div></div>
      <div class="card"><div class="kpi-label">Monthly Additions</div><div class="kpi-value" style="color:var(--success);">${inr(st.total_additions)}</div></div>
      <div class="card"><div class="kpi-label">Monthly Spending</div><div class="kpi-value" style="color:var(--danger);">${inr(st.total_spending)}</div></div>
      <div class="card"><div class="kpi-label">Closing Balance</div><div class="kpi-value">${inr(st.closing_balance)}</div></div>
    </div>
    ${st.category_expenses.length ? `<div class="card mb-2"><strong class="text-sm" style="color:var(--navy);">Category Expenses (${esc(st.month)}):</strong> <span class="text-sm text-muted">${st.category_expenses.map(c => `${esc(c.category)}: ${inr(c.amount)}`).join(' · ')}</span></div>` : ''}
  `;
}

async function loadTxTable() {
  const s = encodeURIComponent(document.getElementById('txSearch').value);
  const c = document.getElementById('txCat').value;
  const t = document.getElementById('txType').value;
  const sort = document.getElementById('txSort').value;
  const sd = document.getElementById('txStart').value;
  const ed = document.getElementById('txEnd').value;
  const minA = document.getElementById('txMin').value;
  const maxA = document.getElementById('txMax').value;
  const res = await api(`/api/transactions?search=${s}&category=${c}&tx_type=${t}&sort=${sort}&start_date=${sd}&end_date=${ed}&min_amount=${minA}&max_amount=${maxA}&per_page=40`);
  const rows = res.data;
  document.getElementById('txTableContainer').innerHTML = `
    <table>
      <thead><tr><th>Tx ID</th><th>Date</th><th>Merchant</th><th>Category</th><th>Description</th><th>Amount</th><th>Balance After</th><th>Actions</th></tr></thead>
      <tbody>
        ${rows.length ? rows.map(r => `
          <tr>
            <td><button class="btn btn-outline btn-sm" style="font-size:0.72rem;padding:3px 7px;" onclick="openTxDetail('${esc(r.tx_uid)}')">${esc(r.tx_uid)}</button></td>
            <td class="text-xs">${fmtDate(r.created_at)}</td>
            <td><strong>${esc(r.merchant_name)}</strong></td>
            <td>
              <select class="form-control" style="padding:4px 8px;font-size:0.78rem;width:130px;" onchange="updateTxCategory('${esc(r.tx_uid)}', this.value)">
                ${['food','shopping','travel','bills','entertainment','healthcare','other'].map(sl => `<option value="${sl}" ${r.category_slug===sl?'selected':''}>${sl.toUpperCase()}</option>`).join('')}
              </select>
            </td>
            <td>${esc(r.item_description)} ${r.notes?.length ? `<div class="text-xs text-muted">📝 ${esc(r.notes[0].note_text)}</div>` : ''}</td>
            <td style="font-weight:700;color:${r.direction==='credit'?'var(--success)':'var(--navy)'};">${r.direction==='credit'?'+':'-'}${inr(r.amount)}</td>
            <td>${inr(r.balance_after)}</td>
            <td class="flex gap-1">
              <button class="btn btn-outline btn-sm" onclick="openTxDetail('${esc(r.tx_uid)}')">Details</button>
              <a class="btn btn-outline btn-sm" href="/api/transactions/${esc(r.tx_uid)}/receipt" target="_blank">Receipt</a>
              <button class="btn btn-outline btn-sm" onclick="addMemoryNotePrompt('${esc(r.tx_uid)}')">📝</button>
            </td>
          </tr>`).join('') : '<tr><td colspan="8" class="empty-state">No matching transactions.</td></tr>'}
      </tbody>
    </table>
  `;
}

async function openTxDetail(txUid) {
  const res = await api(`/api/transactions/${encodeURIComponent(txUid)}`);
  const t = res.data;
  document.getElementById('txDetailBody').innerHTML = `
    <div class="kpi-value" style="font-size:1.6rem;">${t.direction==='credit'?'+':'-'}${inr(t.amount)}</div>
    <table class="mt-2">
      <tr><td>Transaction ID</td><td><code>${esc(t.tx_uid)}</code></td></tr>
      <tr><td>Date &amp; Time</td><td>${fmtDate(t.created_at)}</td></tr>
      <tr><td>Merchant / Recipient</td><td><strong>${esc(t.merchant_name)}</strong></td></tr>
      <tr><td>Description</td><td>${esc(t.item_description)}</td></tr>
      <tr><td>Category</td><td>${esc(t.category_name)}</td></tr>
      <tr><td>Payment Method</td><td>${esc(t.payment_method)}</td></tr>
      <tr><td>Status</td><td><span class="badge badge-green">${esc(t.status)}</span></td></tr>
      <tr><td>Remaining Wallet Balance</td><td><strong>${inr(t.balance_after)}</strong></td></tr>
    </table>
    <div class="flex gap-2 mt-3">
      <a class="btn btn-primary btn-sm" href="/api/transactions/${esc(t.tx_uid)}/receipt" target="_blank">⬇ Download Receipt</a>
      <button class="btn btn-outline btn-sm" onclick="document.getElementById('txDetailModal').classList.add('hidden');navigateTo('security')">Report Issue</button>
    </div>
  `;
  document.getElementById('txDetailModal').classList.remove('hidden');
}

async function updateTxCategory(txUid, slug) {
  try {
    await api('/api/ai/expense-category', 'POST', { tx_uid: txUid, category_slug: slug });
    showToast('Expense category saved', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}

async function addMemoryNotePrompt(txUid) {
  const note = prompt('Add a Money Memory note for ' + txUid + ':');
  if (!note) return;
  try {
    await api(`/api/transactions/${txUid}/note`, 'POST', { note_text: note, tags: 'memory' });
    showToast('Memory note saved', 'success');
    loadTxTable();
  } catch (err) { showToast(err.message, 'error'); }
}

// --- SPECIAL FEATURE: WHERE DID MY MONEY GO? ---
async function renderWhereDidMyMoneyGo() {
  setHeader('Where Did My Money Go?', 'PayFlow AI › Expense Breakdown', `<button class="btn btn-outline btn-sm" onclick="navigateTo('ai')">Ask Money Detective</button>`);
  const res = await api('/api/transactions/where-did-my-money-go');
  const d = res.data;

  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-3 mb-2">
      <div class="card"><div class="kpi-label">Total Wallet Inflows</div><div class="kpi-value" style="color:var(--success);">${inr(d.total_inflows)}</div></div>
      <div class="card"><div class="kpi-label">Total Spent Across Purchases</div><div class="kpi-value" style="color:var(--danger);">${inr(d.total_spent)}</div></div>
      <div class="card card-hero"><div class="kpi-label">Remaining Wallet Balance</div><div class="kpi-value">${inr(d.remaining_balance)}</div></div>
    </div>

    <div class="grid grid-2 mb-2">
      <div class="card">
        <strong style="color:var(--navy);">Category Totals (Calculated from Ledger)</strong>
        <div class="mt-2">
          ${d.category_totals.map(c => {
            const pct = d.total_spent ? (c.total / d.total_spent * 100).toFixed(1) : 0;
            return `<div class="mb-2">
              <div class="flex justify-between text-sm"><span><strong>${esc(c.category)}</strong></span><span>${inr(c.total)} (${pct}%)</span></div>
              <div class="progress mt-1"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>`;
          }).join('') || '<div class="empty-state">No expenses recorded yet.</div>'}
        </div>
      </div>
      <div class="card">
        <strong style="color:var(--navy);">Visual Expense Share</strong>
        <div style="height:260px;"><canvas id="wdmmgChart"></canvas></div>
      </div>
    </div>

    <div class="card">
      <strong style="color:var(--navy);">Every Rupee Accounted For</strong>
      <div class="table-wrap mt-2">
        <table>
          <thead><tr><th>Where Spent (Merchant)</th><th>What Purchased</th><th>Category</th><th>Amount</th><th>Date &amp; Time</th><th>Method</th><th>Status</th><th>Remaining Balance</th></tr></thead>
          <tbody>
            ${d.expenses.map(e => `
              <tr>
                <td><strong>${esc(e.merchant_name)}</strong></td>
                <td>${esc(e.what_purchased)}</td>
                <td><span class="badge badge-blue">${esc(e.category)}</span></td>
                <td style="font-weight:700;color:var(--danger);">-${inr(e.amount)}</td>
                <td class="text-xs">${fmtDate(e.date_time)}</td>
                <td class="text-xs">${esc(e.payment_method)}</td>
                <td><span class="badge badge-green">${esc(e.status)}</span></td>
                <td><strong>${inr(e.remaining_balance)}</strong></td>
              </tr>`).join('') || '<tr><td colspan="8" class="empty-state">No expenses yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
  if (d.category_totals.length) {
    renderDoughnutChart('wdmmgChart', d.category_totals.map(c => c.category), d.category_totals.map(c => c.total));
  }
}

// --- MODULE C: AI MONEY INTELLIGENCE ---
async function renderCustomerAI() {
  setHeader('AI Money Intelligence', 'PayFlow AI › AI Suite', `<a class="btn btn-outline btn-sm" href="/api/ai/monthly-report?download=html" target="_blank">⬇ Download Monthly AI Report</a>`);
  const [detRes, predRes, futRes, fhRes, offRes, fraudRes] = await Promise.all([
    api('/api/ai/spending-insights'),
    api('/api/ai/spending-prediction'),
    api('/api/ai/future-savings?monthly_saving=3000&annual_rate=6'),
    api('/api/ai/financial-health'),
    api('/api/ai/offers'),
    api('/api/ai/fraud-alerts'),
  ]);
  const det = detRes.data;
  const pred = predRes.data;
  const fut = futRes.data;
  const fh = fhRes.data;
  const offers = offRes.data;
  const fraud = fraudRes.data;

  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <div class="flex justify-between items-center"><strong style="color:var(--navy);">21. Money Detective</strong><span class="badge badge-blue">${esc(det.method)}</span></div>
        <ul class="text-sm mt-2" style="padding-left:18px;">
          ${det.insights.map(i => `<li style="margin-bottom:6px;">${esc(i)}</li>`).join('')}
        </ul>
        ${det.repeated_small_expenses.length ? `
          <div class="mt-2">
            <div class="text-xs font-bold text-muted">REPEATED SMALL EXPENSES SPOTTED</div>
            ${det.repeated_small_expenses.map(r => `<div class="flex justify-between text-sm mt-1"><span>${esc(r.merchant)} (${r.count}x)</span><strong>${inr(r.total)}</strong></div>`).join('')}
          </div>` : ''}
      </div>

      <div class="card">
        <div class="flex justify-between items-center"><strong style="color:var(--navy);">28. Financial Health Score</strong><span class="badge badge-green">${fh.score} / 100 (${esc(fh.tier)})</span></div>
        <p class="text-xs text-muted mt-1">${esc(fh.disclaimer)}</p>
        <div class="mt-2">
          ${fh.breakdown.map(b => `
            <div class="mb-2">
              <div class="flex justify-between text-xs"><strong>${esc(b.factor)}</strong><span>${b.score}/${b.max}</span></div>
              <div class="progress mt-1"><div class="progress-fill good" style="width:${(b.score/b.max)*100}%"></div></div>
              <div class="text-xs text-muted">${esc(b.detail)}</div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="grid grid-2 mt-3">
      <div class="card">
        <div class="flex justify-between items-center"><strong style="color:var(--navy);">24. Spending Predictor</strong><span class="badge badge-amber">${esc(pred.method)}</span></div>
        <div class="kpi-value mt-1">${inr(pred.predicted_next_month)}</div>
        <p class="text-xs text-muted">${esc(pred.disclaimer)}</p>
        <div style="height:220px;"><canvas id="predChart"></canvas></div>
      </div>

      <div class="card">
        <div class="flex justify-between items-center"><strong style="color:var(--navy);">25. Future Me — Savings Predictor</strong><span class="badge badge-blue">Estimate Only</span></div>
        <div class="grid grid-2 mt-2">
          <div class="form-group"><label class="form-label">Monthly Saving Assumption (₹)</label><input id="futMonthly" type="number" class="form-control" value="${fut.monthly_saving_assumption}"></div>
          <div class="form-group"><label class="form-label">Annual Return Assumption (%)</label><input id="futRate" type="number" class="form-control" value="${fut.annual_rate_assumption_pct}"></div>
        </div>
        <button class="btn btn-outline btn-sm" onclick="recalcFutureMe()">Recalculate Projection</button>
        <div id="futureMeResult" class="grid grid-3 mt-2">
          <div class="card" style="padding:12px;"><div class="text-xs text-muted">3 Months</div><strong>${inr(fut.projections['3_months'])}</strong></div>
          <div class="card" style="padding:12px;"><div class="text-xs text-muted">6 Months</div><strong>${inr(fut.projections['6_months'])}</strong></div>
          <div class="card" style="padding:12px;"><div class="text-xs text-muted">12 Months</div><strong>${inr(fut.projections['12_months'])}</strong></div>
        </div>
        <div style="height:150px;" class="mt-2"><canvas id="futureChart"></canvas></div>
        <p class="text-xs text-muted mt-1">${esc(fut.disclaimer)}</p>
      </div>
    </div>

    <div class="grid grid-2 mt-3">
      <div class="card">
        <strong style="color:var(--navy);">27. Spend Before You Buy</strong>
        <form class="mt-2" onsubmit="handleSpendBeforeBuy(event)">
          <div class="grid grid-3">
            <div class="form-group"><label class="form-label">Planned Item</label><input id="sbyItem" class="form-control" value="Wireless Headphones"></div>
            <div class="form-group"><label class="form-label">Category</label><select id="sbyCat" class="form-control"><option value="shopping">Shopping</option><option value="food">Food</option><option value="travel">Travel</option><option value="entertainment">Entertainment</option><option value="healthcare">Healthcare</option></select></div>
            <div class="form-group"><label class="form-label">Planned Cost (₹)</label><input id="sbyAmt" type="number" class="form-control" value="3500" required></div>
          </div>
          <button class="btn btn-primary btn-sm" type="submit">Evaluate Impact</button>
        </form>
        <div id="sbyOutput" class="mt-2"></div>
      </div>

      <div class="card">
        <strong style="color:var(--navy);">22 &amp; 23. AI Assistant &amp; Expense Classifier</strong>
        <div class="flex gap-2 mt-2">
          <input id="aiChatInput" class="form-control" placeholder="Ask: How much did I spend on food? or predict next month">
          <button class="btn btn-accent btn-sm" onclick="askAiAssistant()">Ask</button>
        </div>
        <div id="aiChatOut" class="text-sm mt-2"></div>
        <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;">
        <div class="flex gap-2">
          <input id="classifyInput" class="form-control" placeholder="Test ML classifier: e.g. Apollo pharmacy tablets">
          <button class="btn btn-outline btn-sm" onclick="testClassifier()">Classify</button>
        </div>
        <div id="classifyOut" class="text-xs text-muted mt-1"></div>
      </div>
    </div>

    <div class="grid grid-2 mt-3">
      <div class="card">
        <div class="flex justify-between items-center"><strong style="color:var(--navy);">29. Unusual Spending Detection</strong><span class="badge badge-amber">${esc(fraud.method)}</span></div>
        <p class="text-xs text-muted mt-1">${esc(fraud.disclaimer)}</p>
        ${fraud.stored_alerts.slice(0,3).map(a => `<div class="text-sm mt-2">• <strong>${esc(a.merchant_name || a.tx_uid)}</strong> (${inr(a.amount)}) — <span class="badge badge-red">${esc(a.risk_level)}</span> ${esc(a.reason)}</div>`).join('') || '<div class="text-sm text-muted mt-2">No unusual transactions flagged.</div>'}
        <button class="btn btn-outline btn-sm mt-2" onclick="navigateTo('security')">Review Alerts in Security</button>
      </div>
      <div class="card">
        <strong style="color:var(--navy);">30 &amp; 31. Personalised Offers &amp; Monthly AI Report</strong>
        ${offers.slice(0,3).map(o => `<div class="mt-2" style="padding-bottom:6px;border-bottom:1px solid var(--border);"><strong>${esc(o.title)}</strong> <span class="badge ${o.is_personalized_match?'badge-green':'badge-blue'}">${esc(o.discount_label)}</span><div class="text-xs text-muted">${esc(o.description)}</div></div>`).join('')}
        <a class="btn btn-primary btn-sm mt-2" href="/api/ai/monthly-report?download=html" target="_blank">⬇ Download Monthly AI Financial Report</a>
      </div>
    </div>
  `;

  if (pred.history.length) {
    renderBarOrLineChart('predChart', 'line',
      [...pred.history.map(h => h.month), 'Next Est.'],
      [{ label: 'Monthly Spend (₹)', data: [...pred.history.map(h => h.spent), pred.predicted_next_month], borderColor: '#002970', backgroundColor: 'rgba(0,186,242,0.2)', fill: true }]
    );
  }
  renderBarOrLineChart('futureChart', 'bar', ['3 Months', '6 Months', '12 Months'], [{ label: 'Projected Savings (₹ Est.)', data: [fut.projections['3_months'], fut.projections['6_months'], fut.projections['12_months']], backgroundColor: ['#0EA5E9', '#00BAF2', '#002970'] }]);
}

async function recalcFutureMe() {
  const m = document.getElementById('futMonthly').value;
  const r = document.getElementById('futRate').value;
  const res = await api(`/api/ai/future-savings?monthly_saving=${m}&annual_rate=${r}`);
  const p = res.data.projections;
  document.getElementById('futureMeResult').innerHTML = `
    <div class="card" style="padding:12px;"><div class="text-xs text-muted">3 Months</div><strong>${inr(p['3_months'])}</strong></div>
    <div class="card" style="padding:12px;"><div class="text-xs text-muted">6 Months</div><strong>${inr(p['6_months'])}</strong></div>
    <div class="card" style="padding:12px;"><div class="text-xs text-muted">12 Months</div><strong>${inr(p['12_months'])}</strong></div>
  `;
  renderBarOrLineChart('futureChart', 'bar', ['3 Months', '6 Months', '12 Months'], [{ label: 'Projected Savings (₹ Est.)', data: [p['3_months'], p['6_months'], p['12_months']], backgroundColor: ['#0EA5E9', '#00BAF2', '#002970'] }]);
}

async function handleSpendBeforeBuy(e) {
  e.preventDefault();
  const res = await api('/api/ai/spend-before-buy', 'POST', {
    item_name: document.getElementById('sbyItem').value,
    amount: document.getElementById('sbyAmt').value,
    category_slug: document.getElementById('sbyCat')?.value || 'shopping'
  });
  const d = res.data;
  document.getElementById('sbyOutput').innerHTML = `
    <div class="card" style="background:var(--blue-soft);padding:12px;">
      <strong>Verdict: ${esc(d.verdict)}</strong>
      <p class="text-sm mt-1 mb-0">${esc(d.suggestion)}</p>
    </div>`;
}

async function askAiAssistant() {
  const q = document.getElementById('aiChatInput').value;
  if (!q) return;
  const res = await api('/api/ai/assistant', 'POST', { question: q });
  document.getElementById('aiChatOut').innerHTML = `<div class="card" style="background:var(--bg);padding:10px;">${esc(res.data.answer)}</div>`;
}

async function testClassifier() {
  const txt = document.getElementById('classifyInput').value;
  if (!txt) return;
  const res = await api('/api/ai/expense-category', 'POST', { text: txt });
  document.getElementById('classifyOut').innerHTML = `Category: <strong>${esc(res.data.category_slug)}</strong> · Method: <code>${esc(res.data.method)}</code> · ${esc(res.data.confidence_note)}`;
}

// --- MODULE D: SAVINGS & MONEY MANAGEMENT ---
async function renderCustomerSavings(tab = 'goals') {
  setHeader('Savings & Money Management', 'PayFlow AI › Savings & Planning', '');
  const [goalsRes, chRes, budRes, subRes, billRes, famRes, splitRes, txRes] = await Promise.all([
    api('/api/savings/goals'),
    api('/api/savings/challenges'),
    api('/api/savings/budgets'),
    api('/api/savings/subscriptions'),
    api('/api/savings/bills'),
    api('/api/savings/family'),
    api('/api/savings/splits'),
    api('/api/transactions?per_page=25'),
  ]);

  document.getElementById('viewRoot').innerHTML = `
    <div class="tabs">
      <button class="tab-btn ${tab==='goals'?'active':''}" onclick="switchSavTab('goals',this)">Goals &amp; Emergency Shield</button>
      <button class="tab-btn ${tab==='challenges'?'active':''}" onclick="switchSavTab('challenges',this)">Saving Challenges</button>
      <button class="tab-btn ${tab==='budgets'?'active':''}" onclick="switchSavTab('budgets',this)">Smart Budgets</button>
      <button class="tab-btn ${tab==='subs'?'active':''}" onclick="switchSavTab('subs',this)">Subscriptions &amp; Bills</button>
      <button class="tab-btn ${tab==='family'?'active':''}" onclick="switchSavTab('family',this)">Family &amp; Split Smart</button>
      <button class="tab-btn ${tab==='memory'?'active':''}" onclick="switchSavTab('memory',this)">Money Memory Timeline</button>
    </div>

    <div id="sTab-goals" class="stab ${tab==='goals'?'':'hidden'}">
      <div class="grid grid-2">
        <div class="card">
          <strong style="color:var(--navy);">Create Savings Goal or Emergency Money Shield</strong>
          <form class="mt-2" onsubmit="createSavingsGoal(event)">
            <div class="form-group"><label class="form-label">Goal Name</label><input id="gName" class="form-control" required placeholder="e.g. Medical Emergency Shield"></div>
            <div class="grid grid-2">
              <div class="form-group"><label class="form-label">Type</label><select id="gType" class="form-control"><option value="standard">Standard Goal</option><option value="emergency_shield">Emergency Money Shield</option></select></div>
              <div class="form-group"><label class="form-label">Target (₹)</label><input id="gTarget" type="number" min="100" class="form-control" required value="15000"></div>
            </div>
            <button class="btn btn-primary btn-sm" type="submit">Create Goal</button>
          </form>
        </div>
        <div class="grid gap-2">
          ${goalsRes.data.map(g => `
            <div class="card">
              <div class="flex justify-between items-center">
                <strong>${esc(g.name)}</strong>
                <span class="badge ${g.goal_type==='emergency_shield'?'badge-amber':'badge-blue'}">${g.goal_type==='emergency_shield'?'Emergency Shield':'Goal'} · ${esc(g.status)}</span>
              </div>
              <div class="flex justify-between text-sm mt-1"><span>${inr(g.saved_amount)} saved</span><span>Target: ${inr(g.target_amount)} (${g.progress_pct}%)</span></div>
              <div class="progress mt-1"><div class="progress-fill good" style="width:${g.progress_pct}%"></div></div>
              ${g.shield_notice ? `<div class="text-xs text-muted mt-1">${esc(g.shield_notice)}</div>` : ''}
              <button class="btn btn-outline btn-sm mt-2" onclick="contributeGoal('${esc(g.goal_uid)}')">+ Earmark ₹500</button>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div id="sTab-challenges" class="stab ${tab==='challenges'?'':'hidden'}">
      <div class="card mb-2">
        <div class="flex justify-between items-center" style="flex-wrap:wrap;gap:10px;">
          <strong>Start a Preset or Custom Saving Challenge</strong>
          <div class="flex gap-2">
            <button class="btn btn-primary btn-sm" onclick="joinChallenge('daily_50')">+ ₹50/Day</button>
            <button class="btn btn-accent btn-sm" onclick="joinChallenge('daily_100')">+ ₹100/Day</button>
            <button class="btn btn-outline btn-sm" onclick="joinChallenge('weekly')">+ Weekly ₹500</button>
          </div>
        </div>
        <form class="flex gap-2 mt-2" style="flex-wrap:wrap;" onsubmit="createCustomChallenge(event)">
          <input id="chTitle" class="form-control" placeholder="Custom challenge title" style="flex:1;min-width:180px;" required>
          <input id="chStep" type="number" min="10" class="form-control" placeholder="Step ₹" style="width:110px;" required value="200">
          <input id="chSteps" type="number" min="2" class="form-control" placeholder="Days/Steps" style="width:110px;" required value="15">
          <button class="btn btn-outline btn-sm" type="submit">+ Create Custom</button>
        </form>
      </div>
      <div class="grid grid-2">
        ${chRes.data.map(c => `
          <div class="card">
            <div class="flex justify-between"><strong>${esc(c.title)}</strong><span class="badge badge-navy">${esc(c.badge_name)}</span></div>
            <p class="text-sm mt-1">${c.completed_steps} / ${c.target_steps} check-ins · Saved: <strong>${inr(c.total_saved)}</strong></p>
            <div class="progress"><div class="progress-fill" style="width:${c.progress_pct}%"></div></div>
            <button class="btn btn-primary btn-sm mt-2" onclick="checkinChallenge('${esc(c.challenge_uid)}')" ${c.status==='completed'?'disabled':''}>Record Check-In (+${inr(c.step_amount)})</button>
          </div>`).join('') || '<div class="card empty-state">No challenges joined yet — click a preset or create a custom challenge above.</div>'}
      </div>
    </div>

    <div id="sTab-budgets" class="stab ${tab==='budgets'?'':'hidden'}">
      <div class="grid grid-2">
        <div class="card">
          <strong style="color:var(--navy);">Set Monthly Budget Limit</strong>
          <form class="mt-2" onsubmit="saveBudget(event)">
            <div class="grid grid-2">
              <div class="form-group"><label class="form-label">Category</label>
                <select id="bCat" class="form-control"><option value="overall">Overall Monthly</option><option value="food">Food</option><option value="shopping">Shopping</option><option value="travel">Travel</option><option value="bills">Bills</option><option value="entertainment">Entertainment</option></select>
              </div>
              <div class="form-group"><label class="form-label">Limit (₹)</label><input id="bLim" type="number" class="form-control" required value="5000"></div>
            </div>
            <button class="btn btn-primary btn-sm" type="submit">Save Budget</button>
          </form>
        </div>
        <div class="grid gap-2">
          ${budRes.data.map(b => `
            <div class="card">
              <div class="flex justify-between"><strong>${esc(b.category_slug.toUpperCase())} (${esc(b.month_key)})</strong><span class="badge ${b.usage_pct>=100?'badge-red':(b.usage_pct>=80?'badge-amber':'badge-green')}">${esc(b.warning)}</span></div>
              <div class="flex justify-between text-sm mt-1"><span>Spent: ${inr(b.spent_amount)}</span><span>Limit: ${inr(b.limit_amount)} (Rem: ${inr(b.remaining_amount)})</span></div>
              <div class="progress mt-1"><div class="progress-fill ${b.usage_pct>=80?'warn':''}" style="width:${Math.min(100,b.usage_pct)}%"></div></div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div id="sTab-subs" class="stab grid grid-2 ${tab==='subs'?'':'hidden'}">
      <div class="card">
        <div class="flex justify-between items-center">
          <strong style="color:var(--navy);">35. Subscription Leak Detector</strong>
          <span class="badge badge-amber">${inr(subRes.data.annual_cost)}/yr</span>
        </div>
        <p class="text-xs text-muted mt-1">${esc(subRes.data.notice)}</p>
        <form class="flex gap-2 mt-2" style="flex-wrap:wrap;" onsubmit="addManualSub(event)">
          <input id="subName" class="form-control" placeholder="Service (e.g. Spotify)" style="flex:1;" required>
          <input id="subAmt" type="number" class="form-control" placeholder="₹" style="width:90px;" required>
          <input id="subDate" type="date" class="form-control" style="width:138px;" required>
          <button class="btn btn-primary btn-sm" type="submit">Add</button>
        </form>
        ${subRes.data.detected_candidates.length ? `<div class="demo-banner mt-2" style="flex-wrap:wrap;">Detected recurring: ${subRes.data.detected_candidates.map(dc => `<button class="btn btn-outline btn-sm" onclick="quickTrackSub('${esc(dc.merchant_name)}',${dc.amount})">+ Track ${esc(dc.merchant_name)} (${inr(dc.amount)})</button>`).join('')}</div>` : ''}
        ${subRes.data.subscriptions.map(s => `
          <div class="flex justify-between items-center mt-2" style="padding-bottom:8px;border-bottom:1px solid var(--border);">
            <div><strong>${esc(s.merchant_name)}</strong><div class="text-xs text-muted">Renews ${esc(s.next_renewal_date)} · ${inr(s.amount)}/${esc(s.billing_cycle)}</div></div>
            <button class="btn btn-outline btn-sm" onclick="remindCancelSub('${esc(s.sub_uid)}')">${s.status==='cancel_reminded'?'Reminded':'Cancel Reminder'}</button>
          </div>`).join('') || '<p class="text-sm text-muted mt-2">No subscriptions tracked yet.</p>'}
      </div>
      <div class="card">
        <strong style="color:var(--navy);">36. Smart Bill Calendar &amp; Quick Bill Pay</strong>
        <div class="flex gap-1 mt-2" style="flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" type="button" onclick="quickAddBill('House Rent', 12000)">+ Rent</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="quickAddBill('Electricity Bill', 1450)">+ Electricity</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="quickAddBill('Water Bill', 350)">+ Water</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="quickAddBill('Fiber Broadband', 999)">+ Broadband</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="quickAddBill('Mobile Recharge', 499)">+ Mobile</button>
        </div>
        <form class="flex gap-2 mt-2" onsubmit="addBillReminder(event)">
          <input id="billName" class="form-control" placeholder="Biller (e.g. Rent / Electricity)" required>
          <input id="billAmt" type="number" class="form-control" placeholder="₹" style="width:95px;" required>
          <input id="billDate" type="date" class="form-control" style="width:140px;" required>
          <button class="btn btn-primary btn-sm" type="submit">Add</button>
        </form>
        ${billRes.data.map(b => `
          <div class="flex justify-between items-center mt-2" style="padding-bottom:8px;border-bottom:1px solid var(--border);">
            <div><strong>${esc(b.biller_name)}</strong><div class="text-xs text-muted">Due ${esc(b.due_date)} · ${inr(b.amount)}</div></div>
            ${b.status==='paid' ? '<span class="badge badge-green">Paid</span>' : `<button class="btn btn-accent btn-sm" onclick="payBillDemo('${esc(b.bill_uid)}')">Pay Now (Demo)</button>`}
          </div>`).join('')}
      </div>
    </div>

    <div id="sTab-family" class="stab grid grid-2 ${tab==='family'?'':'hidden'}">
      <div class="card">
        <strong style="color:var(--navy);">37. Family Wallet Planner (Demo)</strong>
        <form class="mt-2" onsubmit="createFamilyGroup(event)">
          <div class="grid grid-2">
            <input id="famName" class="form-control" placeholder="Family Group Name" required>
            <input id="famBudget" type="number" class="form-control" placeholder="Monthly Budget ₹" value="25000" required>
          </div>
          <input id="famMember" class="form-control mt-1" placeholder="Member Name (e.g. Spouse / Parent)" required>
          <button class="btn btn-primary btn-sm mt-1" type="submit">Create Family Group</button>
        </form>
        ${famRes.data.map(f => `
          <div class="card mt-2" style="padding:12px;">
            <div><strong>${esc(f.name)}</strong> · Household Budget: ${inr(f.household_budget)}</div>
            <div class="text-xs text-muted">Members: ${f.members.map(m => `${esc(m.member_name)} (${inr(m.contribution_amount)})`).join(', ')}</div>
          </div>`).join('')}
      </div>
      <div class="card">
        <strong style="color:var(--navy);">39. Split Smart — Group Expense Splitter</strong>
        <form class="mt-2" onsubmit="createSplit(event)">
          <div class="grid grid-2">
            <input id="spTitle" class="form-control" placeholder="Expense title" required>
            <input id="spAmt" type="number" class="form-control" placeholder="Total ₹" required>
          </div>
          <input id="spMembers" class="form-control mt-1" placeholder="Members comma-separated: Aarav, Priya, Kabir" required>
          <button class="btn btn-primary btn-sm mt-1" type="submit">Split Equally</button>
        </form>
        ${splitRes.data.map(s => `
          <div class="card mt-2" style="padding:12px;">
            <div class="flex justify-between"><strong>${esc(s.title)} (${inr(s.total_amount)})</strong><span class="badge ${s.status==='settled'?'badge-green':'badge-amber'}">${esc(s.status)}</span></div>
            <div class="text-xs text-muted mt-1">Paid by ${esc(s.paid_by_name)} · ${s.participants.map(p => `${esc(p.name)}: ${inr(p.share)}${p.owes_to && !p.settled ? ' (owes ' + esc(p.owes_to) + ')' : ''}`).join(' | ')}</div>
            ${s.status!=='settled' ? `<button class="btn btn-outline btn-sm mt-1" onclick="settleSplit('${esc(s.expense_uid)}')">Mark Settled</button>` : ''}
          </div>`).join('')}
      </div>
    </div>

    <div id="sTab-memory" class="stab card ${tab==='memory'?'':'hidden'}">
      <div class="flex justify-between items-center mb-2">
        <strong style="color:var(--navy);">38. Money Memory — Financial Timeline</strong>
        <input id="memFilter" class="form-control" style="width:240px;" placeholder="Filter timeline..." oninput="filterMoneyMemory(this.value)">
      </div>
      <div id="moneyMemoryList">
        ${txRes.data.map(t => `
          <div class="mem-row flex justify-between items-center mt-2" data-mem="${esc((t.merchant_name + ' ' + t.item_description + ' ' + t.amount).toLowerCase())}" style="padding-bottom:10px;border-bottom:1px solid var(--border);">
            <div>
              <strong>${esc(t.merchant_name)}</strong> · <span class="text-sm">${esc(t.item_description)}</span>
              <div class="text-xs text-muted">${fmtDate(t.created_at)} · ${inr(t.amount)}</div>
              ${t.notes?.length ? t.notes.map(n => `<div class="text-xs" style="color:var(--navy);">📝 ${esc(n.note_text)}</div>`).join('') : ''}
            </div>
            <button class="btn btn-outline btn-sm" onclick="addMemoryNoteFromTab('${esc(t.tx_uid)}')">+ Add Note</button>
          </div>`).join('') || '<div class="empty-state">Make a wallet payment to start your Money Memory timeline.</div>'}
      </div>
    </div>
  `;
}

function switchSavTab(tab, btn) {
  document.querySelectorAll('.stab').forEach(e => e.classList.add('hidden'));
  document.getElementById('sTab-' + tab).classList.remove('hidden');
  btn.parentElement.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

async function createSavingsGoal(e) {
  e.preventDefault();
  try {
    await api('/api/savings/goals', 'POST', { name: document.getElementById('gName').value, goal_type: document.getElementById('gType').value, target_amount: document.getElementById('gTarget').value });
    showToast('Goal created', 'success'); renderCustomerSavings('goals');
  } catch (err) { showToast(err.message, 'error'); }
}
async function contributeGoal(uid) {
  try { await api(`/api/savings/goals/${uid}/contribute`, 'POST', { amount: 500 }); showToast('Earmarked ₹500', 'success'); renderCustomerSavings('goals'); }
  catch (err) { showToast(err.message, 'error'); }
}
async function joinChallenge(cadence) {
  try { await api('/api/savings/challenges', 'POST', { cadence }); showToast('Challenge joined!', 'success'); renderCustomerSavings('challenges'); }
  catch (err) { showToast(err.message, 'error'); }
}
async function createCustomChallenge(e) {
  e.preventDefault();
  try {
    await api('/api/savings/challenges', 'POST', {
      cadence: 'custom',
      title: document.getElementById('chTitle').value,
      step_amount: document.getElementById('chStep').value,
      target_steps: document.getElementById('chSteps').value,
    });
    showToast('Custom challenge created!', 'success'); renderCustomerSavings('challenges');
  } catch (err) { showToast(err.message, 'error'); }
}
async function checkinChallenge(uid) {
  try { await api(`/api/savings/challenges/${uid}/checkin`, 'POST', {}); showToast('Check-in recorded!', 'success'); renderCustomerSavings('challenges'); }
  catch (err) { showToast(err.message, 'error'); }
}
async function saveBudget(e) {
  e.preventDefault();
  try { await api('/api/savings/budgets', 'POST', { category_slug: document.getElementById('bCat').value, limit_amount: document.getElementById('bLim').value }); showToast('Budget saved', 'success'); renderCustomerSavings('budgets'); }
  catch (err) { showToast(err.message, 'error'); }
}
async function addManualSub(e) {
  e.preventDefault();
  try {
    await api('/api/savings/subscriptions', 'POST', {
      merchant_name: document.getElementById('subName').value,
      amount: document.getElementById('subAmt').value,
      next_renewal_date: document.getElementById('subDate').value,
      billing_cycle: 'monthly',
    });
    showToast('Subscription added', 'success'); renderCustomerSavings('subs');
  } catch (err) { showToast(err.message, 'error'); }
}
async function quickTrackSub(name, amt) {
  const nextDate = new Date(Date.now() + 25 * 86400000).toISOString().slice(0, 10);
  await api('/api/savings/subscriptions', 'POST', { merchant_name: name, amount: amt, next_renewal_date: nextDate, is_auto_detected: true });
  showToast(`Tracking ${name}`, 'success'); renderCustomerSavings('subs');
}
async function remindCancelSub(uid) {
  await api(`/api/savings/subscriptions/${uid}/remind-cancel`, 'POST', {}); showToast('Cancellation reminder scheduled', 'success'); renderCustomerSavings('subs');
}
async function quickAddBill(name, amt) {
  const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  try {
    await api('/api/savings/bills', 'POST', { biller_name: name, amount: amt, due_date: due, category_slug: 'bills' });
    showToast(`${name} bill added`, 'success'); renderCustomerSavings('subs');
  } catch (err) { showToast(err.message, 'error'); }
}
async function addBillReminder(e) {
  e.preventDefault();
  try { await api('/api/savings/bills', 'POST', { biller_name: document.getElementById('billName').value, amount: document.getElementById('billAmt').value, due_date: document.getElementById('billDate').value }); showToast('Bill added', 'success'); renderCustomerSavings('subs'); }
  catch (err) { showToast(err.message, 'error'); }
}
async function payBillDemo(uid) {
  try { await api(`/api/savings/bills/${uid}/pay`, 'POST', {}); showToast('Bill paid from wallet (Demo)', 'success'); renderCustomerSavings('subs'); }
  catch (err) { showToast(err.message, 'error'); }
}
async function createFamilyGroup(e) {
  e.preventDefault();
  try {
    await api('/api/savings/family', 'POST', {
      name: document.getElementById('famName').value,
      household_budget: document.getElementById('famBudget').value,
      members: [{ name: document.getElementById('famMember').value, role_label: 'member', contribution: 5000 }]
    });
    showToast('Family group created', 'success'); renderCustomerSavings('family');
  } catch (err) { showToast(err.message, 'error'); }
}
async function createSplit(e) {
  e.preventDefault();
  const members = document.getElementById('spMembers').value.split(',').map(s => s.trim()).filter(Boolean);
  try { await api('/api/savings/splits', 'POST', { title: document.getElementById('spTitle').value, total_amount: document.getElementById('spAmt').value, members }); showToast('Split created', 'success'); renderCustomerSavings('family'); }
  catch (err) { showToast(err.message, 'error'); }
}
async function settleSplit(uid) {
  await api(`/api/savings/splits/${uid}/settle`, 'POST', {}); showToast('Split settled', 'success'); renderCustomerSavings('family');
}
function filterMoneyMemory(q) {
  const needle = (q || '').toLowerCase();
  document.querySelectorAll('.mem-row').forEach(el => {
    el.classList.toggle('hidden', needle && !el.dataset.mem.includes(needle));
  });
}
async function addMemoryNoteFromTab(txUid) {
  const note = prompt('Add a Money Memory note for ' + txUid + ':');
  if (!note) return;
  await api(`/api/transactions/${txUid}/note`, 'POST', { note_text: note, tags: 'timeline' });
  showToast('Memory note saved', 'success'); renderCustomerSavings('memory');
}

// --- MODULE E: BFSI FINANCIAL SERVICES ---
async function renderCustomerBFSI() {
  setHeader('BFSI Financial Services Hub', 'PayFlow AI › BFSI Gateway', '');
  const [prodRes, eduRes, insRes] = await Promise.all([
    api('/api/bfsi/products'),
    api('/api/bfsi/education'),
    api('/api/bfsi/insights'),
  ]);
  const prods = prodRes.data;
  const edu = eduRes.data;
  const ins = insRes.data;

  document.getElementById('viewRoot').innerHTML = `
    <div class="demo-banner mb-2">${esc(ins.disclaimer)}</div>
    <div class="card mb-3">
      <strong style="color:var(--navy);">44. Personal Financial Insights</strong>
      <div class="grid grid-3 mt-2">
        <div><span class="text-xs text-muted">Wallet Balance</span><div class="font-bold">${inr(ins.wallet_balance)}</div></div>
        <div><span class="text-xs text-muted">Wellness Score (Educational)</span><div class="font-bold">${ins.wellness_score}/100 (${esc(ins.wellness_tier)})</div></div>
        <div><span class="text-xs text-muted">Emergency Shield</span><div class="font-bold">${inr(ins.emergency_shield_saved)}</div></div>
      </div>
      <ul class="text-sm mt-2" style="padding-left:18px;">${ins.responsible_suggestions.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    </div>

    <h3 style="color:var(--navy);">40, 41 &amp; 42. Credit, Insurance &amp; Investment Discovery (Demo Educational Cards)</h3>
    <div class="grid grid-3">
      ${prods.map(p => `
        <div class="card">
          <div class="flex justify-between"><span class="badge badge-blue">${esc(p.pillar_category.toUpperCase())}</span><span class="badge badge-amber">DEMO LISTING</span></div>
          <h4 style="margin:10px 0 6px;color:var(--navy);">${esc(p.title)}</h4>
          <p class="text-sm text-muted">${esc(p.summary)}</p>
          <div class="text-xs mt-1"><strong>Terms:</strong> ${esc(p.key_terms)}</div>
          <div class="text-xs text-muted mt-1">${esc(p.educational_disclaimer)}</div>
          <button class="btn btn-outline btn-sm mt-2" onclick="engageBfsi('${esc(p.product_uid)}')">Explore Guide (${p.engagement_count})</button>
        </div>`).join('')}
    </div>

    <div class="card mt-3">
      <strong style="color:var(--navy);">43. Financial Education Lessons</strong>
      <div class="grid grid-2 mt-2">
        ${edu.map(l => `
          <div class="card" style="padding:14px;">
            <span class="badge badge-navy">${esc(l.topic)}</span>
            <h4 style="margin:8px 0 4px;">${esc(l.title)}</h4>
            <p class="text-sm text-muted">${esc(l.summary)}</p>
            <div class="text-xs" style="color:var(--navy);"><strong>Tip:</strong> ${esc(l.action_tip)}</div>
          </div>`).join('')}
      </div>
    </div>
  `;
}

async function engageBfsi(uid) {
  await api(`/api/bfsi/engage/${uid}`, 'POST', {});
  showToast('Educational BFSI guide opened (Demo)', 'info');
  renderCustomerBFSI();
}

// --- MODULE G: SECURITY & TRUST ---
async function renderCustomerSecurity() {
  setHeader('Security, Fraud & Trust', 'PayFlow AI › Security', '');
  const [fraudRes, sessRes, dispRes] = await Promise.all([
    api('/api/ai/fraud-alerts'),
    api('/api/auth/sessions'),
    api('/api/transactions/disputes'),
  ]);
  const f = fraudRes.data;

  document.getElementById('viewRoot').innerHTML = `
    <div class="demo-banner mb-2">${esc(f.disclaimer)}</div>
    <div class="grid grid-2">
      <div class="card">
        <strong style="color:var(--navy);">53 &amp; 55. Suspicious Payment Alerts (${esc(f.method)})</strong>
        ${f.stored_alerts.length ? f.stored_alerts.map(a => `
          <div class="card mt-2" style="padding:12px;border-color:${a.status==='open'?'var(--danger)':'var(--border)'};">
            <div class="flex justify-between"><strong>${esc(a.merchant_name || a.tx_uid)} · ${inr(a.amount)}</strong><span class="badge badge-red">Risk ${a.risk_score}/100</span></div>
            <p class="text-xs text-muted mt-1">${esc(a.reason)}</p>
            ${a.status==='open' ? `
              <div class="flex gap-2 mt-1">
                <button class="btn btn-outline btn-sm" onclick="reviewFraud('${esc(a.alert_uid)}','confirmed_safe')">Mark Safe</button>
                <button class="btn btn-danger btn-sm" onclick="reviewFraud('${esc(a.alert_uid)}','reported_fraud')">Report Fraud</button>
              </div>` : `<span class="badge badge-green">${esc(a.status)}</span>`}
          </div>`).join('') : '<p class="text-sm text-muted mt-2">No open alerts.</p>'}
      </div>

      <div class="card">
        <strong style="color:var(--navy);">54. Scam Awareness Assistant</strong>
        <p class="text-xs text-muted">Paste any suspicious SMS, WhatsApp message, or payment prompt to inspect common scam patterns.</p>
        <textarea id="scamInput" class="form-control" rows="3" placeholder="e.g. Urgent: Your KYC is suspended, click bit.ly/verify and share OTP"></textarea>
        <button class="btn btn-primary btn-sm mt-2" onclick="checkScam()">Analyze Message</button>
        <div id="scamOut" class="mt-2"></div>
        <div class="text-xs text-muted mt-2" style="border-top:1px solid var(--border);padding-top:8px;">
          <strong>Common Payment Scams:</strong> (1) Fake KYC suspension links, (2) "Enter PIN to receive money" collect fraud, (3) Screen-sharing remote support apps, (4) Lottery/cashback claim links.
        </div>
      </div>
    </div>

    <div class="grid grid-2 mt-3">
      <div class="card">
        <strong style="color:var(--navy);">57. Login &amp; Device Security</strong>
        ${sessRes.data.map(s => `
          <div class="flex justify-between items-center mt-2" style="border-bottom:1px solid var(--border);padding-bottom:6px;">
            <div><div class="text-xs"><strong>${esc(s.ip_address)}</strong> ${s.is_current?'<span class="badge badge-green">Current</span>':''}</div><div class="text-xs text-muted">${esc(s.device_info.slice(0,48))}</div></div>
            ${s.is_active && !s.is_current ? `<button class="btn btn-outline btn-sm" onclick="revokeSession('${esc(s.session_uid)}')">Revoke</button>` : `<span class="text-xs text-muted">${s.is_active?'Active':'Revoked'}</span>`}
          </div>`).join('')}
      </div>

      <div class="card">
        <strong style="color:var(--navy);">58. Report a Transaction / Disputes</strong>
        <form class="mt-2" onsubmit="submitDispute(event)">
          <input id="dispTx" class="form-control mb-2" placeholder="Transaction ID (Optional, e.g. TXN-...)">
          <input id="dispSubj" class="form-control mb-2" placeholder="Subject" required>
          <textarea id="dispDesc" class="form-control mb-2" rows="2" placeholder="Describe the issue..." required></textarea>
          <button class="btn btn-primary btn-sm" type="submit">Submit Support Ticket</button>
        </form>
        ${dispRes.data.map(d => `<div class="text-xs mt-2"><strong>${esc(d.ticket_uid)}</strong>: ${esc(d.subject)} <span class="badge badge-blue">${esc(d.status)}</span></div>`).join('')}
      </div>
    </div>
  `;
}

async function reviewFraud(uid, status) {
  await api(`/api/ai/fraud-alerts/${uid}/review`, 'POST', { status });
  showToast('Alert reviewed', 'success');
  renderCustomerSecurity();
}
async function checkScam() {
  const res = await api('/api/ai/scam-check', 'POST', { message: document.getElementById('scamInput').value });
  const d = res.data;
  document.getElementById('scamOut').innerHTML = `<div class="card" style="padding:10px;background:var(--bg);"><strong>Risk: ${esc(d.risk_level.toUpperCase())}</strong><p class="text-xs mt-1">${esc(d.advice)}</p>${d.flags_detected.map(fl=>`<div class="text-xs" style="color:var(--danger);">• ${esc(fl)}</div>`).join('')}</div>`;
}
async function revokeSession(uid) {
  await api(`/api/auth/sessions/${uid}/revoke`, 'POST', {}); showToast('Session revoked', 'success'); renderCustomerSecurity();
}
async function submitDispute(e) {
  e.preventDefault();
  await api('/api/transactions/disputes', 'POST', { tx_uid: document.getElementById('dispTx').value, subject: document.getElementById('dispSubj').value, description: document.getElementById('dispDesc').value });
  showToast('Support dispute logged', 'success'); renderCustomerSecurity();
}

// --- REWARDS & PROFILE ---
async function renderCustomerRewards() {
  setHeader('Rewards & Offers', 'PayFlow AI › Rewards', '');
  const [rRes, oRes] = await Promise.all([api('/api/rewards'), api('/api/ai/offers')]);
  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <strong style="color:var(--navy);">Your Wallet Rewards</strong>
        ${rRes.data.map(r => `
          <div class="flex justify-between items-center mt-2" style="padding-bottom:8px;border-bottom:1px solid var(--border);">
            <div><strong>${esc(r.title)}</strong><div class="text-xs text-muted">${r.points_value} pts · ${inr(r.cashback_amount)}</div></div>
            ${r.status==='available' ? `<button class="btn btn-accent btn-sm" onclick="redeemReward('${esc(r.reward_uid)}')">Redeem to Wallet</button>` : '<span class="badge badge-green">Redeemed</span>'}
          </div>`).join('') || '<div class="empty-state">Complete challenges or merchant payments to earn rewards!</div>'}
      </div>
      <div class="card">
        <strong style="color:var(--navy);">Personalised Partner Offers (Demo)</strong>
        ${oRes.data.map(o => `<div class="mt-2" style="padding-bottom:8px;border-bottom:1px solid var(--border);"><strong>${esc(o.title)}</strong> <span class="badge badge-blue">${esc(o.discount_label)}</span><div class="text-xs text-muted">${esc(o.description)}</div></div>`).join('')}
      </div>
    </div>
  `;
}

async function redeemReward(uid) {
  const res = await api(`/api/rewards/${uid}/redeem`, 'POST', {});
  showToast(res.message, 'success');
  renderCustomerRewards();
}

async function renderUserProfile() {
  setHeader('Profile & Security Settings', 'PayFlow AI › Profile', `<button class="btn btn-outline btn-sm" onclick="document.getElementById('onboardingModal').classList.remove('hidden')">Guided Setup Wizard</button>`);
  const res = await api('/api/auth/me');
  const u = res.data;
  const initials = (u.full_name || 'U').split(' ').map(s => s[0]).join('').slice(0,2).toUpperCase();
  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <div class="flex items-center gap-3 mb-2">
          <div id="avatarPreview" style="width:60px;height:60px;border-radius:50%;background:var(--navy);color:#fff;display:grid;place-items:center;font-weight:800;font-size:1.2rem;overflow:hidden;">
            ${u.profile.avatar_url ? `<img src="${esc(u.profile.avatar_url)}" style="width:100%;height:100%;object-fit:cover;">` : esc(initials)}
          </div>
          <div>
            <strong style="color:var(--navy);">${esc(u.full_name)}</strong>
            <div class="text-xs text-muted">${esc(u.email)} · ${esc(u.mobile)}</div>
            <label class="btn btn-outline btn-sm mt-1" style="cursor:pointer;">Upload Photo (Demo)<input type="file" accept="image/*" class="hidden" onchange="previewAvatarUpload(event)"></label>
          </div>
        </div>
        <form class="mt-2" onsubmit="saveProfile(event)">
          <div class="form-group"><label class="form-label">Full Name</label><input id="pName" class="form-control" value="${esc(u.full_name)}"></div>
          <div class="grid grid-2">
            <div class="form-group"><label class="form-label">City</label><input id="pCity" class="form-control" value="${esc(u.profile.city)}"></div>
            <div class="form-group"><label class="form-label">Occupation</label><input id="pOcc" class="form-control" value="${esc(u.profile.occupation)}"></div>
          </div>
          <div class="form-group"><label class="form-label">Primary Goal</label><input id="pGoal" class="form-control" value="${esc(u.profile.primary_goal)}"></div>
          <div class="form-group"><label class="form-label">Spending Preference</label><input id="pPref" class="form-control" value="${esc(u.profile.spending_preference)}"></div>
          <div class="flex gap-3 mb-2 text-sm">
            <label><input type="checkbox" id="pNotif" ${u.profile.notifications_enabled?'checked':''}> Notifications Enabled</label>
            <label><input type="checkbox" id="p2fa" ${u.profile.two_factor_demo_enabled?'checked':''}> Demo 2FA Prompt</label>
          </div>
          <button class="btn btn-primary btn-sm" type="submit">Update Profile</button>
        </form>
      </div>
      <div class="card">
        <strong style="color:var(--navy);">OTP Verification &amp; Password Security</strong>
        <p class="text-sm mt-1">Mobile: <strong>${esc(u.mobile)}</strong> · Status: <span class="badge ${u.is_verified?'badge-green':'badge-amber'}">${u.is_verified?'Verified (Demo)':'Unverified'}</span></p>
        <div class="card mt-2" style="padding:12px;background:var(--bg);">
          <div class="text-xs font-bold" style="color:var(--navy);">3. Simulated Demo OTP Verification</div>
          <div class="flex gap-2 mt-1">
            <button class="btn btn-outline btn-sm" type="button" onclick="sendProfileOtp('${esc(u.mobile)}')">Send Demo OTP</button>
            <input id="profOtpCode" class="form-control" placeholder="6-digit OTP" style="width:120px;">
            <button class="btn btn-accent btn-sm" type="button" onclick="verifyProfileOtp('${esc(u.mobile)}')">Verify</button>
          </div>
          <div id="profOtpPreview" class="text-xs text-muted mt-1"></div>
        </div>
        <form class="mt-3" onsubmit="updatePassword(event)">
          <div class="form-group"><label class="form-label">Current Password</label><input id="pwCur" type="password" class="form-control" required></div>
          <div class="form-group"><label class="form-label">New Password</label><input id="pwNew" type="password" minlength="6" class="form-control" required></div>
          <button class="btn btn-outline btn-sm" type="submit">Update Password</button>
        </form>
      </div>
    </div>
  `;
}

let _uploadedAvatarData = null;
function previewAvatarUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (String(reader.result).length < 240) { return; }
    _uploadedAvatarData = reader.result;
    document.getElementById('avatarPreview').innerHTML = `<img src="${reader.result}" style="width:100%;height:100%;object-fit:cover;">`;
    showToast('Photo preview ready — click Update Profile to save', 'info');
  };
  reader.readAsDataURL(file);
}

async function sendProfileOtp(target) {
  const res = await api('/api/auth/otp/send', 'POST', { target });
  const d = res.data;
  document.getElementById('profOtpPreview').innerHTML = d.delivery_channel === 'smtp_email'
    ? `Verification code emailed to <strong>${esc(d.target)}</strong>`
    : `Security Inbox: Your 6-digit verification code is <strong>${esc(d.otp_code)}</strong> (valid 10 mins)`;
}
async function verifyProfileOtp(target) {
  try {
    await api('/api/auth/otp/verify', 'POST', { target, otp_code: document.getElementById('profOtpCode').value });
    showToast('Account verified (Demo)!', 'success');
    renderUserProfile();
  } catch (err) { showToast(err.message, 'error'); }
}

async function saveProfile(e) {
  e.preventDefault();
  const payload = {
    full_name: document.getElementById('pName').value,
    city: document.getElementById('pCity').value,
    occupation: document.getElementById('pOcc').value,
    primary_goal: document.getElementById('pGoal').value,
    spending_preference: document.getElementById('pPref').value,
    notifications_enabled: document.getElementById('pNotif').checked,
    two_factor_demo_enabled: document.getElementById('p2fa').checked,
  };
  if (_uploadedAvatarData && _uploadedAvatarData.length <= 240) payload.avatar_url = _uploadedAvatarData;
  await api('/api/auth/profile', 'PUT', payload);
  showToast('Profile saved', 'success');
}

async function updatePassword(e) {
  e.preventDefault();
  try {
    await api('/api/auth/password', 'POST', { current_password: document.getElementById('pwCur').value, new_password: document.getElementById('pwNew').value });
    showToast('Password updated', 'success');
  } catch (err) { showToast(err.message, 'error'); }
}
