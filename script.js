(() => {
  const STORAGE_KEY = 'editable-transaction-simulator-simple-v1';
  const fields = [...document.querySelectorAll('.editable')];
  const initial = Object.fromEntries(fields.map(el => [el.dataset.key, el.textContent]));
  let values = {...initial};
  let undoStack = [], redoStack = [];
  let beforeEdit = null;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.values && typeof parsed.values === 'object') values = {...values, ...parsed.values};
    }
  } catch (_) {}

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({values})); } catch (_) {}
  }
  function applyValues() {
    fields.forEach(el => { el.textContent = values[el.dataset.key] ?? ''; });
  }
  function pushUndo(snapshot) {
    undoStack.push(snapshot);
    if (undoStack.length > 80) undoStack.shift();
    redoStack = [];
  }

  fields.forEach(el => {
    el.contentEditable = 'true';
    el.spellcheck = false;
    el.setAttribute('role', 'textbox');
    el.setAttribute('aria-label', 'Edit teks: ' + el.textContent);

    el.addEventListener('focus', () => {
      beforeEdit = JSON.stringify(values);
    });
    el.addEventListener('input', () => {
      values[el.dataset.key] = el.textContent;
      save();
    });
    el.addEventListener('blur', () => {
      const oldValue = beforeEdit;
      values[el.dataset.key] = el.textContent;
      if (oldValue && oldValue !== JSON.stringify(values)) pushUndo(oldValue);
      beforeEdit = null;
      save();
    });
    el.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        el.blur();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        el.blur();
        undo();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        el.blur();
        redo();
      }
    });
  });

  function restore(raw) {
    try {
      values = JSON.parse(raw);
      applyValues();
      save();
    } catch (_) {}
  }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(values));
    restore(undoStack.pop());
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(values));
    restore(redoStack.pop());
  }

  applyValues();
  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      if (document.activeElement && document.activeElement.isContentEditable) return;
      event.preventDefault(); undo();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      if (document.activeElement && document.activeElement.isContentEditable) return;
      event.preventDefault(); redo();
    }
  });
})();
