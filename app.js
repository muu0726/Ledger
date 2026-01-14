/* ============================================
   Smart Ledger - Application JavaScript
   ============================================ */

// ============================================
// データ構造とデフォルト値
// ============================================
const DEFAULT_EXPENSE_CATEGORIES = [
    '食費', '日用品', '交通費', '住居費', '光熱費',
    '通信費', '娯楽', '医療費', '教育費', '衣服', 'その他'
];

const DEFAULT_INCOME_CATEGORIES = [
    '給与', '副業', '投資', 'ボーナス', 'その他'
];

// ============================================
// ストレージキー
// ============================================
const STORAGE_KEYS = {
    TRANSACTIONS: 'smartLedger_transactions',
    CATEGORIES: 'smartLedger_categories',
    BUDGET: 'smartLedger_budget',
    FIXED_EXPENSES: 'smartLedger_fixedExpenses',
    THEME: 'smartLedger_theme',
    LAST_FIXED_CHECK: 'smartLedger_lastFixedCheck',
    ACHIEVEMENTS: 'smartLedger_achievements'
};

// ============================================
// 実績定義
// ============================================
const ACHIEVEMENTS = [
    // 記録系
    { id: 'first_entry', name: '初めての一歩', desc: '最初の取引を記録', icon: '🎉', check: (s) => s.transactions.length >= 1 },
    { id: 'ten_entries', name: '記録の達人', desc: '10件の取引を記録', icon: '📝', check: (s) => s.transactions.length >= 10 },
    { id: 'fifty_entries', name: '継続は力なり', desc: '50件の取引を記録', icon: '🏆', check: (s) => s.transactions.length >= 50 },
    { id: 'hundred_entries', name: 'マスター記帳者', desc: '100件の取引を記録', icon: '👑', check: (s) => s.transactions.length >= 100 },
    { id: 'five_hundred', name: 'レジェンド', desc: '500件の取引を記録', icon: '🌟', check: (s) => s.transactions.length >= 500 },

    // 予算系
    { id: 'budget_set', name: '計画的な人', desc: '月間予算を設定', icon: '📊', check: (s) => s.budget > 0 },
    {
        id: 'under_budget', name: '予算達成', desc: '予算内で月を終える', icon: '💰', check: (s) => {
            if (s.budget <= 0) return false;
            const monthlyExpense = s.transactions.filter(t => t.type === 'expense' && t.date.startsWith(s.currentMonth)).reduce((sum, t) => sum + t.amount, 0);
            return monthlyExpense <= s.budget;
        }
    },
    {
        id: 'budget_half', name: '倹約家', desc: '予算の50%以下で月を終える', icon: '💎', check: (s) => {
            if (s.budget <= 0) return false;
            const monthlyExpense = s.transactions.filter(t => t.type === 'expense' && t.date.startsWith(s.currentMonth)).reduce((sum, t) => sum + t.amount, 0);
            return monthlyExpense <= s.budget * 0.5;
        }
    },

    // 収入系
    { id: 'income_10k', name: '万札ゲット', desc: '1万円以上の収入を記録', icon: '💵', check: (s) => s.transactions.some(t => t.type === 'income' && t.amount >= 10000) },
    { id: 'income_100k', name: '大金持ち', desc: '10万円以上の収入を記録', icon: '💴', check: (s) => s.transactions.some(t => t.type === 'income' && t.amount >= 100000) },
    { id: 'income_1m', name: 'ミリオネア', desc: '100万円以上の収入を記録', icon: '🤑', check: (s) => s.transactions.some(t => t.type === 'income' && t.amount >= 1000000) },
    { id: 'total_income_1m', name: '累計100万', desc: '累計収入100万円達成', icon: '🏅', check: (s) => s.transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0) >= 1000000 },

    // 節約系
    { id: 'small_purchase', name: 'コスパ王', desc: '100円以下の支出を記録', icon: '🪙', check: (s) => s.transactions.some(t => t.type === 'expense' && t.amount <= 100) },
    {
        id: 'no_expense_day', name: '無支出デー', desc: '1日支出ゼロを達成', icon: '🎯', check: (s) => {
            const today = new Date().toISOString().slice(0, 10);
            return !s.transactions.some(t => t.type === 'expense' && t.date === today);
        }
    },

    // カテゴリ・タグ系
    { id: 'category_master', name: 'カテゴリマスター', desc: '5種類以上のカテゴリを使用', icon: '🏷️', check: (s) => new Set(s.transactions.map(t => t.category)).size >= 5 },
    {
        id: 'all_categories', name: 'フルコンプ', desc: '全カテゴリを使用', icon: '🎨', check: (s) => {
            const usedCats = new Set(s.transactions.map(t => t.category));
            return usedCats.size >= 10;
        }
    },
    { id: 'tag_user', name: 'タグ活用者', desc: 'タグを使って記録', icon: '🔖', check: (s) => s.transactions.some(t => t.tags && t.tags.length > 0) },
    {
        id: 'tag_master', name: 'タグマスター', desc: '10種類以上のタグを使用', icon: '📌', check: (s) => {
            const allTags = new Set();
            s.transactions.forEach(t => (t.tags || []).forEach(tag => allTags.add(tag)));
            return allTags.size >= 10;
        }
    },

    // 固定費系
    { id: 'fixed_setup', name: '自動化の達人', desc: '固定費を登録', icon: '⚙️', check: (s) => s.fixedExpenses.length >= 1 },
    { id: 'fixed_five', name: 'サブスク管理者', desc: '5件の固定費を登録', icon: '🔄', check: (s) => s.fixedExpenses.length >= 5 },

    // 特殊系
    { id: 'first_income', name: '初収入', desc: '初めての収入を記録', icon: '🌱', check: (s) => s.transactions.some(t => t.type === 'income') },
    {
        id: 'balanced', name: 'バランサー', desc: '収入と支出の件数が同じ', icon: '⚖️', check: (s) => {
            const income = s.transactions.filter(t => t.type === 'income').length;
            const expense = s.transactions.filter(t => t.type === 'expense').length;
            return income > 0 && income === expense;
        }
    },
    {
        id: 'night_owl', name: '夜更かし記帳', desc: '深夜0-5時に記録', icon: '🦉', check: (s) => {
            const hour = new Date().getHours();
            return hour >= 0 && hour < 5 && s.transactions.length > 0;
        }
    },
    {
        id: 'early_bird', name: '早起き記帳', desc: '早朝5-7時に記録', icon: '🐦', check: (s) => {
            const hour = new Date().getHours();
            return hour >= 5 && hour < 7 && s.transactions.length > 0;
        }
    },
    { id: 'lucky_seven', name: 'ラッキーセブン', desc: '7777円の取引を記録', icon: '🍀', check: (s) => s.transactions.some(t => t.amount === 7777) },
    { id: 'round_number', name: 'キリ番ゲッター', desc: '10000円ちょうどの取引', icon: '🎰', check: (s) => s.transactions.some(t => t.amount === 10000) }
];

