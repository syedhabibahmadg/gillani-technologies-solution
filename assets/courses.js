(() => {
  const picker = document.querySelector('.course-picker');
  const tabs = [...picker.querySelectorAll('[role=tab]')];
  const select = document.getElementById('course-select');
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const mobile = matchMedia('(max-width:880px)');
  function show(index, update = true) {
    tabs.forEach((tab,i) => {
      tab.tabIndex = i === index ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === index));
      const pane = panels[i];
      pane.hidden = i !== index;
      pane.setAttribute('role', mobile.matches ? 'region' : 'tabpanel');
      pane.setAttribute('aria-label', tab.textContent.trim());
    });
    select.value = panels[index].id;
    if (update && location.protocol !== 'file:') {
      history.replaceState(null,'','#'+select.value);
    }
  }
  function restore() {
    const index = panels.findIndex(panel => '#'+panel.id === location.hash);
    if (index < 0) return;
    show(index,false);
    document.getElementById('courses').scrollIntoView({behavior:'instant'});
  }
  tabs.forEach((tab,i) => {
    tab.onclick = () => show(i);
    tab.onkeydown = event => {
      const keys = {ArrowUp:(i+tabs.length-1)%tabs.length,ArrowDown:(i+1)%tabs.length,Home:0,End:tabs.length-1};
      if (!Object.hasOwn(keys,event.key)) return;
      event.preventDefault();
      show(keys[event.key]);
      tabs[keys[event.key]].focus();
    };
  });
  select.onchange = () => show(select.selectedIndex);
  picker.hidden = false;
  show(0,false);
  restore();
  mobile.addEventListener('change',() => show(select.selectedIndex,false));
  window.addEventListener('hashchange',restore);
})();
