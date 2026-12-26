const part = new URLSearchParams(location.search).get('part');
const theme = document.querySelector('#theme');
theme.addEventListener('change', () => {
  if (theme.value === 'system') delete document.documentElement.dataset.prismTheme;
  else document.documentElement.dataset.prismTheme = theme.value;
});
if (part !== 'dialog' && part !== 'select' && part !== 'tabs') {
  const { mountButton } = await import('./components/button.js');
  mountButton(document.querySelector('#button'), { label: 'Save', variant: 'primary', onClick: () => {
    document.querySelector('#result').textContent = 'Saved';
  }});
}
if (part !== 'button' && part !== 'select' && part !== 'tabs') {
  const { mountDialog } = await import('./components/dialog.js');
  mountDialog(document.querySelector('#dialog'), { trigger: 'Open dialog', title: 'Review settings',
    description: 'This example uses fictional settings.', body: 'Your changes are ready to review.' });
}
if (part !== 'button' && part !== 'dialog' && part !== 'tabs') {
  const { mountSelect } = await import('./components/select.js');
  mountSelect(document.querySelector('#select'), {
    label: 'Export format', placeholder: 'Choose a format', defaultValue: 'csv',
    items: [
      { value: 'csv', label: 'CSV spreadsheet' },
      { value: 'json', label: 'JSON archive' },
      { value: 'legacy', label: 'Legacy format (unavailable)', disabled: true },
    ],
    onValueChange: (value) => {
      document.querySelector('#select-result').textContent = `Selected: ${value}`;
    },
  });
}
if (part !== 'button' && part !== 'dialog' && part !== 'select') {
  const { mountTabs } = await import('./components/tabs.js');
  mountTabs(document.querySelector('#tabs'), {
    ariaLabel: 'Sample views', defaultValue: 'overview',
    items: [
      { value: 'overview', label: 'Overview', content: 'Workspace summary' },
      { value: 'activity', label: 'Activity', content: 'No recent changes.' },
    ],
    onValueChange: (value) => {
      document.querySelector('#tabs-result').textContent = `Tab: ${value}`;
    },
  });
}
