import { useMemo } from 'react';
import {
  categoryName,
  currentMonth,
  formatDate,
  inRange,
  money,
  plural,
  rangesOverlap,
  signedMoney,
  sumAmounts,
} from '../format';
import { BudgetMeter, PageHeader, TypeBadge } from '../ui';

export function OverviewPage({ transactions, budgets, onNavigate }) {
  const month = useMemo(() => currentMonth(), []);

  const monthTransactions = useMemo(
    () => transactions.filter((item) => inRange(item.date, month.start, month.end)),
    [transactions, month]
  );

  const incomeItems = monthTransactions.filter((item) => item.category?.type === 'INCOME');
  const expenseItems = monthTransactions.filter((item) => item.category?.type === 'EXPENSE');
  const income = sumAmounts(incomeItems);
  const expense = sumAmounts(expenseItems);
  const balance = income - expense;

  const monthBudgets = useMemo(
    () =>
      budgets.filter((budget) =>
        rangesOverlap(budget.startDate, budget.endDate, month.start, month.end)
      ),
    [budgets, month]
  );

  const recent = useMemo(() => {
    return [...transactions]
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.id || 0) - (a.id || 0))
      .slice(0, 6);
  }, [transactions]);

  return (
    <div>
      <PageHeader title="Обзор" text={`Сводка за ${month.label}`} />
      <section className="stats">
        <article className={`stat stat-balance ${balance < 0 ? 'negative' : ''}`}>
          <p>Баланс</p>
          <strong>{money(balance)}</strong>
          <span>доходы минус расходы за месяц</span>
        </article>
        <article className="stat">
          <p>Доходы</p>
          <strong className="income">{money(income)}</strong>
          <span>
            {incomeItems.length} {plural(incomeItems.length, 'операция', 'операции', 'операций')}
          </span>
        </article>
        <article className="stat">
          <p>Расходы</p>
          <strong className="expense">{money(expense)}</strong>
          <span>
            {expenseItems.length} {plural(expenseItems.length, 'операция', 'операции', 'операций')}
          </span>
        </article>
      </section>
      <section className="panels">
        <article className="panel">
          <div className="panel-head">
            <h2>Бюджеты месяца</h2>
            <button type="button" className="btn ghost small" onClick={() => onNavigate('budgets')}>
              Все бюджеты
            </button>
          </div>
          {monthBudgets.length === 0 ? (
            <p className="empty">На этот месяц лимиты не заданы.</p>
          ) : (
            <div className="stack-tight">
              {monthBudgets.map((budget) => (
                <BudgetMeter key={budget.id} budget={budget} transactions={transactions} />
              ))}
            </div>
          )}
        </article>
        <article className="panel">
          <div className="panel-head">
            <h2>Последние операции</h2>
            <button type="button" className="btn ghost small" onClick={() => onNavigate('transactions')}>
              Все операции
            </button>
          </div>
          {recent.length === 0 ? (
            <p className="empty">Когда появятся операции, они будут здесь.</p>
          ) : (
            <ul className="recent-list">
              {recent.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.description || categoryName(item.category)}</strong>
                    <p className="row-meta">
                      <span>{formatDate(item.date)}</span>
                      <TypeBadge type={item.category?.type} />
                    </p>
                  </div>
                  <span className={`amount ${item.category?.type === 'INCOME' ? 'income' : 'expense'}`}>
                    {signedMoney(item.amount, item.category?.type)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
