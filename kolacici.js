/* =====================================================================
   Kolačići (GDPR) + Google Analytics 4 – Consent Mode v2
   GA_ID: Google Analytics Measurement ID ove stranice.
   Analitika se pokreće tek kad posjetitelj klikne "Prihvati".
   Poveznica s atributom data-kolacici ponovno otvara traku.
   ===================================================================== */
(function () {
  var GA_ID = 'G-0SRG4SEWZE';
  var KLJUC = 'kolacici-izbor';

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;

  function procitaj() { try { return localStorage.getItem(KLJUC); } catch (e) { return null; } }
  function spremi(v) { try { localStorage.setItem(KLJUC, v); } catch (e) {} }

  var izbor = procitaj();
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: izbor === 'prihvaceno' ? 'granted' : 'denied',
    wait_for_update: 500
  });
  gtag('js', new Date());
  gtag('config', GA_ID);
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);

  // Klikovi na telefon, WhatsApp i e-mail kao događaji
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a || !a.href) return;
    if (a.href.indexOf('tel:') === 0) gtag('event', 'click_call', { link_url: a.href });
    else if (a.href.indexOf('wa.me') > -1 || a.href.indexOf('whatsapp') > -1) gtag('event', 'click_whatsapp', { link_url: a.href });
    else if (a.href.indexOf('mailto:') === 0) gtag('event', 'click_email', { link_url: a.href });
  });

  var CSS = '#kolacici-traka{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;' +
    'background:#fff;color:#1f2937;border:1px solid #e5e7eb;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.18);' +
    'padding:16px 18px;font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;gap:14px;' +
    'align-items:center;justify-content:space-between;flex-wrap:wrap}' +
    '#kolacici-traka p{margin:0;flex:1 1 260px}' +
    '#kolacici-traka div{display:flex;gap:8px}' +
    '#kolacici-traka button{font:600 14px system-ui,sans-serif;border-radius:999px;padding:9px 18px;cursor:pointer;border:1px solid #d1d5db;background:#fff;color:#1f2937}' +
    '#kolacici-traka button[data-v="prihvaceno"]{background:#111827;color:#fff;border-color:#111827}';

  function traka() {
    if (document.getElementById('kolacici-traka')) return;
    if (!document.getElementById('kolacici-css')) {
      var st = document.createElement('style'); st.id = 'kolacici-css'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var b = document.createElement('div');
    b.id = 'kolacici-traka';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Postavke kolačića');
    b.innerHTML = '<p>Koristimo kolačiće za analitiku posjeta (Google Analytics) kako bismo poboljšali stranicu. Možete ih prihvatiti ili odbiti.</p>' +
      '<div><button type="button" data-v="odbijeno">Odbij</button><button type="button" data-v="prihvaceno">Prihvati</button></div>';
    b.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-v');
      if (!v) return;
      spremi(v);
      gtag('consent', 'update', { analytics_storage: v === 'prihvaceno' ? 'granted' : 'denied' });
      b.remove();
    });
    document.body.appendChild(b);
  }

  function init() {
    if (!izbor) traka();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-kolacici]');
      if (t) { e.preventDefault(); traka(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
