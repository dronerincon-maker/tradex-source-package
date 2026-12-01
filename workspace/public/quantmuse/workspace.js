'use strict';

// Only named local integrations are accepted. No URL or workspace name is user-supplied HTML.
const quantmuseContext = (() => {
  const params = new URLSearchParams(location.search);
  const contexts = {
    tradex: { label: 'TradeXLabs', backUrl: '/app', backLabel: 'Operator workspace' },
    agentic: { label: 'Agentic Trading', backUrl: '/', backLabel: 'Grid Trade' },
  };
  const requested = params.get('workspace');
  const id = Object.hasOwn(contexts, requested) ? requested : 'standalone';
  const config = contexts[id] || { label: 'Personal workspace' };
  const embedded = id !== 'standalone' && params.get('embedded') === '1';
  return Object.freeze({
    ...config, id, embedded,
    storageKey: id === 'standalone' ? 'quantmuse-ui-v1' : `quantmuse-ui-v1:${id}`,
    exportPrefix: id === 'standalone' ? 'quantmuse' : `${id}-quantmuse`,
  });
})();

if (quantmuseContext.id !== 'standalone') {
  document.body.dataset.workspace = quantmuseContext.id;
  document.querySelector('.workspace-label').innerHTML = `<span class="workspace-icon">Q</span><span>${quantmuseContext.label}<small>QuantMuse research · DEMO</small></span>`;
  document.querySelector('.breadcrumbs').firstChild.textContent = quantmuseContext.label + ' ';
  document.querySelector('.demo-badge').innerHTML = '<span></span>DEMO environment';
  const back = document.createElement('a');
  back.className = 'workspace-return';
  back.href = quantmuseContext.backUrl;
  back.textContent = `← ${quantmuseContext.backLabel}`;
  document.querySelector('.sidebar-bottom').prepend(back);
  if (quantmuseContext.embedded) {
    document.body.classList.add('embedded-workspace');
    const nav = document.createElement('nav');
    nav.className = 'integration-tabs';
    nav.setAttribute('aria-label', 'QuantMuse research views');
    for (const [page, label] of [['overview','Overview'],['strategies','Strategy lab'],['markets','Markets'],['activity','Research log'],['settings','Preferences']]) {
      const a = document.createElement('a');
      a.href = `#${page}`;
      a.dataset.page = page;
      a.className = 'integration-tab';
      a.textContent = label;
      nav.append(a);
    }
    document.querySelector('main').prepend(nav);
  }
}
