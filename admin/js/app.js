/* App — boot, login, and moving between the pages of the dashboard */
'use strict';

var App = (function () {

  var loginView, dashView, loginError, pw;
  var page = 'products';

  function show(view) {
    loginView.hidden = view !== 'login';
    dashView.hidden = view !== 'dash';
    if (view === 'login') { pw.focus(); }
  }

  function render() {
    document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== page; });
    document.querySelectorAll('.tab').forEach(function (t) {
      var on = t.dataset.tab === page || (page === 'editor' && t.dataset.tab === 'products');
      if (on) { t.setAttribute('aria-current', 'page'); } else { t.removeAttribute('aria-current'); }
    });
    window.scrollTo(0, 0);
  }

  /** Leaving the editor asks first when something isn't saved. Returns whether it moved. */
  async function go(next) {
    if (page === 'editor' && next !== 'editor') {
      if (!await Editor.canLeave()) { return false; }
      Editor.close();
    }
    // The editor gets a history entry, so the phone's Back button returns to the list.
    if (next === 'editor' && page !== 'editor') { history.pushState({ editor: true }, ''); }
    if (next !== 'editor' && history.state && history.state.editor) { history.back(); }
    page = next;
    render();
    return true;
  }

  async function onBack() {
    if (page !== 'editor') { return; }
    if (!await go('products')) { history.pushState({ editor: true }, ''); }
  }

  async function startDashboard() {
    show('dash');
    render();
    await Settings.load(); // the list shows prices in the store's currency
    await Products.load();
  }

  async function login(e) {
    e.preventDefault();
    var btn = document.getElementById('loginBtn');
    loginError.textContent = '';
    btn.disabled = true;
    try {
      await Auth.login(pw.value);
      pw.value = '';
      startDashboard();
    } catch (err) {
      loginError.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function boot() {
    loginView = document.getElementById('loginView');
    dashView = document.getElementById('dashView');
    loginError = document.getElementById('loginError');
    pw = document.getElementById('pw');
    if (history.state && history.state.editor) { history.replaceState(null, ''); }

    Settings.init();
    Editor.init();
    Products.init();

    document.getElementById('loginForm').addEventListener('submit', login);
    document.getElementById('tabs').addEventListener('click', function (e) {
      var tab = e.target.closest('.tab');
      if (tab) { go(tab.dataset.tab); }
    });
    document.getElementById('logoutBtn').addEventListener('click', async function () {
      if (!await go('products')) { return; }
      await Auth.logout();
      show('login');
    });
    window.addEventListener('popstate', onBack);

    // An expired session returns to login. An open editor keeps its contents behind it.
    AdminApi.setUnauthorizedHandler(function () {
      AdminUI.closeAll();
      if (loginView.hidden) { loginError.textContent = 'انتهت الجلسة، سجّل دخول مرة ثانية.'; }
      show('login');
    });

    try {
      if (await Auth.check()) { startDashboard(); } else { show('login'); }
    } catch (e) {
      show('login');
    }
  }

  document.addEventListener('DOMContentLoaded', boot);

  return { go: go };

})();
