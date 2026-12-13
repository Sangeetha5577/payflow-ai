async function api(url, method = 'GET', body = null, isFormData = false) {
  const opts = { method, headers: {} };
  if (body !== null) {
    if (isFormData) {
      opts.body = body;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch(url, opts);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const msg = json?.error?.message || json?.message || `Request failed (${res.status})`;
    const e = new Error(msg);
    e.details = json?.error?.details;
    e.status = res.status;
    throw e;
  }
  return json;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inr(num) {
  const val = Number(num || 0);
  return '₹' + val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? esc(iso) : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function showToast(message, type = 'info') {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${esc(message)}</span><button style="background:none;border:none;color:#fff;cursor:pointer;" onclick="this.parentElement.remove()">✕</button>`;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function togglePw(id, btn) {
  const input = document.getElementById(id);
  if (!input) return;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  if (btn) btn.textContent = show ? 'Hide' : 'Show';
}

let _confirmResolve = null;
function confirmAction(title, message) {
  return new Promise(resolve => {
    _confirmResolve = resolve;
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmModal').classList.remove('hidden');
  });
}
function resolveConfirm(okVal) {
  document.getElementById('confirmModal').classList.add('hidden');
  if (_confirmResolve) {
    _confirmResolve(okVal);
    _confirmResolve = null;
  }
}

function makeIdemKey(prefix = 'pf') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
