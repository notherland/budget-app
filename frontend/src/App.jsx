import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { BudgetsPage } from './pages/BudgetsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { OverviewPage } from './pages/OverviewPage';
import { TransactionsPage } from './pages/TransactionsPage';

const PAGES = [
  { id: 'overview', label: 'Обзор' },
  { id: 'transactions', label: 'Операции' },
  { id: 'categories', label: 'Категории' },
  { id: 'budgets', label: 'Бюджеты' },
];

export default function App() {
  const [page, setPage] = useState('overview');
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const reload = useCallback(async () => {
    const [nextCategories, nextTransactions, nextBudgets] = await Promise.all([
      api.categories.list(),
      api.transactions.list(),
      api.budgets.list(),
    ]);
    setCategories(nextCategories);
    setTransactions(nextTransactions);
    setBudgets(nextBudgets);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    reload()
      .then(() => {
        if (active) setLoadError('');
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reload]);

  async function retry() {
    setLoading(true);
    setLoadError('');
    try {
      await reload();
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }

  const current = PAGES.find((item) => item.id === page);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <p className="brand-kicker">Личный учёт</p>
          <div className="brand-name">Бюджет</div>
        </div>
        <nav className="nav" aria-label="Разделы">
          {PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === page ? 'nav-item active' : 'nav-item'}
              aria-current={item.id === page ? 'page' : undefined}
              onClick={() => setPage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <p className="sidebar-note">Данные с сервера localhost:8080</p>
      </aside>
      <main className="main">
        <div className="content">
          {loading ? <p className="status">Загрузка…</p> : null}
          {!loading && loadError ? (
            <section className="panel boot-error">
              <h1>Нет связи с сервером</h1>
              <p>{loadError}</p>
              <button type="button" className="btn primary" onClick={retry}>
                Повторить
              </button>
            </section>
          ) : null}
          {!loading && !loadError && page === 'overview' ? (
            <OverviewPage transactions={transactions} budgets={budgets} onNavigate={setPage} />
          ) : null}
          {!loading && !loadError && page === 'transactions' ? (
            <TransactionsPage categories={categories} transactions={transactions} onChange={reload} />
          ) : null}
          {!loading && !loadError && page === 'categories' ? (
            <CategoriesPage
              categories={categories}
              transactions={transactions}
              budgets={budgets}
              onChange={reload}
            />
          ) : null}
          {!loading && !loadError && page === 'budgets' ? (
            <BudgetsPage
              categories={categories}
              transactions={transactions}
              budgets={budgets}
              onChange={reload}
            />
          ) : null}
          <span className="sr-only">{current?.label}</span>
        </div>
      </main>
    </div>
  );
}
