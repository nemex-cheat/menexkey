(() => {
  'use strict';
  const cfg = window.MENEX_CONFIG || {};
  const base = String(cfg.API_BASE_URL || '').trim().replace(/\/+$/, '');
  const $ = (id) => document.getElementById(id);
  let token = sessionStorage.getItem('menex_token') || '';
  let me = null;
  let serverReady = false;

  const setText = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  const message = (id, text, good = false) => {
    const el = $(id); if (!el) return;
    el.textContent = text;
    el.style.color = good ? '#83d9a7' : '#e7a4ba';
  };
  const setServer = (state, detail) => {
    const dot = $('serverDot');
    const label = $('serverText');
    if (!dot || !label) return;
    dot.style.background = state === 'online' ? '#72d6a0' : state === 'checking' ? '#d5a34b' : '#e36b76';
    label.textContent = detail;
    label.parentElement.classList.toggle('online', state === 'online');
  };
  function explainNetworkError(error) {
    const msg = String(error?.message || error || 'Bilinmeyen hata');
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError'))
      return 'Worker isteğine ulaşılamadı. Worker adresini, CORS ALLOWED_ORIGIN değerini ve internet bağlantısını kontrol et.';
    return msg;
  }
  async function api(path, body, auth = true, extraHeaders = {}) {
    if (!base || !/^https:\/\//i.test(base)) throw new Error('config.js içinde geçerli HTTPS Worker adresi bulunamadı.');
    const headers = { Accept: 'application/json', ...extraHeaders };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    let response;
    try {
      response = await fetch(`${base}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        mode: 'cors',
        cache: 'no-store'
      });
    } catch (error) { throw new Error(explainNetworkError(error)); }
    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error(`Worker JSON yerine yanıt verdi (HTTP ${response.status}).`); }
    if (!response.ok || data.ok === false) throw new Error(data.error || `Sunucu hatası (HTTP ${response.status}).`);
    return data;
  }
  async function checkServer() {
    setServer('checking', 'Sunucu kontrol ediliyor');
    try {
      const data = await api('/health', undefined, false);
      if (!data.ok) throw new Error('Worker sağlık kontrolü başarısız.');
      serverReady = true;
      setServer('online', 'Sunucu çevrimiçi');
      setText('apiLabel', new URL(base).host);
      return true;
    } catch (error) {
      serverReady = false;
      setServer('offline', 'Sunucuya bağlanılamadı');
      message('authMessage', explainNetworkError(error));
      return false;
    }
  }
  function showAuth(tab = 'login') {
    $('authView')?.classList.remove('hidden');
    $('appView')?.classList.add('hidden');
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x.dataset.tab === tab));
    $('loginForm')?.classList.toggle('hidden', tab !== 'login');
    $('registerForm')?.classList.toggle('hidden', tab !== 'register');
  }
  function showApp(data) {
    me = data;
    $('authView')?.classList.add('hidden');
    $('appView')?.classList.remove('hidden');
    setText('usernameLabel', data.user?.username || 'Kullanıcı');
    setText('profileName', data.user?.username || '-');
    setText('profileUid', data.uid || '-');
    setText('balanceValue', Number(data.user?.balance || 0).toLocaleString('tr-TR'));
    setText('roleValue', String(data.user?.role || 'user').toUpperCase());
    $('adminPanel')?.classList.toggle('hidden', !data.admin);
    setText('apiLabel', new URL(base).host);
  }
  async function refresh() { const data = await api('/me'); showApp(data); }
  function bindForm(id, handler) {
    const form = $(id); if (form) form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('[type="submit"]');
      if (button) button.disabled = true;
      try { await handler(new FormData(form), form); }
      catch (error) { const target = id === 'keyForm' ? 'keyMessage' : (id.endsWith('Form') && ['refForm','balanceForm','banForm','revokeForm','resetForm'].includes(id) ? 'adminMessage' : 'authMessage'); message(target, explainNetworkError(error)); }
      finally { if (button) button.disabled = false; }
    });
  }

  document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => showAuth(button.dataset.tab)));

  bindForm('loginForm', async form => {
    if (!serverReady && !(await checkServer())) throw new Error('Sunucu bağlantısı kurulamadı.');
    message('authMessage', 'Giriş yapılıyor...');
    const data = await api('/auth/login', { username: form.get('username'), password: form.get('password') }, false);
    token = data.token; sessionStorage.setItem('menex_token', token);
    await refresh();
  });
  bindForm('registerForm', async form => {
    if (!serverReady && !(await checkServer())) throw new Error('Sunucu bağlantısı kurulamadı.');
    message('authMessage', 'Hesap oluşturuluyor...');
    const data = await api('/auth/register', { username: form.get('username'), password: form.get('password'), referenceCode: form.get('referenceCode') }, false);
    token = data.token; sessionStorage.setItem('menex_token', token);
    await refresh();
  });
  $('logoutBtn')?.addEventListener('click', async () => {
    try { await api('/auth/logout', {}); } catch (_) {}
    token = ''; sessionStorage.removeItem('menex_token'); showAuth('login');
  });
  bindForm('keyForm', async form => {
    message('keyMessage', 'KEY oluşturuluyor...');
    const data = await api('/keys/create', { name: form.get('name'), durationDays: Number(form.get('durationDays')), limit: Number(form.get('limit')), note: form.get('note') });
    setText('createdKeyValue', data.key || '');
    $('createdKey')?.classList.remove('hidden');
    message('keyMessage', 'KEY başarıyla oluşturuldu.', true);
    await refresh();
  });
  $('copyKey')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('createdKeyValue').textContent); setText('copyKey', 'Kopyalandı'); }
    catch (_) { message('keyMessage', 'Kopyalama başarısız. KEY değerini seçerek kopyalayabilirsin.'); }
  });

  const adminSubmit = (id, path, make) => bindForm(id, async form => {
    const payload = make(form);
    if (id === 'refForm') {
      const secret = window.prompt('Cloudflare REFERENCE_ADMIN_SECRET değerini gir:');
      if (!secret) throw new Error('Referans yönetim anahtarı girilmedi.');
      await api(path, payload, true, { 'X-Reference-Admin-Secret': secret });
    } else {
      await api(path, payload);
    }
    message('adminMessage', 'İşlem başarıyla tamamlandı.', true);
  });
  adminSubmit('refForm', '/admin/references', f => ({ code: f.get('code'), maxUses: Number(f.get('maxUses')) }));
  adminSubmit('balanceForm', '/admin/users/balance', f => ({ uid: f.get('uid'), balance: Number(f.get('balance')) }));
  adminSubmit('banForm', '/admin/users/ban', f => ({ uid: f.get('uid'), banned: f.get('banned') === 'true' }));
  adminSubmit('revokeForm', '/admin/keys/revoke', f => ({ key: f.get('key') }));
  adminSubmit('resetForm', '/admin/keys/hwid-reset', f => ({ key: f.get('key') }));

  // This only discourages casual context-menu use; it is not a security feature.
  document.addEventListener('contextmenu', event => event.preventDefault());

  (async () => {
    showAuth('login');
    const online = await checkServer();
    if (online && token) {
      try { await refresh(); }
      catch (_) { token = ''; sessionStorage.removeItem('menex_token'); showAuth('login'); }
    }
  })();
})();