// ============================================
// アプリケーション状態
// ============================================
let state = {
    transactions: [],
    categories: {
        expense: [...DEFAULT_EXPENSE_CATEGORIES],
        income: [...DEFAULT_INCOME_CATEGORIES]
    },
    budget: 0,
    fixedExpenses: [],
    currentMonth: new Date().toISOString().slice(0, 7),
    editingTransactionId: null,
    currentCategoryType: 'expense',
    unlockedAchievements: []
};

// ============================================
// Chart.js インスタンス
// ============================================
let categoryChart = null;
let monthlyChart = null;

// ============================================
// 初期化
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    loadFromStorage();
    checkAndAddFixedExpenses();
    initializeUI();
    renderAll();
    initializeCharts();
});

// ============================================
// ストレージ操作
// ============================================
function loadFromStorage() {
    try {
        // トランザクション
        const transactions = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
        if (transactions) {
            state.transactions = JSON.parse(transactions);
        }

        // カテゴリ
        const categories = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
        if (categories) {
            state.categories = JSON.parse(categories);
        }

        // 予算
        const budget = localStorage.getItem(STORAGE_KEYS.BUDGET);
        if (budget) {
            state.budget = parseInt(budget, 10);
        }

        // 固定費
        const fixedExpenses = localStorage.getItem(STORAGE_KEYS.FIXED_EXPENSES);
        if (fixedExpenses) {
            state.fixedExpenses = JSON.parse(fixedExpenses);
        }

        // テーマ
        const theme = localStorage.getItem(STORAGE_KEYS.THEME);
        if (theme) {
            document.documentElement.setAttribute('data-theme', theme);
        } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
            document.documentElement.setAttribute('data-theme', 'light');
        }
    } catch (error) {
        console.error('Error loading from storage:', error);
    }
}

function saveToStorage() {
    try {
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(state.transactions));
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(state.categories));
        localStorage.setItem(STORAGE_KEYS.BUDGET, state.budget.toString());
        localStorage.setItem(STORAGE_KEYS.FIXED_EXPENSES, JSON.stringify(state.fixedExpenses));
    } catch (error) {
        console.error('Error saving to storage:', error);
    }
}

// ============================================
// UI初期化
// ============================================
function initializeUI() {
    // 月フィルター初期化
    const monthFilter = document.getElementById('monthFilter');
    monthFilter.value = state.currentMonth;
    monthFilter.addEventListener('change', (e) => {
        state.currentMonth = e.target.value;
        renderAll();
        updateCharts();
    });

    // 日付入力の初期値
    document.getElementById('transactionDate').valueAsDate = new Date();

    // イベントリスナー設定
    setupEventListeners();

    // カテゴリセレクト更新
    updateCategorySelects();
}

function setupEventListeners() {
    // FABボタン
    document.getElementById('addTransactionBtn').addEventListener('click', openAddTransactionModal);

    // トランザクションモーダル
    document.getElementById('closeTransactionModal').addEventListener('click', closeTransactionModal);
    document.getElementById('cancelTransaction').addEventListener('click', closeTransactionModal);
    document.getElementById('transactionForm').addEventListener('submit', handleTransactionSubmit);
    document.querySelector('#transactionModal .modal-overlay').addEventListener('click', closeTransactionModal);

    // 設定モーダル
    document.getElementById('settingsBtn').addEventListener('click', openSettingsModal);
    document.getElementById('closeSettingsModal').addEventListener('click', closeSettingsModal);
    document.querySelector('#settingsModal .modal-overlay').addEventListener('click', closeSettingsModal);

    // タイプ切り替え時のカテゴリ更新
    document.querySelectorAll('input[name="transactionType"]').forEach(radio => {
        radio.addEventListener('change', updateCategorySelects);
    });

    // 設定タブ
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchSettingsTab(btn.dataset.tab));
    });

    // 予算保存
    document.getElementById('saveBudget').addEventListener('click', saveBudget);

    // カテゴリタイプ切り替え
    document.querySelectorAll('.category-type-toggle .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => switchCategoryType(btn.dataset.type));
    });

    // カテゴリ追加
    document.getElementById('addCategory').addEventListener('click', addCategory);

    // 固定費
    document.getElementById('addFixedBtn').addEventListener('click', showFixedForm);
    document.getElementById('cancelFixed').addEventListener('click', hideFixedForm);
    document.getElementById('saveFixed').addEventListener('click', saveFixedExpense);

    // データ管理
    document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);
    document.getElementById('exportJson').addEventListener('click', exportJson);
    document.getElementById('importJson').addEventListener('change', importJson);
    document.getElementById('resetData').addEventListener('click', resetData);
}

