// ============================================
// KONFIGURASI SUPABASE
// ============================================
// PENTING: Ganti nilai di bawah dengan milikmu!

const SUPABASE_URL = 'https://ialhkdgyxhmfvhgmnewq.supabase.co'; // Ganti dengan URL Supabase kamu
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlhbGhrZGd5eGhtZnZoZ21uZXdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzNjc5NDAsImV4cCI6MjA3Njk0Mzk0MH0.wI-rqMnPy63Ex69VlsdMEpHVEsbMBQq2O-lv57hYTxQ'; // Ganti dengan API Key kamu

const { createClient } = window.supabase;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ============================================
// STATE MANAGEMENT
// ============================================

const state = {
    todos: [],
    filter: 'all', // all, active, completed
    priorityFilter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    editingId: null,
    darkMode: localStorage.getItem('darkMode') === 'true',
};

// ============================================
// DOM ELEMENTS
// ============================================

const elements = {
    // Input
    todoInput: document.getElementById('todoInput'),
    addBtn: document.getElementById('addBtn'),
    prioritySelect: document.getElementById('prioritySelect'),
    categorySelect: document.getElementById('categorySelect'),
    dueDateInput: document.getElementById('dueDateInput'),

    // Search
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),

    // List
    todoList: document.getElementById('todoList'),
    emptyState: document.getElementById('emptyState'),
    noResults: document.getElementById('noResults'),
    loading: document.getElementById('loading'),

    // Filters
    filterBtns: document.querySelectorAll('.filter-btn'),
    priorityBtns: document.querySelectorAll('.priority-btn'),
    categoryList: document.getElementById('categoryList'),

    // Stats
    totalCount: document.getElementById('totalCount'),
    completedCount: document.getElementById('completedCount'),
    progressFill: document.getElementById('progressFill'),
    progressPercent: document.getElementById('progressPercent'),

    // Modal
    editModal: document.getElementById('editModal'),
    editTitleInput: document.getElementById('editTitleInput'),
    editPrioritySelect: document.getElementById('editPrioritySelect'),
    editCategorySelect: document.getElementById('editCategorySelect'),
    editDueDateInput: document.getElementById('editDueDateInput'),
    editDescriptionInput: document.getElementById('editDescriptionInput'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    saveEditBtn: document.getElementById('saveEditBtn'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),

    // Dark mode
    darkModeBtn: document.getElementById('darkModeBtn'),

    // Help
    helpModal: document.getElementById('helpModal'),
    closeHelpBtn: document.getElementById('closeHelpBtn'),
};

// ============================================
// EVENT LISTENERS SETUP
// ============================================

function setupEventListeners() {
    // Add todo
    elements.addBtn.addEventListener('click', addTodo);
    elements.todoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTodo();
    });

    // Search
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase();
        renderTodos();
    });

    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        renderTodos();
    });

    // Filters
    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            elements.filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.filter = e.target.dataset.filter;
            renderTodos();
        });
    });

    // Priority filters
    elements.priorityBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            elements.priorityBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.priorityFilter = e.target.dataset.priority;
            renderTodos();
        });
    });

    // Modal
    elements.closeModalBtn.addEventListener('click', closeModal);
    elements.cancelEditBtn.addEventListener('click', closeModal);
    elements.saveEditBtn.addEventListener('click', saveEdit);

    // Dark mode
    elements.darkModeBtn.addEventListener('click', toggleDarkMode);

    // Help modal
    elements.closeHelpBtn.addEventListener('click', () => {
        elements.helpModal.style.display = 'none';
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);

    // Close modal on outside click
    elements.editModal.addEventListener('click', (e) => {
        if (e.target === elements.editModal) closeModal();
    });

    elements.helpModal.addEventListener('click', (e) => {
        if (e.target === elements.helpModal) {
            elements.helpModal.style.display = 'none';
        }
    });
}

// ============================================
// KEYBOARD SHORTCUTS
// ============================================

