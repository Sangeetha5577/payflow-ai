// Merchant & Platform Ecosystem Portal (Module F)

async function renderMerchantDashboard() {
  const [dashRes, profRes] = await Promise.all([api('/api/merchant/dashboard'), api('/api/merchant/profile')]);
  const d = dashRes.data;
  const p = profRes.data;
  const isPlatform = p.platform_type !== 'retail';
  setHeader(
    isPlatform ? `${p.platform_type.toUpperCase()} Platform Dashboard (${p.business_name})` : `Merchant Dashboard (${p.business_name})`,
    `PayFlow AI › ${isPlatform ? 'Creator & Gig Platform' : 'Merchant Ecosystem'}`,
    isPlatform
      ? `<button class="btn btn-primary btn-sm" onclick="navigateTo('merchant_payouts')">💸 Run Creator / Gig Payouts</button>`
      : `<button class="btn btn-primary btn-sm" onclick="navigateTo('merchant_collect')">+ Collect Payment</button>`
  );

  document.getElementById('viewRoot').innerHTML = `
    <div class="demo-banner mb-2">Merchant Ecosystem (${esc(p.platform_type.toUpperCase())}) · Handle: <code>${esc(p.upi_handle_demo)}</code> · Status: <strong>${esc(p.verification_status)}</strong></div>
    <div class="grid grid-4">
      <div class="card card-hero"><div class="kpi-label">Merchant Wallet Balance</div><div class="kpi-value">${inr(d.wallet_balance)}</div></div>
      <div class="card"><div class="kpi-label">Total Collections</div><div class="kpi-value" style="color:var(--success);">${inr(d.total_collections)}</div></div>
      <div class="card"><div class="kpi-label">Total Payouts</div><div class="kpi-value">${inr(d.total_payouts)}</div></div>
      <div class="card"><div class="kpi-label">Transactions / Customers</div><div class="kpi-value">${d.transaction_count} / ${d.active_customers}</div></div>
    </div>

    <div class="grid grid-2 mt-3">
      <div class="card">
        <strong style="color:var(--navy);">Daily Sales Collections</strong>
        <div style="height:260px;"><canvas id="merchSalesChart"></canvas></div>
      </div>
      <div class="card">
        <strong style="color:var(--navy);">Recent Incoming Customer Payments</strong>
        <div class="table-wrap mt-2">
          <table>
            <thead><tr><th>Tx ID</th><th>Description</th><th>Amount</th><th>Date</th></tr></thead>
            <tbody>
              ${d.recent_activity.map(t => `
                <tr><td><code class="text-xs">${esc(t.tx_uid)}</code></td><td>${esc(t.description)}</td><td style="color:var(--success);font-weight:700;">+${inr(t.amount)}</td><td class="text-xs">${fmtDate(t.created_at)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty-state">No collections yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  if (d.sales_chart.length) {
    renderBarOrLineChart('merchSalesChart', 'bar', d.sales_chart.map(s => s.date), [{ label: 'Collections (₹)', data: d.sales_chart.map(s => s.amount), backgroundColor: '#00BAF2' }]);
  }
}

async function renderMerchantCollect() {
  setHeader('Payment Collection (Links & QR)', 'PayFlow AI › Payment Collection', '');
  const res = await api('/api/merchant/payment-request');
  document.getElementById('viewRoot').innerHTML = `
    <div class="demo-banner mb-2">Simulated Demo Payment Collection — generated links &amp; Request UIDs can be paid via Customer Scan &amp; Pay.</div>
    <div class="grid grid-2">
      <div class="card">
        <strong style="color:var(--navy);">Create Demo Payment Request</strong>
        <form class="mt-2" onsubmit="createPaymentReq(event)">
          <div class="form-group"><label class="form-label">Order / Invoice Title</label><input id="prTitle" class="form-control" required placeholder="e.g. Monthly Subscription / Order #104"></div>
          <div class="grid grid-2">
            <div class="form-group"><label class="form-label">Amount (₹)</label><input id="prAmt" type="number" min="1" step="0.01" class="form-control" required value="499"></div>
            <div class="form-group"><label class="form-label">Customer Email (Optional)</label><input id="prEmail" class="form-control" placeholder="customer@payflow.demo"></div>
          </div>
          <button class="btn btn-primary btn-sm" type="submit">Generate Demo Link &amp; QR</button>
        </form>
      </div>
      <div class="card">
        <strong style="color:var(--navy);">Active &amp; Past Payment Requests</strong>
        ${res.data.map(r => `
          <div class="card mt-2" style="padding:12px;">
            <div class="flex justify-between"><strong>${esc(r.title)} · ${inr(r.amount)}</strong><span class="badge ${r.status==='paid'?'badge-green':'badge-amber'}">${esc(r.status)}</span></div>
            <div class="text-xs text-muted mt-1">Request ID: <code>${esc(r.request_uid)}</code></div>
            <div class="text-xs text-muted">QR Payload: <code>${esc(r.qr_payload)}</code></div>
          </div>`).join('') || '<div class="empty-state">No requests yet.</div>'}
      </div>
    </div>
  `;
}