// ============================================
// モーダル操作
// ============================================
function openAddTransactionModal() {
    state.editingTransactionId = null;
    document.getElementById('modalTitle').textContent = '取引を追加';
    document.getElementById('transactionForm').reset();
    document.getElementById('transactionDate').valueAsDate = new Date();
    document.getElementById('typeExpense').checked = true;
    updateCategorySelects();
    document.getElementById('transactionModal').classList.add('active');
}

function openEditTransactionModal(id) {
    const transaction = state.transactions.find(t => t.id === id);
    if (!transaction) return;

    state.editingTransactionId = id;
    document.getElementById('modalTitle').textContent = '取引を編集';
    document.getElementById('transactionId').value = id;
    document.getElementById('transactionDate').value = transaction.date;
    document.getElementById('transactionName').value = transaction.name;
    document.getElementById('transactionAmount').value = transaction.amount;

    if (transaction.type === 'income') {
        document.getElementById('typeIncome').checked = true;
    } else {
        document.getElementById('typeExpense').checked = true;
    }

    updateCategorySelects();
    document.getElementById('transactionCategory').value = transaction.category;
    document.getElementById('transactionModal').classList.add('active');
}

function closeTransactionModal() {
    document.getElementById('transactionModal').classList.remove('active');
    state.editingTransactionId = null;
}

function openSettingsModal() {
    renderCategoryList();
    renderFixedList();
    renderAchievements();
    document.getElementById('monthlyBudget').value = state.budget || '';
    document.getElementById('settingsModal').classList.add('active');
}

function closeSettingsModal() {
    document.getElementById('settingsModal').classList.remove('active');
}

// ============================================
// トランザクション操作
// ============================================
function handleTransactionSubmit(e) {
    e.preventDefault();

    const date = document.getElementById('transactionDate').value;
    const name = document.getElementById('transactionName').value.trim();
    const amount = parseInt(document.getElementById('transactionAmount').value, 10);
    const type = document.querySelector('input[name="transactionType"]:checked').value;
    const category = document.getElementById('transactionCategory').value;
    const tagsInput = document.getElementById('transactionTags');
    const tags = tagsInput ? parseTags(tagsInput.value) : [];

    if (!date || !name || !amount || !category) {
        alert('すべての項目を入力してください');
        return;
    }

    if (state.editingTransactionId) {
        // 編集
        const index = state.transactions.findIndex(t => t.id === state.editingTransactionId);
        if (index !== -1) {
            state.transactions[index] = {
                ...state.transactions[index],
                date,
                name,
                amount,
                type,
                category,
                tags
            };
        }
    } else {
        // 新規追加
        const transaction = {
            id: Date.now().toString(),
            date,
            name,
            amount,
            type,
            category,
            tags,
            createdAt: new Date().toISOString()
        };
        state.transactions.push(transaction);
    }

    saveToStorage();
    closeTransactionModal();
    renderAll();
    updateCharts();

    // 実績チェック
    checkAchievements();

    // タグ入力をクリア
    if (tagsInput) {
        tagsInput.value = '';
        document.getElementById('tagsPreview').innerHTML = '';
    }
}

function deleteTransaction(id) {
    if (!confirm('この取引を削除しますか？')) return;

    state.transactions = state.transactions.filter(t => t.id !== id);
    saveToStorage();
    renderAll();
    updateCharts();
}

// ============================================
// レンダリング
// ============================================
function renderAll() {
    renderSummary();
    renderBudgetProgress();
    renderTransactionsList();
}

function renderSummary() {
    const currentMonthTransactions = getTransactionsForMonth(state.currentMonth);

    const income = currentMonthTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const expense = currentMonthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expense;

    const totalBalance = state.transactions.reduce((sum, t) => {
        return t.type === 'income' ? sum + t.amount : sum - t.amount;
    }, 0);

    document.getElementById('monthlyIncome').textContent = formatCurrency(income);
    document.getElementById('monthlyExpense').textContent = formatCurrency(expense);
    document.getElementById('monthlyBalance').textContent = formatCurrency(balance);
    document.getElementById('totalBalance').textContent = formatCurrency(totalBalance);

    // 残高の色を変更
    const balanceEl = document.getElementById('monthlyBalance');
    balanceEl.style.color = balance >= 0 ? 'var(--income-color)' : 'var(--expense-color)';
}

