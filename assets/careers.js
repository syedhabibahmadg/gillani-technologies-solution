(() => {
  const form = document.getElementById('application');
  const person = form.querySelector('#applicant');
  const field = form.querySelector('#interest');
  const link = form.querySelector('#portfolio');
  const story = form.querySelector('#story');
  form.hidden = false;
  document.querySelectorAll('[data-area]').forEach(choice => {
    choice.addEventListener('click', () => {
      field.value = choice.dataset.area;
      person.focus({preventScroll:true});
    });
  });
  form.addEventListener('input', event => event.target.setCustomValidity(''));
  form.addEventListener('submit', event => {
    for (const item of [person, story]) {
      if (!item.value.trim()) {
        event.preventDefault();
        item.setCustomValidity('Please enter more than spaces.');
        item.reportValidity();
        return;
      }
    }
    form.querySelector('#application-text').value = [
      'Hello Gillani Technologies Solution!',
      'My name is ' + person.value.trim() + '. I am interested in future opportunities in ' + field.value + '.',
      story.value.trim(),
      link.value ? 'My work: ' + link.value : ''
    ].filter(Boolean).join('\n\n');
  });
})();