async function createPaymentReq(e) {
  e.preventDefault();
  try {
    const res = await api('/api/merchant/payment-request', 'POST', { title: document.getElementById('prTitle').value, amount: document.getElementById('prAmt').value, customer_email: document.getElementById('prEmail').value });
    showToast(res.message, 'success'); renderMerchantCollect();
  } catch (err) { showToast(err.message, 'error'); }
}

async function renderMerchantPayouts() {
  setHeader('Merchant, Creator & Gig Payouts', 'PayFlow AI › Payout Management', '');
  const res = await api('/api/merchant/payouts');
  document.getElementById('viewRoot').innerHTML = `
    <div class="demo-banner mb-2">Simulated Payout Engine — supports individual settlements as well as Bulk CSV Payouts for creators, gig workers &amp; enterprise vendors.</div>
    <div class="grid grid-2">
      <div class="card">
        <strong style="color:var(--navy);">Single Demo Payout</strong>
        <form class="mt-2" onsubmit="submitSinglePayout(event)">
          <div class="form-group"><label class="form-label">Beneficiary Name</label><input id="pyName" class="form-control" required placeholder="e.g. Creator Studio / Bank Account"></div>
          <div class="grid grid-2">
            <div class="form-group"><label class="form-label">Demo Account Ref</label><input id="pyAcct" class="form-control" required value="DEMO-BANK-7788"></div>
            <div class="form-group"><label class="form-label">Amount (₹)</label><input id="pyAmt" type="number" min="1" class="form-control" required value="500"></div>
          </div>
          <div class="form-group"><label class="form-label">Workflow Type</label>
            <select id="pyType" class="form-control"><option value="merchant_settlement">Merchant Settlement</option><option value="creator_payout">Creator Payout</option><option value="gig_payout">Gig Worker Payout</option><option value="vendor_bulk">Enterprise Vendor</option></select>
          </div>
          <button class="btn btn-primary btn-sm" type="submit">Process Demo Payout</button>
        </form>
      </div>
      <div class="card">
        <strong style="color:var(--navy);">Bulk Payout CSV Upload (Creators / Gig / Enterprise)</strong>
        <p class="text-xs text-muted mt-1">Columns required: <code>beneficiary_name,account,amount,payout_type</code></p>
        <textarea id="bulkCsvText" class="form-control" rows="4">beneficiary_name,account,amount,payout_type
Neha Creator,HDFC-DEMO-101,350,creator_payout
Arjun Rider,SBI-DEMO-202,250,gig_payout</textarea>
        <div class="flex gap-2 mt-2">
          <input type="file" id="bulkCsvFile" accept=".csv" class="form-control">
          <button class="btn btn-accent btn-sm" onclick="submitBulkCsv()">Validate &amp; Run Batch</button>
        </div>
      </div>
    </div>

    <div class="card mt-3">
      <strong style="color:var(--navy);">Payout History</strong>
      <div class="table-wrap mt-2">
        <table>
          <thead><tr><th>Payout ID</th><th>Beneficiary</th><th>Account</th><th>Type</th><th>Batch</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            ${res.data.map(p => `<tr><td><code>${esc(p.payout_uid)}</code></td><td>${esc(p.beneficiary_name)}</td><td>${esc(p.beneficiary_account_demo)}</td><td><span class="badge badge-navy">${esc(p.payout_type)}</span></td><td>${esc(p.batch_ref || '—')}</td><td><strong>${inr(p.amount)}</strong></td><td><span class="badge badge-green">${esc(p.status)}</span></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function submitSinglePayout(e) {
  e.preventDefault();
  try {
    const res = await api('/api/merchant/payouts', 'POST', { beneficiary_name: document.getElementById('pyName').value, beneficiary_account_demo: document.getElementById('pyAcct').value, amount: document.getElementById('pyAmt').value, payout_type: document.getElementById('pyType').value });
    showToast(res.message, 'success'); renderMerchantPayouts();
  } catch (err) { showToast(err.message, 'error'); }
}

async function submitBulkCsv() {
  const fileInput = document.getElementById('bulkCsvFile');
  try {
    let res;
    if (fileInput.files.length) {
      const fd = new FormData(); fd.append('file', fileInput.files[0]);
      res = await api('/api/merchant/payouts/bulk-csv', 'POST', fd, true);
    } else {
      res = await api('/api/merchant/payouts/bulk-csv', 'POST', { csv_text: document.getElementById('bulkCsvText').value });
    }
    showToast(res.message, 'success'); renderMerchantPayouts();
  } catch (err) { showToast(err.message + (err.details ? ': ' + err.details.join('; ') : ''), 'error'); }
}

async function renderMerchantAnalytics() {
  setHeader('Merchant Analytics & Customer Insights', 'PayFlow AI › Analytics', '');
  const [anRes, ciRes] = await Promise.all([api('/api/merchant/analytics'), api('/api/merchant/customer-insights')]);
  const a = anRes.data;
  const ci = ciRes.data;

  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-4">
      <div class="card"><div class="kpi-label">Daily Sales</div><div class="kpi-value">${inr(a.daily_sales)}</div></div>
      <div class="card"><div class="kpi-label">Weekly Sales</div><div class="kpi-value">${inr(a.weekly_sales)}</div></div>
      <div class="card"><div class="kpi-label">Monthly Sales</div><div class="kpi-value">${inr(a.monthly_sales)}</div></div>
      <div class="card"><div class="kpi-label">Avg Ticket / Repeat Rate</div><div class="kpi-value">${inr(a.average_transaction_value)} · ${a.repeat_customer_rate_pct}%</div></div>
    </div>

    <div class="grid grid-2 mt-3">
      <div class="card">
        <strong style="color:var(--navy);">Monthly Collection Trend</strong>
        <div style="height:250px;"><canvas id="merchTrendChart"></canvas></div>
      </div>
      <div class="card">
        <strong style="color:var(--navy);">52. Privacy-Preserving Customer Insights</strong>
        <p class="text-xs text-muted mt-1">${esc(ci.privacy_note)}</p>
        <div class="mt-2">
          ${Object.entries(ci.segments).map(([k,v]) => `<div class="flex justify-between text-sm mt-1"><span>${esc(k)}</span><strong>${v} customer(s)</strong></div>`).join('')}
        </div>
        <div class="text-xs font-bold text-muted mt-3">POPULAR PRODUCTS / SERVICES</div>
        ${ci.popular_products.map(p => `<div class="flex justify-between text-sm mt-1"><span>${esc(p.item)}</span><span class="badge badge-blue">${p.orders} orders</span></div>`).join('')}
      </div>
    </div>
  `;
  if (a.monthly_trend.length) {
    renderBarOrLineChart('merchTrendChart', 'line', a.monthly_trend.map(m => m.month), [{ label: 'Monthly Sales (₹)', data: a.monthly_trend.map(m => m.sales), borderColor: '#002970', backgroundColor: 'rgba(0,186,242,0.2)', fill: true }]);
  }
}

async function renderMerchantLoyaltyAndOffers() {
  setHeader('Loyalty Passport, Offers & Profile', 'PayFlow AI › Loyalty & Business', '');
  const [loyRes, offRes, profRes] = await Promise.all([api('/api/merchant/loyalty'), api('/api/merchant/offers'), api('/api/merchant/profile')]);
  const mp = profRes.data;
  document.getElementById('viewRoot').innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <strong style="color:var(--navy);">50. Merchant Loyalty Passport</strong>
        <form class="flex gap-2 mt-2" style="flex-wrap:wrap;" onsubmit="updateCustomerLoyalty(event)">
          <input id="loyEmail" class="form-control" placeholder="customer@payflow.demo" style="flex:1;" required>
          <input id="loyPts" type="number" class="form-control" value="25" style="width:85px;" required>
          <select id="loyAct" class="form-control" style="width:105px;"><option value="award">Award</option><option value="redeem">Redeem</option></select>
          <button class="btn btn-accent btn-sm" type="submit">Apply</button>
        </form>
        ${loyRes.data.map(l => `
          <div class="card mt-2" style="padding:12px;">
            <div class="flex justify-between"><strong>${esc(l.customer_ref)}</strong><span class="badge badge-blue">${esc(l.tier)} · ${l.stamps_count} Stamps</span></div>
            <div class="text-sm mt-1">Points Balance: <strong>${l.points_balance}</strong></div>
          </div>`).join('') || '<div class="empty-state">Customers earn points &amp; stamps automatically when paying you via PayFlow Wallet.</div>'}
      </div>
      <div class="card">
        <strong style="color:var(--navy);">51. Merchant Offers &amp; Campaigns (Demo)</strong>
        <form class="mt-2" onsubmit="createMerchantOffer(event)">
          <input id="moTitle" class="form-control mb-2" placeholder="Campaign title" required>
          <div class="grid grid-2">
            <input id="moLabel" class="form-control" placeholder="e.g. 15% Demo Cashback" required>
            <input id="moMin" type="number" class="form-control" placeholder="Min spend ₹" value="200">
          </div>
          <button class="btn btn-primary btn-sm mt-2" type="submit">Launch Demo Offer</button>
        </form>
        ${offRes.data.map(o => `<div class="mt-2" style="padding-top:8px;border-top:1px solid var(--border);"><strong>${esc(o.title)}</strong> <span class="badge badge-green">${esc(o.discount_label)}</span><div class="text-xs text-muted">Used ${o.usage_count} times · Ends ${esc(o.end_date)}</div></div>`).join('')}
      </div>
    </div>

    <div class="card mt-3">
      <strong style="color:var(--navy);">45. Merchant Business &amp; Platform Profile</strong>
      <form class="grid grid-3 mt-2" onsubmit="saveMerchantProfile(event)">
        <div class="form-group"><label class="form-label">Business Name</label><input id="mpBiz" class="form-control" value="${esc(mp.business_name)}" required></div>
        <div class="form-group"><label class="form-label">Category</label><input id="mpCat" class="form-control" value="${esc(mp.business_category)}" required></div>
        <div class="form-group"><label class="form-label">Platform Type</label>
          <select id="mpType" class="form-control">
            ${['retail','creator','gig','enterprise'].map(pt => `<option value="${pt}" ${mp.platform_type===pt?'selected':''}>${pt.toUpperCase()}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label class="form-label">Owner Name</label><input id="mpOwner" class="form-control" value="${esc(mp.owner_name)}"></div>
        <div class="form-group"><label class="form-label">Address</label><input id="mpAddr" class="form-control" value="${esc(mp.address)}"></div>
        <div class="flex items-end mb-2"><button class="btn btn-primary btn-sm" type="submit">Save Business Profile</button></div>
      </form>
    </div>
  `;
}

async function updateCustomerLoyalty(e) {
  e.preventDefault();
  try {
    await api('/api/merchant/loyalty', 'POST', { customer_email: document.getElementById('loyEmail').value, points: document.getElementById('loyPts').value, action: document.getElementById('loyAct').value });
    showToast('Loyalty points updated', 'success'); renderMerchantLoyaltyAndOffers();
  } catch (err) { showToast(err.message, 'error'); }
}

async function saveMerchantProfile(e) {
  e.preventDefault();
  await api('/api/merchant/profile', 'PUT', {
    business_name: document.getElementById('mpBiz').value,
    business_category: document.getElementById('mpCat').value,
    platform_type: document.getElementById('mpType').value,
    owner_name: document.getElementById('mpOwner').value,
    address: document.getElementById('mpAddr').value,
  });
  showToast('Merchant profile updated', 'success'); renderMerchantLoyaltyAndOffers();
}

async function createMerchantOffer(e) {
  e.preventDefault();
  await api('/api/merchant/offers', 'POST', { title: document.getElementById('moTitle').value, discount_label: document.getElementById('moLabel').value, min_spend: document.getElementById('moMin').value });
  showToast('Offer campaign launched (Demo)', 'success'); renderMerchantLoyaltyAndOffers();
}