function renderBudgetProgress() {
    const currentMonthTransactions = getTransactionsForMonth(state.currentMonth);
    const expense = currentMonthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const budgetInfo = document.getElementById('budgetInfo');
    const budgetProgress = document.getElementById('budgetProgress');
    const budgetUsed = document.getElementById('budgetUsed');
    const budgetPercentage = document.getElementById('budgetPercentage');
    const budgetWarning = document.getElementById('budgetWarning');

    if (state.budget > 0) {
        const percentage = Math.min((expense / state.budget) * 100, 100);

        budgetInfo.textContent = `予算: ${formatCurrency(state.budget)}`;
        budgetProgress.style.width = `${percentage}%`;
        budgetUsed.textContent = formatCurrency(expense);
        budgetPercentage.textContent = `${Math.round(percentage)}%`;

        if (percentage >= 100) {
            budgetProgress.style.background = 'var(--danger-color)';
            budgetWarning.textContent = '⚠️ 予算を超過しています！';
            budgetWarning.style.display = 'block';
        } else if (percentage >= 80) {
            budgetProgress.style.background = 'var(--warning-color)';
            budgetWarning.textContent = '⚠️ 予算の80%を超えています！';
            budgetWarning.style.display = 'block';
        } else {
            budgetProgress.style.background = 'var(--accent-gradient)';
            budgetWarning.style.display = 'none';
        }
    } else {
        budgetInfo.textContent = '予算: 未設定';
        budgetProgress.style.width = '0%';
        budgetUsed.textContent = formatCurrency(expense);
        budgetPercentage.textContent = '-';
        budgetWarning.style.display = 'none';
    }
}

