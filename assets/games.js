(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const board = byId('sort-board');
  const levels = board.dataset.puzzles.split('|');
  const undo = byId('sort-undo');
  const advance = byId('sort-next');
  const status = byId('sort-status');
  const colors = ['pink','cyan','gold'];
  const moves = [];
  let level = 0, selected = -1, tubes;
  const solved = () => tubes.every(s => !s || (s.length === 4 && s === s[0].repeat(4)));
  function render(note) {
    const complete = solved();
    byId('sort-level').textContent = 'Level '+(level+1)+'/'+levels.length;
    byId('sort-moves').textContent = moves.length+(moves.length === 1 ? ' move' : ' moves');
    undo.disabled = moves.length === 0;
    advance.disabled = !complete;
    advance.textContent = level === levels.length-1 ? 'Replay' : 'Next';
    status.textContent = complete ? (level === levels.length-1 ? 'All three puzzles solved!' : 'Level complete!') : note;
    tubes.forEach((contents,i) => {
      const button = board.children[i];
      const description = [...contents].reverse().map(n=>colors[n]).join(', ');
      button.setAttribute('aria-label','Tube '+(i+1)+(description ? ', from top: '+description : ', empty'));
      button.setAttribute('aria-pressed',String(i===selected));
      button.replaceChildren();
      for (const n of contents) {
        const ball = document.createElement('span');
        ball.className = 'orb c'+n;
        button.append(ball);
      }
    });
  }
  function choose(i) {
    if (solved()) return;
    if (selected === i) {
      selected = -1;
      render('Selection cleared. Choose a tube.');
    } else if (selected === -1) {
      if (!tubes[i]) return render('Start with a tube that contains a ball.');
      selected = i;
      render('Choose a destination for the '+colors[tubes[i].at(-1)]+' ball.');
    } else {
      const ball = tubes[selected].at(-1);
      if (tubes[i].length === 4) return render('That tube is full. Choose another one.');
      if (tubes[i] && tubes[i].at(-1) !== ball) return render('Choose a matching colour or an empty tube.');
      moves.push(tubes.slice());
      tubes[selected] = tubes[selected].slice(0,-1);
      tubes[i] += ball;
      selected = -1;
      render('Choose the next ball.');
    }
  }
  function reset() {
    tubes = levels[level].split(',').concat('','');
    selected = -1;
    moves.length = 0;
    render('Choose a tube to lift its top ball.');
  }
  for (let i=0; i<5; i++) {
    const tube = document.createElement('button');
    tube.type = 'button';
    tube.onclick = () => choose(i);
    board.append(tube);
  }
  undo.onclick = () => {
    if (!moves.length) return;
    tubes = moves.pop();
    selected = -1;
    render('Last move undone.');
  };
  byId('sort-restart').onclick = reset;
  advance.onclick = () => {
    if (!solved()) return;
    level = (level+1)%levels.length;
    reset();
    board.children[0].focus();
  };
  reset();

  // Start the silent clip only when a visitor requests playback.
  for (const video of document.querySelectorAll('.game-tour video')) {
    const dialog = video.closest('dialog');
    const note = dialog.querySelector('.video-note');
    video.muted = true;
    video.onplay = () => {
      if (!dialog.open) video.pause();
    };
    video.onerror = () => {note.textContent = 'Playback unavailable. Use the video link to open the MP4 separately.'};
    dialog.addEventListener('close', () => {
      video.pause();
      video.load();
    });
    document.querySelectorAll('[data-case="'+dialog.id.slice(5)+'"]').forEach(button=>{
      button.addEventListener('click',()=>video.play().catch(()=>{}));
    });
  }
  function sharedGame() {
    const key = location.hash.slice(1);
    if (!['case-reef','case-swing','case-brick','case-arrow','case-sort'].includes(key)) return;
    const dialog = byId(key);
    if (!dialog.open) dialog.showModal();
  }
  sharedGame();
  window.addEventListener('hashchange',sharedGame);
})();
