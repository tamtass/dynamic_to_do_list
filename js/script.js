/* Multi-list To-Do app with localStorage persistence */
(function () {
  const STORAGE_KEY = 'dynamic_todo_list.v2';

  // Data shape: { lists: [{id,name,tasks:[{id,text,completed}]}], activeListId }
  let store = { lists: [], activeListId: null };
  let filter = 'all';

  // DOM
  const $form = document.getElementById('todo-form');
  const $input = document.getElementById('new-todo');
  const $list = document.getElementById('todo-list');
  const $todoAddBtn = $form.querySelector('button[type="submit"]');
  const $itemsLeft = document.getElementById('items-left');
  const $filters = document.querySelectorAll('.filter-btn');
  const $clearCompleted = document.getElementById('clear-completed');

  const $listsSidebar = document.getElementById('lists');
  const $newListForm = document.getElementById('new-list-form');
  const $newListName = document.getElementById('new-list-name');
  const $currentListName = document.getElementById('current-list-name');

  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); }
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        store = JSON.parse(raw);
      } else {
        // Try to migrate old single list format if present
        const old = localStorage.getItem('dynamic_todo_list.tasks.v1');
        if (old) {
          const tasks = JSON.parse(old) || [];
          const list = { id: uid(), name: 'To-Do List', tasks };
          store = { lists: [list], activeListId: list.id };
          save();
        } else {
          // create initial default list
          const list = { id: uid(), name: 'To-Do List', tasks: [] };
          store = { lists: [list], activeListId: list.id };
          save();
        }
      }
    } catch (e) {
      console.error('Failed to load store', e);
      store = { lists: [], activeListId: null };
    }
  }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // Lists management
  function createList(name) {
    const list = { id: uid(), name: name || 'New List', tasks: [] };
    // add new lists to the end (bottom) instead of the top
    store.lists.push(list);
    store.activeListId = list.id;
    save();
    render();
    // ensure the new list is visible in the sidebar
    try {
      const el = document.querySelector('#lists .list-item[data-id="' + list.id + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'end' });
    } catch (e) { /* ignore scroll errors */ }
    return list;
  }

  function deleteList(id) {
    // use custom modal confirmation
    (async function(){
      const ok = await confirmModal('Delete this list? This cannot be undone.');
      if (!ok) return;
      store.lists = store.lists.filter(l => l.id !== id);
      if (store.activeListId === id) {
        if (store.lists.length) {
          store.activeListId = store.lists[0].id;
        } else {
          // create default list to ensure at least one exists
          const list = { id: uid(), name: 'To-Do List', tasks: [] };
          store.lists = [list];
          store.activeListId = list.id;
        }
      }
      save();
      render();
    })();
  }

  function renameList(id, name) {
    const l = store.lists.find(x => x.id === id);
    if (!l) return;
    l.name = name || l.name;
    save();
    render();
  }

  function switchList(id) {
    store.activeListId = id;
    save();
    render();
  }

  function currentList() { return store.lists.find(l => l.id === store.activeListId) || null; }

  // Tasks
  function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const list = currentList();
    if (!list) return;
    const task = { id: uid(), text: trimmed, completed: false };
    list.tasks.unshift(task);
    save();
    render();
  }

  function removeTask(id) {
    const list = currentList();
    if (!list) return;
    list.tasks = list.tasks.filter(t => t.id !== id);
    save();
    render();
  }

  function toggleComplete(id) {
    const list = currentList();
    if (!list) return;
    list.tasks = list.tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    save();
    render();
  }

  function clearCompleted() {
    const list = currentList();
    if (!list) return;
    list.tasks = list.tasks.filter(t => !t.completed);
    save();
    render();
  }

  function startEdit(id, textEl) {
    const list = currentList();
    if (!list) return;
    const task = list.tasks.find(t => t.id === id);
    if (!task) return;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = task.text;
    input.className = 'edit-input';
    input.style.flex = '1';
    input.style.padding = '8px';

    const li = textEl.closest('.todo-item');
    li.replaceChild(input, textEl);
    input.focus();

    function commit() {
      const v = input.value.trim();
      if (v) task.text = v;
      save(); render();
    }
    function cancel() { save(); render(); }

    input.addEventListener('blur', commit, { once: true });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { input.blur(); }
      if (e.key === 'Escape') { cancel(); }
    });
  }

  // Renderers
  function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'todo-item';
    li.dataset.id = task.id;

    const checkbox = document.createElement('button');
    checkbox.className = 'checkbox' + (task.completed ? ' checked' : '');
    checkbox.setAttribute('aria-label', task.completed ? 'Mark as active' : 'Mark as completed');

    const text = document.createElement('div');
    text.className = 'todo-text' + (task.completed ? ' completed' : '');
    text.textContent = task.text;
    text.tabIndex = 0;
    text.title = 'Double-click to edit';

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'action-btn edit';
    editBtn.title = 'Edit';
    editBtn.innerHTML = '✏️';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'action-btn delete';
    deleteBtn.title = 'Delete';
    deleteBtn.innerHTML = '🗑️';

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(text);
    li.appendChild(actions);

    // events
    checkbox.addEventListener('click', () => toggleComplete(task.id));
    deleteBtn.addEventListener('click', () => removeTask(task.id));
    editBtn.addEventListener('click', () => startEdit(task.id, text));
    text.addEventListener('dblclick', () => startEdit(task.id, text));
    text.addEventListener('keydown', (e) => { if (e.key === 'Enter') startEdit(task.id, text); });

    return li;
  }

  function render() {
    // render sidebar lists
    $listsSidebar.innerHTML = '';
    store.lists.forEach(l => {
      const li = document.createElement('li');
      li.className = 'list-item' + (l.id === store.activeListId ? ' active' : '');
      li.dataset.id = l.id;

      const left = document.createElement('div');
      left.textContent = l.name;
      left.style.flex = '1';
      left.title = 'Click to open, double-click to rename';

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'del-btn';
      deleteBtn.title = 'Delete list';
      deleteBtn.innerHTML = '✖';

      const right = document.createElement('div');
      right.className = 'count';
      right.textContent = l.tasks.filter(t => !t.completed).length;

      li.appendChild(left);
      li.appendChild(deleteBtn);
      li.appendChild(right);

      // click to open
      li.addEventListener('click', () => switchList(l.id));

  // delete button: stop propagation so it doesn't switch lists
  // Call deleteList() which handles confirmation centrally to avoid double prompts
  deleteBtn.addEventListener('click', (ev) => { ev.stopPropagation(); deleteList(l.id); });

      // double-click to rename using contentEditable (avoids replacing DOM nodes)
      left.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        left.contentEditable = 'true';
        left.focus();
        // position caret at end
        const range = document.createRange();
        range.selectNodeContents(left);
        range.collapse(false);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);

        function finishRename() {
          left.contentEditable = 'false';
          renameList(l.id, left.textContent.trim() || l.name);
        }

        left.addEventListener('blur', finishRename, { once: true });
        left.addEventListener('keydown', function onKey(e2) { if (e2.key === 'Enter') { e2.preventDefault(); left.blur(); } if (e2.key === 'Escape') { left.textContent = l.name; left.blur(); } });
      });

  // keep context menu delete as well; deleteList handles confirmation
  li.addEventListener('contextmenu', (e) => { e.preventDefault(); deleteList(l.id); });

      $listsSidebar.appendChild(li);
    });

    // render current list
    const list = currentList();
    $list.innerHTML = '';
    if (list) {
      // enable inputs
      $input.disabled = false;
      if ($todoAddBtn) $todoAddBtn.disabled = false;
      $input.placeholder = 'Add a new task...';

      $currentListName.textContent = list.name;
      const visible = list.tasks.filter(t => {
        if (filter === 'all') return true;
        if (filter === 'active') return !t.completed;
        if (filter === 'completed') return t.completed;
      });
      visible.forEach(t => $list.appendChild(createTaskElement(t)));
    } else {
      // no list: disable task input and show prompt
      $currentListName.textContent = 'No List';
      $input.disabled = true;
      if ($todoAddBtn) $todoAddBtn.disabled = true;
      $input.placeholder = 'Create a list first...';
      const li = document.createElement('li');
      li.className = 'todo-empty';
      li.textContent = 'No list selected. Create a list from the left sidebar to add tasks.';
      $list.appendChild(li);
    }

    updateFooter();
  }

  function updateFooter() {
    const list = currentList();
    const left = list ? list.tasks.filter(t => !t.completed).length : 0;
    $itemsLeft.textContent = left;
    $filters.forEach(btn => btn.classList.toggle('active', btn.dataset.filter === filter));
  }

  // Event wiring
  $form.addEventListener('submit', (e) => { e.preventDefault(); addTask($input.value); $input.value = ''; $input.focus(); });

  // Guard: prevent adding a task if no list exists (extra safety)
  $form.addEventListener('submit', function guardSubmit(e){
    if (!currentList()){
      e.preventDefault();
      alert('Please create or select a list before adding tasks.');
      return false;
    }
  });

  $newListForm.addEventListener('submit', (e) => {
    e.preventDefault();
    createList($newListName.value.trim() || 'New List');
    $newListName.value = '';
    $newListName.focus();
  });

  $filters.forEach(btn => { btn.addEventListener('click', () => { filter = btn.dataset.filter; render(); }); });
  $clearCompleted.addEventListener('click', () => { clearCompleted(); });

  // rename current list by double-clicking title
  $currentListName.addEventListener('dblclick', () => {
    const list = currentList();
    if (!list) return;
    // Use an inline input while keeping the original H1 in place to avoid orphaned nodes
    const input = document.createElement('input');
    input.type = 'text';
    input.value = list.name;
    input.style.fontSize = '20px';
    input.style.width = '60%';
    // hide the title and insert the input after it
    $currentListName.style.display = 'none';
    $currentListName.insertAdjacentElement('afterend', input);
    input.focus();

    function finish() {
      const newName = input.value.trim() || list.name;
      renameList(list.id, newName);
      // restore title element and remove input
      $currentListName.style.display = '';
      input.remove();
    }

    input.addEventListener('blur', finish, { once: true });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } if (e.key === 'Escape') { input.remove(); $currentListName.style.display = ''; render(); } });
  });

  // init
  function init() { load(); render(); }

  init();
})();

