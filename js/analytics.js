// Optional audience measurement. Keep room codes and URL fragments out of page views.
(() => {
  const id = 'G-5CMM0YMTJE', key = 'etcho_ga_choice';
  function start() {
    const url = location.origin + location.pathname;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    gtag('js', new Date());
    gtag('config', id, {
      page_location: url, page_referrer: '', page_title: 'Etcho Quiz',
      allow_google_signals: false, allow_ad_personalization_signals: false
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== 'no'; } catch {}
  document.querySelectorAll('[data-ga-reset]').forEach(button => {
    button.textContent = button.lang === 'ar'
      ? (enabled ? 'إيقاف قياس الزيارات' : 'تفعيل قياس الزيارات')
      : (enabled ? 'Désactiver la mesure' : 'Activer la mesure');
    button.onclick = () => {
      try { localStorage.setItem(key, enabled ? 'no' : 'yes'); }
      catch { alert(button.lang === 'ar' ? 'تعذّر حفظ الاختيار' : 'Impossible de sauvegarder ce choix.'); return; }
      location.reload();
    };
  });
  if (enabled) start();
})();
