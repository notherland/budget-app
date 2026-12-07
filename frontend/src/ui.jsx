import { money, spentForBudget, formatDate, categoryName, TYPE_LABEL } from './format';

export function PageHeader({ title, text }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {text ? <p>{text}</p> : null}
    </header>
  );
}

export function Banner({ type, children }) {
  if (!children) return null;
  return <div className={`banner banner-${type}`}>{children}</div>;
}

export function Field({ label, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  );
}

export function ConfirmDialog({ title, text, busy, onConfirm, onCancel }) {
  return (
    <div className="backdrop" onClick={onCancel}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="dialog-title">{title}</h3>
        <p>{text}</p>
        <div className="dialog-actions">
          <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>
            Отмена
          </button>
          <button type="button" className="btn danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Удаление…' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function TypeBadge({ type }) {
  if (!type) return null;
  const kind = type === 'INCOME' ? 'income' : 'expense';
  return <span className={`badge badge-${kind}`}>{TYPE_LABEL[type] || type}</span>;
}

export function CategorySelect({ categories, value, onChange }) {
  const income = categories.filter((item) => item.type === 'INCOME');
  const expense = categories.filter((item) => item.type === 'EXPENSE');
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">Выберите категорию</option>
      {expense.length > 0 && (
        <optgroup label="Расходы">
          {expense.map((item) => (
            <option key={item.id} value={item.id}>
              {categoryName(item)}
            </option>
          ))}
        </optgroup>
      )}
      {income.length > 0 && (
        <optgroup label="Доходы">
          {income.map((item) => (
            <option key={item.id} value={item.id}>
              {categoryName(item)}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

export function BudgetMeter({ budget, transactions }) {
  const spent = spentForBudget(budget, transactions);
  const limit = Number(budget.limitAmount);
  const ratio = limit > 0 ? spent / limit : 0;
  const percent = Math.round(ratio * 100);
  const over = spent > limit + 0.001;
  const verb = budget.category?.type === 'INCOME' ? 'Получено' : 'Потрачено';

  return (
    <div className="meter-block">
      <div className="meter-top">
        <strong>{budget.name}</strong>
        <span className={over ? 'amount expense' : 'amount'}>{percent}%</span>
      </div>
      <p className="meter-meta">
        {categoryName(budget.category)} · {formatDate(budget.startDate)} — {formatDate(budget.endDate)}
      </p>
      <div
        className="meter"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, percent)}
        aria-label={`${budget.name}: ${percent}%`}
      >
        <span className={over ? 'over' : ''} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
      <p className="meter-foot">
        {verb} {money(spent)} из {money(limit)}
        {over ? ` · превышение ${money(spent - limit)}` : ''}
      </p>
    </div>
  );
}