function handleKeyboardShortcuts(e) {
    // Ctrl + K - Focus input
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        elements.todoInput.focus();
    }

    // Ctrl + / - Show help
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        elements.helpModal.style.display = 'flex';
    }
}

// ============================================
// DARK MODE
// ============================================

function toggleDarkMode() {
    state.darkMode = !state.darkMode;
    document.documentElement.classList.toggle('dark-mode', state.darkMode);
    localStorage.setItem('darkMode', state.darkMode);
    updateDarkModeButton();
}

function updateDarkModeButton() {
    elements.darkModeBtn.textContent = state.darkMode ? '☀️' : '🌙';
}

function initDarkMode() {
    if (state.darkMode) {
        document.documentElement.classList.add('dark-mode');
    }
    updateDarkModeButton();
}

// ============================================
// CRUD OPERATIONS
// ============================================

/**
 * Tambah todo baru
 */
async function addTodo() {
    const title = elements.todoInput.value.trim();
    const priority = elements.prioritySelect.value;
    const category = elements.categorySelect.value;
    const dueDate = elements.dueDateInput.value;

    if (!title) {
        alert('Masukkan tugas terlebih dahulu!');
        return;
    }

    try {
        showLoading(true);

        const { data, error } = await supabase
            .from('todos')
            .insert([{
                title,
                priority,
                category,
                due_date: dueDate || null,
                completed: false
            }])
            .select();

        if (error) throw error;

        // Reset form
        elements.todoInput.value = '';
        elements.prioritySelect.value = 'medium';
        elements.categorySelect.value = 'work';
        elements.dueDateInput.value = '';

        loadTodos();

    } catch (err) {
        console.error('Error adding todo:', err);
        alert('Gagal menambah todo');
    } finally {
        showLoading(false);
    }
}

/**
 * Load semua todos
 */
async function loadTodos() {
    try {
        showLoading(true);

        const { data, error } = await supabase
            .from('todos')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        state.todos = data || [];
        renderTodos();
        updateStats();

    } catch (err) {
        console.error('Error loading todos:', err);
        alert('Gagal memuat todo');
    } finally {
        showLoading(false);
    }
}

/**
 * Toggle status completed
 */
async function toggleTodo(id, currentStatus) {
    try {
        const { error } = await supabase
            .from('todos')
            .update({ completed: !currentStatus })
            .eq('id', id);

        if (error) throw error;

        loadTodos();

    } catch (err) {
        console.error('Error toggling todo:', err);
    }
}

/**
 * Delete todo
 */
async function deleteTodo(id) {
    if (!confirm('Yakin mau hapus?')) return;

    try {
        const { error } = await supabase
            .from('todos')
            .delete()
            .eq('id', id);

        if (error) throw error;

        loadTodos();

    } catch (err) {
        console.error('Error deleting todo:', err);
    }
}

/**
 * Open edit modal
 */
function openEditModal(id) {
    const todo = state.todos.find(t => t.id === id);
    if (!todo) return;

    state.editingId = id;
    elements.editTitleInput.value = todo.title;
    elements.editPrioritySelect.value = todo.priority;
    elements.editCategorySelect.value = todo.category;
    elements.editDueDateInput.value = todo.due_date || '';
    elements.editDescriptionInput.value = todo.description || '';

    elements.editModal.style.display = 'flex';
    elements.editTitleInput.focus();
}

/**
 * Save edit
 */
async function saveEdit() {
    if (!state.editingId) return;

    const title = elements.editTitleInput.value.trim();
    if (!title) {
        alert('Judul tidak boleh kosong!');
        return;
    }

    try {
        const { error } = await supabase
            .from('todos')
            .update({
                title,
                priority: elements.editPrioritySelect.value,
                category: elements.editCategorySelect.value,
                due_date: elements.editDueDateInput.value || null,
                description: elements.editDescriptionInput.value
            })
            .eq('id', state.editingId);

        if (error) throw error;

        closeModal();
        loadTodos();

    } catch (err) {
        console.error('Error updating todo:', err);
        alert('Gagal update todo');
    }
}