function renderTransactionsList() {
    const tbody = document.getElementById('transactionsList');
    const emptyState = document.getElementById('emptyState');
    const transactions = getTransactionsForMonth(state.currentMonth);

    // 日付で降順ソート
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (transactions.length === 0) {
        tbody.innerHTML = '';
        emptyState.classList.add('visible');
        return;
    }

    emptyState.classList.remove('visible');

    tbody.innerHTML = transactions.map(t => `
        <tr>
            <td>${formatDate(t.date)}</td>
            <td>${escapeHtml(t.name)}</td>
            <td><span class="category-badge">${escapeHtml(t.category)}</span></td>
            <td class="${t.type === 'income' ? 'amount-income' : 'amount-expense'}">
                ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
            </td>
            <td>
                <div class="action-btns">
                    <button class="action-btn" onclick="openEditTransactionModal('${t.id}')" aria-label="編集">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="action-btn delete" onclick="deleteTransaction('${t.id}')" aria-label="削除">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                        </svg>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ============================================
// Chart.js グラフ
// ============================================
function initializeCharts() {
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    const monthlyCtx = document.getElementById('monthlyChart').getContext('2d');

    // カテゴリ別支出（円グラフ）
    categoryChart = new Chart(categoryCtx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: generateColors(10),
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: '#a0a0a0',
                        padding: 15,
                        usePointStyle: true,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.raw / total) * 100).toFixed(1);
                            return `${context.label}: ${formatCurrency(context.raw)} (${percentage}%)`;
                        }
                    }
                }
            },
            cutout: '60%'
        }
    });

    // 月次推移（棒グラフ）
    monthlyChart = new Chart(monthlyCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [
                {
                    label: '収入',
                    data: [],
                    backgroundColor: 'rgba(34, 197, 94, 0.8)',
                    borderRadius: 6
                },
                {
                    label: '支出',
                    data: [],
                    backgroundColor: 'rgba(239, 68, 68, 0.8)',
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#a0a0a0',
                        usePointStyle: true,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.dataset.label}: ${formatCurrency(context.raw)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#a0a0a0' }
                },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: {
                        color: '#a0a0a0',
                        callback: (value) => formatCurrency(value)
                    }
                }
            }
        }
    });

    updateCharts();
}

function updateCharts() {
    updateCategoryChart();
    updateMonthlyChart();
}

function updateCategoryChart() {
    const transactions = getTransactionsForMonth(state.currentMonth);
    const expensesByCategory = {};

    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });

    const labels = Object.keys(expensesByCategory);
    const data = Object.values(expensesByCategory);

    categoryChart.data.labels = labels;
    categoryChart.data.datasets[0].data = data;
    categoryChart.data.datasets[0].backgroundColor = generateColors(labels.length);
    categoryChart.update();
}

function updateMonthlyChart() {
    const months = getLast6Months();
    const incomeData = [];
    const expenseData = [];

    months.forEach(month => {
        const transactions = getTransactionsForMonth(month);
        const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const expense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        incomeData.push(income);
        expenseData.push(expense);
    });

    monthlyChart.data.labels = months.map(m => {
        const [year, month] = m.split('-');
        return `${month}月`;
    });
    monthlyChart.data.datasets[0].data = incomeData;
    monthlyChart.data.datasets[1].data = expenseData;
    monthlyChart.update();
}

// ============================================
// 設定機能
// ============================================
function switchSettingsTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === `tab-${tabId}`);
    });
}

function saveBudget() {
    const budgetInput = document.getElementById('monthlyBudget');
    state.budget = parseInt(budgetInput.value, 10) || 0;
    saveToStorage();
    renderBudgetProgress();
    alert('予算を保存しました');
}

// ============================================
// カテゴリ管理
// ============================================
function switchCategoryType(type) {
    state.currentCategoryType = type;
    document.querySelectorAll('.category-type-toggle .toggle-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === type);
    });
    renderCategoryList();
}

function renderCategoryList() {
    const list = document.getElementById('categoryList');
    const categories = state.categories[state.currentCategoryType];

    list.innerHTML = categories.map(cat => `
        <div class="category-item">
            <span>${escapeHtml(cat)}</span>
            <button onclick="deleteCategory('${escapeHtml(cat)}')" aria-label="削除">✕</button>
        </div>
    `).join('');
}

function addCategory() {
    const input = document.getElementById('newCategoryName');
    const name = input.value.trim();

    if (!name) {
        alert('カテゴリ名を入力してください');
        return;
    }

    if (state.categories[state.currentCategoryType].includes(name)) {
        alert('このカテゴリは既に存在します');
        return;
    }

    state.categories[state.currentCategoryType].push(name);
    saveToStorage();
    renderCategoryList();
    updateCategorySelects();
    input.value = '';
}

function deleteCategory(name) {
    if (!confirm(`カテゴリ「${name}」を削除しますか？`)) return;

    state.categories[state.currentCategoryType] =
        state.categories[state.currentCategoryType].filter(c => c !== name);
    saveToStorage();
    renderCategoryList();
    updateCategorySelects();
}

function updateCategorySelects() {
    const type = document.querySelector('input[name="transactionType"]:checked')?.value || 'expense';
    const categories = state.categories[type];

    const selects = [
        document.getElementById('transactionCategory'),
        document.getElementById('fixedCategory')
    ];

    selects.forEach(select => {
        if (select) {
            select.innerHTML = categories.map(cat =>
                `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`
            ).join('');
        }
    });
}

// ============================================
// 固定費管理
// ============================================
function showFixedForm() {
    document.getElementById('fixedForm').style.display = 'block';
    document.getElementById('addFixedBtn').style.display = 'none';
    updateCategorySelects();
}

function hideFixedForm() {
    document.getElementById('fixedForm').style.display = 'none';
    document.getElementById('addFixedBtn').style.display = 'block';
    document.getElementById('fixedName').value = '';
    document.getElementById('fixedAmount').value = '';
    document.getElementById('fixedDay').value = '';
}

function saveFixedExpense() {
    const name = document.getElementById('fixedName').value.trim();
    const amount = parseInt(document.getElementById('fixedAmount').value, 10);
    const day = parseInt(document.getElementById('fixedDay').value, 10);
    const category = document.getElementById('fixedCategory').value;

    if (!name || !amount || !day || !category) {
        alert('すべての項目を入力してください');
        return;
    }

    if (day < 1 || day > 31) {
        alert('日付は1〜31の間で入力してください');
        return;
    }

    const fixedExpense = {
        id: Date.now().toString(),
        name,
        amount,
        day,
        category
    };

    state.fixedExpenses.push(fixedExpense);
    saveToStorage();
    renderFixedList();
    hideFixedForm();
}

function renderFixedList() {
    const list = document.getElementById('fixedList');

    if (state.fixedExpenses.length === 0) {
        list.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">固定費が登録されていません</p>';
        return;
    }

    list.innerHTML = state.fixedExpenses.map(fixed => `
        <div class="fixed-item">
            <div class="fixed-item-info">
                <span class="fixed-item-name">${escapeHtml(fixed.name)}</span>
                <span class="fixed-item-details">毎月${fixed.day}日 / ${escapeHtml(fixed.category)}</span>
            </div>
            <div class="fixed-item-actions">
                <span style="color: var(--expense-color); font-weight: 600;">
                    ${formatCurrency(fixed.amount)}
                </span>
                <button class="action-btn delete" onclick="deleteFixedExpense('${fixed.id}')" style="margin-left: 0.5rem;">
                    ✕
                </button>
            </div>
        </div>
    `).join('');
}

function deleteFixedExpense(id) {
    if (!confirm('この固定費を削除しますか？')) return;

    state.fixedExpenses = state.fixedExpenses.filter(f => f.id !== id);
    saveToStorage();
    renderFixedList();
}

function checkAndAddFixedExpenses() {
    const today = new Date();
    const currentMonth = today.toISOString().slice(0, 7);
    const lastCheck = localStorage.getItem(STORAGE_KEYS.LAST_FIXED_CHECK);

    // 今月既にチェック済みなら何もしない
    if (lastCheck === currentMonth) return;

    state.fixedExpenses.forEach(fixed => {
        // 今月の該当日付で既に同じ固定費が登録されているかチェック
        const targetDate = `${currentMonth}-${String(fixed.day).padStart(2, '0')}`;
        const exists = state.transactions.some(t =>
            t.date === targetDate &&
            t.name === fixed.name &&
            t.amount === fixed.amount &&
            t.isFixed === true
        );

        if (!exists) {
            // 日付が有効かチェック（例：2月31日は存在しない）
            const dateObj = new Date(targetDate);
            if (dateObj.getMonth() === today.getMonth()) {
                state.transactions.push({
                    id: `fixed_${Date.now()}_${fixed.id}`,
                    date: targetDate,
                    name: fixed.name,
                    amount: fixed.amount,
                    type: 'expense',
                    category: fixed.category,
                    isFixed: true,
                    createdAt: new Date().toISOString()
                });
            }
        }
    });

    localStorage.setItem(STORAGE_KEYS.LAST_FIXED_CHECK, currentMonth);
    saveToStorage();
}

// ============================================
// データ管理
// ============================================
function exportCsv() {
    const transactions = document.getElementById('monthFilter').value
        ? getTransactionsForMonth(state.currentMonth)
        : state.transactions;

    const headers = ['日付', '項目', 'カテゴリ', 'タイプ', '金額'];
    const rows = transactions.map(t => [
        t.date,
        t.name,
        t.category,
        t.type === 'income' ? '収入' : '支出',
        t.amount
    ]);

    const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');

    // BOM付きUTF-8
    const bom = '\uFEFF';
    const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8' });
    downloadBlob(blob, `smart_ledger_${state.currentMonth}.csv`);
}

function exportJson() {
    const data = {
        transactions: state.transactions,
        categories: state.categories,
        budget: state.budget,
        fixedExpenses: state.fixedExpenses,
        exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `smart_ledger_backup_${new Date().toISOString().slice(0, 10)}.json`);
}

function importJson(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);

            if (data.transactions) state.transactions = data.transactions;
            if (data.categories) state.categories = data.categories;
            if (data.budget !== undefined) state.budget = data.budget;
            if (data.fixedExpenses) state.fixedExpenses = data.fixedExpenses;

            saveToStorage();
            renderAll();
            updateCharts();
            renderCategoryList();
            renderFixedList();

            alert('データをインポートしました');
        } catch (error) {
            alert('ファイルの読み込みに失敗しました');
            console.error(error);
        }
    };
    reader.readAsText(file);
    e.target.value = '';
}

function resetData() {
    if (!confirm('すべてのデータを削除しますか？この操作は取り消せません。')) return;
    if (!confirm('本当に削除しますか？')) return;

    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.BUDGET);
    localStorage.removeItem(STORAGE_KEYS.FIXED_EXPENSES);
    localStorage.removeItem(STORAGE_KEYS.LAST_FIXED_CHECK);

    state.transactions = [];
    state.categories = {
        expense: [...DEFAULT_EXPENSE_CATEGORIES],
        income: [...DEFAULT_INCOME_CATEGORIES]
    };
    state.budget = 0;
    state.fixedExpenses = [];

    saveToStorage();
    renderAll();
    updateCharts();
    renderCategoryList();
    renderFixedList();

    alert('データを削除しました');
}

// ============================================
// ダークモード
// ============================================
function toggleDarkMode() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(STORAGE_KEYS.THEME, newTheme);

    // Chart.jsの色も更新
    if (categoryChart && monthlyChart) {
        updateCharts();
    }
}

// ============================================
// ユーティリティ関数
// ============================================
function getTransactionsForMonth(yearMonth) {
    return state.transactions.filter(t => t.date.startsWith(yearMonth));
}

function getLast6Months() {
    const months = [];
    const date = new Date();

    for (let i = 5; i >= 0; i--) {
        const d = new Date(date.getFullYear(), date.getMonth() - i, 1);
        months.push(d.toISOString().slice(0, 7));
    }

    return months;
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('ja-JP', {
        style: 'currency',
        currency: 'JPY'
    }).format(amount);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '-';
    return `${date.getMonth() + 1}/${date.getDate()}`;
}

// ============================================
// セキュリティ関数
// ============================================
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    const escapeMap = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
        '/': '&#x2F;',
        '`': '&#x60;',
        '=': '&#x3D;'
    };
    return String(str).replace(/[&<>"'`=/]/g, char => escapeMap[char]);
}

function sanitizeInput(input, maxLength = 100) {
    if (typeof input !== 'string') return '';
    return input.trim().slice(0, maxLength);
}

function validateAmount(amount) {
    const num = parseInt(amount, 10);
    if (isNaN(num) || num < 0 || num > 999999999) return null;
    return num;
}

function validateDate(dateStr) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    // 1970年以降、100年後まで許可
    const minDate = new Date('1970-01-01');
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 100);
    if (date < minDate || date > maxDate) return null;
    return dateStr;
}