// Sidebar toggle behavior for mobile
(function(){
  const toggle = document.getElementById('sidebar-toggle');
  const overlay = document.getElementById('overlay');
  function openSidebar(){ document.body.classList.add('sidebar-open'); overlay.setAttribute('aria-hidden','false'); }
  function closeSidebar(){ document.body.classList.remove('sidebar-open'); overlay.setAttribute('aria-hidden','true'); }
  if (toggle){
    toggle.addEventListener('click', (e)=>{ e.stopPropagation(); if (document.body.classList.contains('sidebar-open')) closeSidebar(); else openSidebar(); });
  }
  if (overlay){ overlay.addEventListener('click', closeSidebar); }
  // close sidebar when a list is selected (listen globally for clicks on list items)
  document.addEventListener('click', (e)=>{
    if (window.innerWidth <= 800 && document.body.classList.contains('sidebar-open')){
      const target = e.target;
      if (target.closest && target.closest('.list-item')){
        // let the click handler on list-item run first; close shortly after
        setTimeout(closeSidebar, 120);
      }
    }
  });
})();

// Custom confirmation modal helper
(function(){
  const modal = document.getElementById('confirm-modal');
  const msgEl = document.getElementById('confirm-modal-message');
  const btnOk = document.getElementById('confirm-ok');
  const btnCancel = document.getElementById('confirm-cancel');

  // expose globally
  window.confirmModal = function(message){
    return new Promise((resolve) => {
      if (!modal){
        // fallback to native confirm if modal missing
        resolve(window.confirm(message));
        return;
      }
      msgEl.textContent = message;
      modal.setAttribute('aria-hidden','false');
      // trap background scroll
      document.body.classList.add('modal-open');

      function cleanup(){
        modal.setAttribute('aria-hidden','true');
        document.body.classList.remove('modal-open');
        btnOk.removeEventListener('click', onOk);
        btnCancel.removeEventListener('click', onCancel);
        document.removeEventListener('keydown', onKey);
      }

      function onOk(){ cleanup(); resolve(true); }
      function onCancel(){ cleanup(); resolve(false); }
      function onKey(e){ if (e.key === 'Escape') { onCancel(); } }

      btnOk.addEventListener('click', onOk);
      btnCancel.addEventListener('click', onCancel);
      document.addEventListener('keydown', onKey);

      // focus the cancel by default, focus ok if user presses Tab? choose ok focused
      btnOk.focus();
    });
  };
})();
