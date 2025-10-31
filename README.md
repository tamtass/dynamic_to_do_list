# Dynamic To-Do List

A small, accessible To-Do list built with HTML5, CSS3 and vanilla JavaScript.

Features
- Dark grey + pastel green color scheme
- Multiple named lists (sidebar navigation)
- Add, edit, toggle complete, and delete tasks
- Filters: All / Active / Completed
- Clear completed tasks
- Persistent storage using localStorage (migration from the old single-list key is automatic)
- Mobile-friendly responsive sidebar with an off-canvas toggle
- Custom confirmation modal and accessible keyboard interactions

How to run
1. Open `index.html` in your browser (no server required).

Files
- `index.html` — main HTML and app structure
- `css/styles.css` — styling (dark theme + responsive rules)
- `js/script.js` — app logic (lists, tasks, persistence, UI behavior)

Quick usage
- Create a new list from the left sidebar using the input at the bottom. New lists are appended to the bottom.
- Click a list in the sidebar to open it. The currently active list is highlighted.
- Double-click a list name (or the main title) to rename it.
- Use the ✖ button next to a list to delete it. A single confirmation modal will appear.
- Add tasks from the main input. If there is no list (shouldn't happen — the app auto-creates a default list named "To-Do List"), the input is disabled and you'll be prompted to create a list first.

Behavior notes
- Default list: the app always ensures at least one list exists. On first run (or after deleting the last list) a default list named "To-Do List" will be created automatically.
- Custom modal: native confirm() was replaced with a themed, non-blocking modal. The helper `confirmModal(message)` returns a Promise and is used by deletion flows.
- Mobile: on small screens the sidebar turns into an off-canvas panel you can open with the ☰ button; tapping outside or selecting a list closes it.

Accessibility and keyboard
- Buttons and interactive elements include labels and support keyboard actions.
- Edit actions: double-click or press Enter while focused on a task to begin editing. Press Enter to commit (or blur), Escape to cancel.
- Modal: press Escape to cancel.

Development notes / next steps
- Tasks are currently added to the top of their list (most recent first). New lists are appended to the bottom.
- Possible enhancements: drag-and-drop reordering, import/export JSON, undo for deleted lists (snackbar), and focus-trap for the modal.

If you'd like any of the enhancements above, tell me which one to add next.
