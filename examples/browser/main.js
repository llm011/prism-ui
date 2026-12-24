const part = new URLSearchParams(location.search).get('part');
const theme = document.querySelector('#theme');
theme.addEventListener('change', () => {
  if (theme.value === 'system') delete document.documentElement.dataset.prismTheme;
  else document.documentElement.dataset.prismTheme = theme.value;
});
if (part !== 'dialog') {
  const { mountButton } = await import('./components/button.js');
  mountButton(document.querySelector('#button'), { label: 'Save', variant: 'primary', onClick: () => {
    document.querySelector('#result').textContent = 'Saved';
  }});
}
if (part !== 'button') {
  const { mountDialog } = await import('./components/dialog.js');
  mountDialog(document.querySelector('#dialog'), { trigger: 'Open dialog', title: 'Review settings',
    description: 'This example uses fictional settings.', body: 'Your changes are ready to review.' });
}
