(() => {
  'use strict';

  const planner = document.getElementById('planner');
  if (!planner || typeof planner.showModal !== 'function') return;
  const find = selector => planner.querySelector(selector);
  const all = selector => [...planner.querySelectorAll(selector)];
  const project = find('form');
  const title = find('h2');
  const featurePanel = find('#features');
  const goal = find('#plan-goal');
  const when = find('#plan-when');
  const name = find('#plan-name');
  const next = find('[data-next]');
  const back = find('.back');
  const review = find('#review');
  const status = find('#summary-info');
  const send = find('#send-plan');
  const service = () => find('input[name="kind"]:checked');
  const preferred = new URLSearchParams(location.search).get('service');
  const featureSets = {
    web: ['Service pages', 'Online store', 'Bookings', 'WhatsApp enquiries', 'Payments', 'Admin dashboard'],
    mobile: ['Android', 'iOS', 'User accounts', 'Notifications', 'Offline access', 'Payments'],
    ai: ['Document search', 'Chat assistant', 'Voice input', 'Data extraction', 'Workflow automation', 'Computer vision'],
    custom: ['Client portal', 'Reporting', 'Inventory', 'API integrations', 'Team permissions', 'Data import'],
    video: ['Product ad', 'Social media edits', 'Commercial', 'Captions', 'Colour correction', 'Sound editing'],
    seo: ['Site audit', 'On-page SEO', 'Technical SEO', 'Google Business Profile', 'Local citations', 'Directory cleanup'],
    unsure: ['Show my services', 'Accept bookings', 'Sell online', 'Organize records', 'Answer questions', 'Automate a task']
  };
  const selected = new Set();
  let stage = 0, language = 'en', reference = '', lastKind = '';

  function show(dialog) {
    const current = document.querySelector('dialog[open]');
    if (current && current !== dialog) current.close();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  document.querySelectorAll('.panel').forEach(dialog => {
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    let outside = false;
    const beyond = event => {
      const box = dialog.getBoundingClientRect();
      return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    };
    dialog.addEventListener('pointerdown', e => { outside = beyond(e) });
    dialog.addEventListener('click', e => {
      if (e.target === dialog && outside && beyond(e)) dialog.close();
      outside = false;
    });
  });

  // Choices and draft text live only in the open page.
  function renderFeatures() {
    const kind = service().value;
    if (lastKind === kind) return;
    selected.clear();
    lastKind = kind;
    featurePanel.replaceChildren();
    for (const text of featureSets[kind]) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.setAttribute('aria-pressed','false');
      chip.textContent = text;
      chip.addEventListener('click', () => {
        if (selected.has(text)) selected.delete(text);
        else selected.add(text);
        chip.setAttribute('aria-pressed',String(selected.has(text)));
      });
      featurePanel.append(chip);
    }
  }
  function makeBrief() {
    const urdu = language === 'ur';
    const dates = ['Abhi tay nahi', 'Ek mahine ke andar', '1 se 3 mahine', '3 se 6 mahine', '6 mahine se zyada'];
    const client = name.value.trim();
    const kind = service().dataset.label;
    const interest = [...selected].join(', ');
    const message = [
      urdu ? 'Assalam-o-Alaikum Gillani Technologies Solution!' : 'Hello Gillani Technologies Solution!',
      client && (urdu ? 'Mera naam ' + client + ' hai.' : 'My name is ' + client + '.'),
      urdu ? 'Mujhe apne project ke liye mashwara aur estimate chahiye.' : 'Could you advise me on this project and share an estimate?',
      (urdu ? 'Meri zaroorat: ' : 'Project: ') + (service().value === 'unsure' && urdu ? 'Service select karne mein madad' : kind),
      reference && (urdu ? 'Misaal: ' : 'Reference project: ') + reference,
      interest && (urdu ? 'Zaroori features: ' : 'Features: ') + interest,
      urdu ? 'Launch ka waqt: ' + dates[when.selectedIndex] : 'Target launch: ' + when.value,
      goal.value.trim() && (urdu ? 'Mazeed tafseel: ' : 'Additional details: ') + goal.value.trim()
    ].filter(Boolean).join('\n');
    review.textContent = message;
    review.lang = urdu ? 'ur-Latn' : 'en';
    status.textContent = urdu ? 'WhatsApp mein message check kar ke khud bhejein.' : 'You decide when to send this message in WhatsApp.';
    const destination = new URL('https://wa.me/923258251918');
    destination.searchParams.set('text', message);
    send.href = destination.href;
  }
  function go(index) {
    stage = index;
    all('[data-stage]').forEach((section,i) => { section.hidden = stage !== i });
    all('.meter li').forEach((item,i) => {
      if (i === stage) item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
      item.classList.toggle('complete',i < stage);
    });
    title.textContent = ['What do you need?', 'Choose your requirements', 'Review your brief'][stage];
    if (stage === 1) renderFeatures();
    if (stage === 2) makeBrief();
    back.hidden = stage === 0;
    send.hidden = stage !== 2;
    next.hidden = stage === 2;
    next.querySelector('span').textContent = stage ? 'Review brief' : 'Next';
    planner.scrollTop = 0;
    title.focus({preventScroll:true});
  }
  function start(kind, source) {
    const radio = all('[name=kind]').find(item => item.value === kind);
    if (radio) radio.checked = true;
    if (reference !== source) reference = source;
    show(planner);
    go(0);
  }
  document.querySelectorAll('[data-planner]').forEach(button => {
    button.hidden = false;
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click', e => {
      if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      const initial = button.dataset.planner || document.getElementById('service')?.value || preferred;
      start(initial, button.dataset.reference || '');
    });
  });
  project.addEventListener('submit', e => {
    e.preventDefault();
    if (stage < 2) go(stage + 1);
  });
  back.addEventListener('click',()=>go(stage-1));
  for (const lang of all('[data-lang]')) {
    lang.addEventListener('click', () => {
      language = lang.dataset.lang;
      for (const choice of all('[data-lang]')) choice.setAttribute('aria-pressed',String(choice === lang));
      makeBrief();
    });
  }
  find('[data-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(review.textContent);
      status.textContent = 'Brief copied.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(review);
      selection.removeAllRanges();selection.addRange(range);
      status.textContent = 'Text selected. Use Copy on your device.';
    }
  });
  find('[data-save]').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([review.textContent], {type:'text/plain;charset=utf-8'}));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'Gillani-project-brief.txt';
    planner.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });

  document.querySelectorAll('[data-case]').forEach(control => {
    const dialog = document.getElementById('case-' + control.dataset.case);
    if (!dialog) return;
    control.hidden = false;
    control.setAttribute('aria-haspopup','dialog');
    control.addEventListener('click', () => show(dialog));
  });
  // A visitor can open the planner directly from a shared link.
  function openSharedView() {
    if (location.hash === '#plan') start(preferred, '');
    if (['#case-tutor','#case-csv','#case-search','#case-traffic'].includes(location.hash)) {
      const preview = document.getElementById(location.hash.slice(1));
      if (preview) show(preview);
    }
  }
  openSharedView();
  window.addEventListener('hashchange', openSharedView);
  document.addEventListener('close', event => {
    const hash = event.target === planner ? '#plan' : '#' + event.target.id;
    if (location.hash === hash && location.protocol !== 'file:') {
      history.replaceState(null,'',location.pathname + location.search);
    }
  },true);
  document.querySelectorAll('.case-interactive').forEach(panel => {
    const options = panel.querySelectorAll('[data-example]');
    for (const button of options) {
      button.addEventListener('click',() => {
        for (const item of options) item.setAttribute('aria-pressed',String(item === button));
        panel.querySelectorAll('[data-example-panel]').forEach(card => {
          card.hidden = card.dataset.examplePanel !== button.dataset.example;
        });
      });
    }
  });

  const sample = document.getElementById('sample-csv');
  if (!sample) return;
  const result = document.querySelector('.csv-result');
  const samples = {
    invalid: 'id,product,quantity\n001,Notebook,18\n002,Pencil\n003,Ruler,16',
    duplicate: 'id,product,product\n001,Notebook,18\n002,Pencil,24',
    valid: 'id,product,quantity\n001,Notebook,18\n002,Pencil,24\n003,Ruler,16'
  };
  function inspect() {
    const rows = sample.value.replace(/\r/g,'').replace(/\n+$/,'').split('\n').map(row => row.split(','));
    const columns = rows[0];
    const issue = rows.findIndex(row => row.length !== columns.length);
    const repeated = columns.find((col,i)=>columns.indexOf(col)!==i);
    let warning = '';
    if (!sample.value.trim()) warning = 'Enter a header and at least one data row.';
    else if (sample.value.includes('"')) warning = 'Use the full demo for quoted CSV fields.';
    else if (columns.some(col=>!col.trim())) warning = 'A column name is missing in the header.';
    else if (repeated) warning = 'The header “' + repeated + '” appears more than once.';
    else if (rows.length < 2) warning = 'Enter a data row below the header.';
    else if (issue > 0) warning = 'Row ' + (issue+1) + ' has ' + rows[issue].length + ' fields. Expected ' + columns.length + '.';
    result.textContent = warning || (rows.length-1) + ' data rows checked. All match the header.';
    result.classList.toggle('valid',!warning);
    document.querySelectorAll('[data-sample]').forEach(btn=>btn.setAttribute('aria-pressed',String(sample.value === samples[btn.dataset.sample])));
  }
  for(const button of document.querySelectorAll('[data-sample]')){
    button.addEventListener('click',()=>{sample.value = samples[button.dataset.sample];inspect()});
  }
  sample.value = samples.invalid;
  sample.addEventListener('input', inspect);
  inspect();
})();