function safeJsonParse(jsonString, fallback = null) {
    try {
        const parsed = JSON.parse(jsonString);
        if (typeof parsed !== 'object' || parsed === null) return fallback;
        return parsed;
    } catch (e) {
        console.warn('JSON parse error:', e);
        return fallback;
    }
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function generateColors(count) {
    const colors = [
        '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
        '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6'
    ];

    while (colors.length < count) {
        const hue = Math.floor(Math.random() * 360);
        colors.push(`hsl(${hue}, 70%, 60%)`);
    }

    return colors.slice(0, count);
}

// ============================================
// 検索機能
// ============================================
function openSearchModal() {
    document.getElementById('searchModal').classList.add('active');
}

function closeSearchModal() {
    document.getElementById('searchModal').classList.remove('active');
    document.getElementById('searchResults').style.display = 'none';
}

function clearSearch() {
    document.getElementById('searchKeyword').value = '';
    document.getElementById('searchDateFrom').value = '';
    document.getElementById('searchDateTo').value = '';
    document.getElementById('searchAmountMin').value = '';
    document.getElementById('searchAmountMax').value = '';
    document.getElementById('searchType').value = '';
    document.getElementById('searchResults').style.display = 'none';
}

function executeSearch() {
    const keyword = document.getElementById('searchKeyword').value.toLowerCase().trim();
    const dateFrom = document.getElementById('searchDateFrom').value;
    const dateTo = document.getElementById('searchDateTo').value;
    const amountMin = parseInt(document.getElementById('searchAmountMin').value) || 0;
    const amountMax = parseInt(document.getElementById('searchAmountMax').value) || Infinity;
    const type = document.getElementById('searchType').value;

    const results = state.transactions.filter(t => {
        // キーワード検索（項目名とタグ）
        if (keyword) {
            const nameMatch = t.name.toLowerCase().includes(keyword);
            const tagMatch = t.tags && t.tags.some(tag => tag.toLowerCase().includes(keyword));
            if (!nameMatch && !tagMatch) return false;
        }
        // 期間
        if (dateFrom && t.date < dateFrom) return false;
        if (dateTo && t.date > dateTo) return false;
        // 金額
        if (t.amount < amountMin || t.amount > amountMax) return false;
        // タイプ
        if (type && t.type !== type) return false;
        return true;
    });

    displaySearchResults(results);
}

function displaySearchResults(results) {
    const container = document.getElementById('searchResultsList');
    const countEl = document.getElementById('searchResultCount');
    countEl.textContent = results.length;

    if (results.length === 0) {
        container.innerHTML = '<p style="color:var(--text-secondary);text-align:center;">該当する取引がありません</p>';
    } else {
        container.innerHTML = results.map(t => `
            <div class="search-result-item">
                <div class="search-result-info">
                    <span class="search-result-name">${escapeHtml(t.name)}</span>
                    <span class="search-result-date">${t.date} | ${escapeHtml(t.category)}</span>
                    ${t.tags && t.tags.length > 0 ? `<div class="transaction-tags">${t.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>` : ''}
                </div>
                <span class="search-result-amount ${t.type === 'income' ? 'amount-income' : 'amount-expense'}">
                    ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
                </span>
            </div>
        `).join('');
    }

    document.getElementById('searchResults').style.display = 'block';
}

// ============================================
// トースト通知
// ============================================
function showToast(icon, title, message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <div class="toast-content">
            <span class="toast-title">${escapeHtml(title)}</span>
            <span class="toast-message">${escapeHtml(message)}</span>
        </div>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// ============================================
// 実績システム
// ============================================
function checkAchievements() {
    ACHIEVEMENTS.forEach(achievement => {
        if (!state.unlockedAchievements.includes(achievement.id) && achievement.check(state)) {
            state.unlockedAchievements.push(achievement.id);
            showToast(achievement.icon, '実績解除！', achievement.name);
            saveToStorage(STORAGE_KEYS.ACHIEVEMENTS, state.unlockedAchievements);
        }
    });
}

function renderAchievements() {
    const container = document.getElementById('achievementsList');
    if (!container) return;

    container.innerHTML = ACHIEVEMENTS.map(a => `
        <div class="achievement ${state.unlockedAchievements.includes(a.id) ? 'unlocked' : ''}">
            <span class="achievement-icon">${a.icon}</span>
            <span class="achievement-name">${escapeHtml(a.name)}</span>
            <span class="achievement-desc">${escapeHtml(a.desc)}</span>
        </div>
    `).join('');
}

// ============================================
// タグ処理
// ============================================
function parseTags(input) {
    if (!input || typeof input !== 'string') return [];
    return input.split(',')
        .map(tag => sanitizeInput(tag.trim(), 30))
        .filter(tag => tag.length > 0)
        .slice(0, 10); // 最大10タグ
}

function updateTagsPreview() {
    const input = document.getElementById('transactionTags').value;
    const tags = parseTags(input);
    const preview = document.getElementById('tagsPreview');
    preview.innerHTML = tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
}

// ============================================
// イベントリスナー追加
// ============================================
function setupNewEventListeners() {
    // 検索モーダル
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) searchBtn.addEventListener('click', openSearchModal);

    const closeSearchBtn = document.getElementById('closeSearchModal');
    if (closeSearchBtn) closeSearchBtn.addEventListener('click', closeSearchModal);

    const searchOverlay = document.querySelector('#searchModal .modal-overlay');
    if (searchOverlay) searchOverlay.addEventListener('click', closeSearchModal);

    const executeSearchBtn = document.getElementById('executeSearch');
    if (executeSearchBtn) executeSearchBtn.addEventListener('click', executeSearch);

    const clearSearchBtn = document.getElementById('clearSearch');
    if (clearSearchBtn) clearSearchBtn.addEventListener('click', clearSearch);

    // タグプレビュー
    const tagsInput = document.getElementById('transactionTags');
    if (tagsInput) tagsInput.addEventListener('input', updateTagsPreview);
}

// 初期化時に呼び出す
document.addEventListener('DOMContentLoaded', () => {
    // 実績読み込み
    const savedAchievements = loadFromStorage(STORAGE_KEYS.ACHIEVEMENTS);
    if (savedAchievements) state.unlockedAchievements = savedAchievements;

    // 新しいイベントリスナー設定
    setupNewEventListeners();

    // カレンダー初期化
    setupCalendar();
});

// ============================================
// カレンダービュー
// ============================================
let calendarYear = new Date().getFullYear();
let calendarMonth = new Date().getMonth();

function setupCalendar() {
    const prevBtn = document.getElementById('prevMonth');
    const nextBtn = document.getElementById('nextMonth');
    const closeDayDetail = document.getElementById('closeDayDetail');
    const dayDetailOverlay = document.querySelector('#dayDetailModal .modal-overlay');

    if (prevBtn) prevBtn.addEventListener('click', () => {
        calendarMonth--;
        if (calendarMonth < 0) {
            calendarMonth = 11;
            calendarYear--;
        }
        renderCalendar();
    });

    if (nextBtn) nextBtn.addEventListener('click', () => {
        calendarMonth++;
        if (calendarMonth > 11) {
            calendarMonth = 0;
            calendarYear++;
        }
        renderCalendar();
    });

    if (closeDayDetail) closeDayDetail.addEventListener('click', closeDayDetailModal);
    if (dayDetailOverlay) dayDetailOverlay.addEventListener('click', closeDayDetailModal);

    renderCalendar();
}

function renderCalendar() {
    const container = document.getElementById('calendarGrid');
    const monthLabel = document.getElementById('calendarMonth');

    if (!container || !monthLabel) return;

    // 月ラベル更新
    monthLabel.textContent = `${calendarYear}年${calendarMonth + 1}月`;

    // 月の最初と最後の日
    const firstDay = new Date(calendarYear, calendarMonth, 1);
    const lastDay = new Date(calendarYear, calendarMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();

    // 今日の日付
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === calendarYear && today.getMonth() === calendarMonth;

    // 月のトランザクション取得
    const monthStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}`;
    const monthTransactions = state.transactions.filter(t => t.date.startsWith(monthStr));

    // 日別集計
    const dailyData = {};
    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${monthStr}-${String(i).padStart(2, '0')}`;
        dailyData[i] = {
            date: dateStr,
            income: 0,
            expense: 0,
            transactions: []
        };
    }

    monthTransactions.forEach(t => {
        const day = parseInt(t.date.split('-')[2], 10);
        if (dailyData[day]) {
            dailyData[day].transactions.push(t);
            if (t.type === 'income') {
                dailyData[day].income += t.amount;
            } else {
                dailyData[day].expense += t.amount;
            }
        }
    });

    // 平均支出を計算（高額判定用）
    const expenses = Object.values(dailyData).map(d => d.expense).filter(e => e > 0);
    const avgExpense = expenses.length > 0 ? expenses.reduce((a, b) => a + b, 0) / expenses.length : 0;

    // HTML生成
    let html = '';

    // 空白セル（月初の曜日調整）
    for (let i = 0; i < startDayOfWeek; i++) {
        html += '<div class="calendar-day empty"></div>';
    }

    // 日付セル
    for (let day = 1; day <= daysInMonth; day++) {
        const data = dailyData[day];
        const isToday = isCurrentMonth && today.getDate() === day;

        let expenseClass = '';
        if (data.expense === 0 && data.transactions.length > 0) {
            expenseClass = 'no-expense'; // 支出ゼロだが取引あり（収入のみ）
        } else if (data.expense === 0) {
            expenseClass = 'no-expense'; // NMD
        } else if (data.expense > avgExpense * 1.5) {
            expenseClass = 'high-expense';
        } else if (data.expense > 0) {
            expenseClass = 'low-expense';
        }

        const hasIncomeClass = data.income > 0 ? 'has-income' : '';
        const hasExpenseClass = data.expense > 0 ? 'has-expense' : '';
        const todayClass = isToday ? 'today' : '';

        const displayAmount = data.expense > 0
            ? `-¥${data.expense.toLocaleString()}`
            : (data.income > 0 ? `+¥${data.income.toLocaleString()}` : '');

        html += `
            <div class="calendar-day ${expenseClass} ${hasIncomeClass} ${hasExpenseClass} ${todayClass}" 
                 data-day="${day}" onclick="showDayDetail(${day})">
                <span class="calendar-day-number">${day}</span>
                <span class="calendar-day-amount">${displayAmount}</span>
            </div>
        `;
    }

    container.innerHTML = html;
}

function showDayDetail(day) {
    const monthStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}`;
    const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;

    const transactions = state.transactions.filter(t => t.date === dateStr);
    const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    const titleEl = document.getElementById('dayDetailTitle');
    const contentEl = document.getElementById('dayDetailContent');

    titleEl.textContent = `${calendarMonth + 1}月${day}日の取引`;

    if (transactions.length === 0) {
        contentEl.innerHTML = `
            <div class="day-detail-summary">
                <div class="day-detail-stat">
                    <span class="day-detail-stat-label">取引</span>
                    <span class="day-detail-stat-value">なし</span>
                </div>
            </div>
            <p style="text-align:center;color:var(--text-secondary);">🎉 No Money Day!</p>
        `;
    } else {
        contentEl.innerHTML = `
            <div class="day-detail-summary">
                <div class="day-detail-stat">
                    <span class="day-detail-stat-label">収入</span>
                    <span class="day-detail-stat-value" style="color:var(--income-color);">+${formatCurrency(income)}</span>
                </div>
                <div class="day-detail-stat">
                    <span class="day-detail-stat-label">支出</span>
                    <span class="day-detail-stat-value" style="color:var(--expense-color);">-${formatCurrency(expense)}</span>
                </div>
            </div>
            <div class="day-detail-list">
                ${transactions.map(t => `
                    <div class="day-detail-item">
                        <div class="day-detail-item-info">
                            <span class="day-detail-item-name">${escapeHtml(t.name)}</span>
                            <span class="day-detail-item-category">${escapeHtml(t.category)}</span>
                        </div>
                        <span class="${t.type === 'income' ? 'amount-income' : 'amount-expense'}">
                            ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
                        </span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    document.getElementById('dayDetailModal').classList.add('active');
}

function closeDayDetailModal() {
    document.getElementById('dayDetailModal').classList.remove('active');
}

// renderAll時にカレンダーも更新
const originalRenderAll = typeof renderAll === 'function' ? renderAll : null;
if (originalRenderAll) {
    window.renderAllWithCalendar = function () {
        originalRenderAll();
        renderCalendar();
    };
}
