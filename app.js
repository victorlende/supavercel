// ============================================
// KONFIGURASI SUPABASE
// ============================================
// PENTING: Ganti nilai di bawah dengan milikmu!

const SUPABASE_URL = 'https://ialhkdgyxhmfvhgmnewq.supabase.co'; // Ganti dengan URL Supabase kamu
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlhbGhrZGd5eGhtZnZoZ21uZXdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzNjc5NDAsImV4cCI6MjA3Njk0Mzk0MH0.wI-rqMnPy63Ex69VlsdMEpHVEsbMBQq2O-lv57hYTxQ'; // Ganti dengan API Key kamu

// Inisialisasi Supabase
const { createClient } = window.supabase;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ============================================
// VARIABEL DOM
// ============================================
const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const loading = document.getElementById('loading');
const emptyState = document.getElementById('emptyState');

// ============================================
// EVENT LISTENERS
// ============================================

// Tombol "Tambah" diklik
addBtn.addEventListener('click', addTodo);

// Enter key di input untuk tambah todo
todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

// ============================================
// FUNGSI UTAMA
// ============================================

/**
 * Fungsi untuk MEMBACA semua todo dari database
 * Ini dipanggil saat aplikasi pertama kali dibuka
 */
async function loadTodos() {
    try {
        loading.style.display = 'block';
        
        // Query ke Supabase: ambil semua data dari tabel 'todos'
        // order by created_at DESC = urutkan dari yang terbaru
        const { data, error } = await supabase
            .from('todos')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error loading todos:', error);
            alert('Gagal memuat todo. Cek koneksi internet!');
            return;
        }

        // Render todo ke halaman
        renderTodos(data);
        
    } finally {
        loading.style.display = 'none';
    }
}

/**
 * Fungsi untuk MENAMBAH todo baru
 */
async function addTodo() {
    const title = todoInput.value.trim();
    
    // Validasi: jangan kosong
    if (!title) {
        alert('Masukkan todo terlebih dahulu!');
        return;
    }

    try {
        loading.style.display = 'block';

        // Insert data baru ke tabel 'todos'
        const { data, error } = await supabase
            .from('todos')
            .insert([
                {
                    title: title,
                    completed: false
                }
            ])
            .select(); // .select() biar bisa dapat data yang baru ditambah

        if (error) {
            console.error('Error adding todo:', error);
            alert('Gagal menambah todo');
            return;
        }

        // Reset input
        todoInput.value = '';
        
        // Reload todos dari database
        loadTodos();

    } finally {
        loading.style.display = 'none';
    }
}

/**
 * Fungsi untuk TOGGLE (ubah) status completed todo
 * @param {number} id - ID dari todo
 * @param {boolean} currentStatus - Status saat ini
 */
async function toggleTodo(id, currentStatus) {
    try {
        loading.style.display = 'block';

        // Update: ubah completed menjadi kebalikannya
        const { error } = await supabase
            .from('todos')
            .update({
                completed: !currentStatus
            })
            .eq('id', id); // Syarat: hanya untuk todo dengan id ini

        if (error) {
            console.error('Error toggling todo:', error);
            return;
        }

        // Reload todos dari database
        loadTodos();

    } finally {
        loading.style.display = 'none';
    }
}

/**
 * Fungsi untuk MENGHAPUS todo
 * @param {number} id - ID dari todo yang mau dihapus
 */
async function deleteTodo(id) {
    // Minta konfirmasi ke user
    if (!confirm('Yakin mau hapus?')) {
        return;
    }

    try {
        loading.style.display = 'block';

        // Delete dari database
        const { error } = await supabase
            .from('todos')
            .delete()
            .eq('id', id); // Syarat: hanya hapus yang id-nya cocok

        if (error) {
            console.error('Error deleting todo:', error);
            alert('Gagal menghapus todo');
            return;
        }

        // Reload todos dari database
        loadTodos();

    } finally {
        loading.style.display = 'none';
    }
}

// ============================================
// FUNGSI RENDER (TAMPILKAN DATA)
// ============================================

/**
 * Fungsi untuk menampilkan todo list ke halaman
 * @param {Array} todos - Array berisi semua todo
 */
function renderTodos(todos) {
    // Kosongkan list terlebih dahulu
    todoList.innerHTML = '';

    // Jika tidak ada todo, tampilkan pesan kosong
    if (todos.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    // Loop setiap todo dan buat elemen HTML
    todos.forEach(todo => {
        const li = document.createElement('li');
        li.className = `todo-item ${todo.completed ? 'completed' : ''}`;

        li.innerHTML = `
            <input 
                type="checkbox" 
                class="todo-checkbox"
                ${todo.completed ? 'checked' : ''}
                onchange="toggleTodo(${todo.id}, ${todo.completed})"
            >
            <span class="todo-text">${escapeHtml(todo.title)}</span>
            <button 
                class="btn-delete"
                onclick="deleteTodo(${todo.id})"
            >
                Hapus
            </button>
        `;

        todoList.appendChild(li);
    });
}

/**
 * Fungsi helper untuk mencegah XSS attack
 * (Jangan langsung insert text dari user ke HTML)
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// JALANKAN SAAT HALAMAN DIBUKA
// ============================================
loadTodos();