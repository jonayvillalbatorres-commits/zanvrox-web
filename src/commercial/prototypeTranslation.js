// Translate visible prototype controls without changing its Spanish state keys or sample data.
export function translatePrototype(dictionary, language, htmlLang) {
  document.documentElement.lang = htmlLang;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  const locale = { en: 'en-CA', fr: 'fr-CA', zh: 'zh-CN', tl: 'fil' }[language] || language;
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((es, i) => ({
    es,
    [language]: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, 1 + i))
    ),
  }));
  const rows = [...dictionary, ...days]
    .filter((row) => row[language] && row.es !== row[language])
    .sort((a, b) => b.es.length - a.es.length);
  const translate = (value) => {
    const leading = value.match(/^\s*/)[0],
      trailing = value.match(/\s*$/)[0],
      clean = value.trim();
    const exact = rows.find(
      (row) => row.es.toLocaleLowerCase('es') === clean.toLocaleLowerCase('es')
    );
    if (exact) return leading + exact[language] + trailing;
    const step = /^PASO (\d+) DE (\d+) · DEMO$/.exec(clean);
    if (step) {
      const templates = {
        en: 'STEP {a} OF {b} · DEMO',
        es: 'PASO {a} DE {b} · DEMO',
        fr: 'ÉTAPE {a} SUR {b} · DÉMO',
        de: 'SCHRITT {a} VON {b} · DEMO',
        pt: 'ETAPA {a} DE {b} · DEMO',
        zh: '第 {a}/{b} 步 · 演示',
        ar: 'الخطوة {a} من {b} · عرض',
        pa: 'ਪੜਾਅ {a} ਵਿੱਚੋਂ {b} · ਡੈਮੋ',
        tl: 'HAKBANG {a} SA {b} · DEMO',
      };
      return templates[language].replace('{a}', step[1]).replace('{b}', step[2]);
    }
    let result = value;
    for (const row of rows) {
      const escaped = row.es.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      result = result.replace(
        new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'gu'),
        row[language]
      );
    }
    return result;
  };
  const nativeConfirm = window.confirm.bind(window);
  window.confirm = (message) => nativeConfirm(translate(String(message)));
  const originals = new WeakMap();
  const visit = () => {
    observer.disconnect();
    for (const [action, label] of Object.entries({
      'theme()': 'Apariencia',
      'closeModal()': 'Cerrar',
    }))
      for (const button of document.querySelectorAll('button'))
        if (button.getAttribute('onclick') === action && !button.textContent.trim())
          button.setAttribute('aria-label', translate(label));
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode()); ) {
      if (
        ['SCRIPT', 'STYLE', 'TEXTAREA'].includes(node.parentElement?.tagName) ||
        node.parentElement?.closest('input,[contenteditable]')
      )
        continue;
      if (node.parentElement?.tagName === 'OPTION' && !node.parentElement.hasAttribute('value'))
        node.parentElement.value = node.textContent;
      const previous = originals.get(node);
      const source =
        previous?.translated === node.textContent ? previous.original : node.textContent;
      const translated = translate(source);
      if (translated !== node.textContent) node.textContent = translated;
      originals.set(node, { original: source, translated });
    }
    for (const el of document.querySelectorAll('[placeholder],[aria-label],[title],img[alt]'))
      for (const attr of ['placeholder', 'aria-label', 'title', 'alt'])
        if (el.hasAttribute(attr)) el.setAttribute(attr, translate(el.getAttribute(attr)));
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  const observer = new MutationObserver(visit);
  visit();
}