/**
 * Close modal
 */
function closeModal() {
    elements.editModal.style.display = 'none';
    state.editingId = null;
}

// ============================================
// FILTERING & SEARCHING
// ============================================

/**
 * Get filtered todos
 */
function getFilteredTodos() {
    let filtered = state.todos;

    // Status filter
    if (state.filter === 'active') {
        filtered = filtered.filter(t => !t.completed);
    } else if (state.filter === 'completed') {
        filtered = filtered.filter(t => t.completed);
    }

    // Priority filter
    if (state.priorityFilter !== 'all') {
        filtered = filtered.filter(t => t.priority === state.priorityFilter);
    }

    // Category filter
    if (state.categoryFilter !== 'all') {
        filtered = filtered.filter(t => t.category === state.categoryFilter);
    }

    // Search filter
    if (state.searchQuery) {
        filtered = filtered.filter(t =>
            t.title.toLowerCase().includes(state.searchQuery)
        );
    }

    return filtered;
}

// ============================================
// RENDERING
// ============================================

/**
 * Render todo list
 */
function renderTodos() {
    const filteredTodos = getFilteredTodos();

    if (filteredTodos.length === 0) {
        elements.todoList.innerHTML = '';
        if (state.searchQuery) {
            elements.noResults.style.display = 'block';
            elements.emptyState.style.display = 'none';
        } else {
            elements.noResults.style.display = 'none';
            elements.emptyState.style.display = 'block';
        }
        return;
    }

    elements.emptyState.style.display = 'none';
    elements.noResults.style.display = 'none';

    elements.todoList.innerHTML = filteredTodos.map(todo => `
        <li class="todo-item ${todo.completed ? 'completed' : ''}">
            <div class="todo-priority ${todo.priority}"></div>
            
            <input 
                type="checkbox" 
                class="todo-checkbox"
                ${todo.completed ? 'checked' : ''}
                onchange="toggleTodo(${todo.id}, ${todo.completed})"
            >
            
            <div class="todo-content">
                <div class="todo-header">
                    <span class="todo-text">${escapeHtml(todo.title)}</span>
                    <span class="todo-category">${getCategoryEmoji(todo.category)} ${todo.category}</span>
                </div>
                <div class="todo-meta">
                    ${todo.due_date ? `
                        <span class="todo-date">
                            📅 ${formatDate(todo.due_date)}
                        </span>
                    ` : ''}
                </div>
            </div>
            
            <div class="todo-actions">
                <button 
                    class="btn-edit"
                    onclick="openEditModal(${todo.id})"
                    title="Edit"
                >
                    ✏️
                </button>
                <button 
                    class="btn-delete-small"
                    onclick="deleteTodo(${todo.id})"
                    title="Delete"
                >
                    🗑️
                </button>
            </div>
        </li>
    `).join('');
}

// ============================================
// STATS & PROGRESS
// ============================================

/**
 * Update statistics
 */
function updateStats() {
    const total = state.todos.length;
    const completed = state.todos.filter(t => t.completed).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    elements.totalCount.textContent = total;
    elements.completedCount.textContent = completed;
    elements.progressPercent.textContent = percent + '%';
    elements.progressFill.style.width = percent + '%';
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Escape HTML untuk prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Format date
 */
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

/**
 * Get category emoji
 */
function getCategoryEmoji(category) {
    const emojis = {
        work: '💼',
        personal: '👤',
        shopping: '🛒',
        health: '💪',
        learning: '📚'
    };
    return emojis[category] || '📌';
}

/**
 * Show/hide loading
 */
function showLoading(show) {
    elements.loading.style.display = show ? 'flex' : 'none';
}

// ============================================
// INITIALIZATION
// ============================================

function init() {
    initDarkMode();
    setupEventListeners();
    loadTodos();
}

// Start aplikasi
init();
