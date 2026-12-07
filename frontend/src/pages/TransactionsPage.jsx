import { useMemo, useState } from 'react';
import { api } from '../api';
import {
  categoryName,
  formatDate,
  parseAmount,
  signedMoney,
  todayIso,
} from '../format';
import { Banner, CategorySelect, ConfirmDialog, Field, PageHeader, TypeBadge } from '../ui';

function emptyForm() {
  return { amount: '', description: '', date: todayIso(), categoryId: '' };
}

export function TransactionsPage({ categories, transactions, onChange }) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const sorted = useMemo(() => {
    return [...transactions].sort((a, b) => {
      const byDate = (b.date || '').localeCompare(a.date || '');
      if (byDate !== 0) return byDate;
      return (b.id || 0) - (a.id || 0);
    });
  }, [transactions]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sorted.filter((item) => {
      if (filter !== 'ALL' && item.category?.type !== filter) return false;
      if (!needle) return true;
      const haystack = `${item.description || ''} ${categoryName(item.category)}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [sorted, filter, query]);

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      amount: String(item.amount ?? ''),
      description: item.description || '',
      date: item.date || todayIso(),
      categoryId: item.category?.id ? String(item.category.id) : '',
    });
    setErrors({});
    setMessage(null);
  }

  function reset() {
    setEditingId(null);
    setForm(emptyForm());
    setErrors({});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const amount = parseAmount(form.amount);
    if (amount == null) nextErrors.amount = 'Сумма должна быть больше нуля.';
    if (!form.date) nextErrors.date = 'Укажите дату.';
    if (!form.categoryId) nextErrors.categoryId = 'Выберите категорию.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setMessage(null);
    try {
      const body = {
        amount,
        description: form.description.trim() || null,
        date: form.date,
        category: { id: Number(form.categoryId) },
      };
      if (editingId) await api.transactions.update(editingId, body);
      else await api.transactions.create(body);
      await onChange();
      reset();
      setMessage({
        type: 'ok',
        text: editingId ? 'Операция обновлена.' : 'Операция добавлена.',
      });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pending) return;
    setDeleting(true);
    try {
      await api.transactions.remove(pending.id);
      await onChange();
      if (editingId === pending.id) reset();
      setPending(null);
      setMessage({ type: 'ok', text: 'Операция удалена.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
      setPending(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Операции" text="Каждая сумма относится к категории дохода или расхода." />
      <Banner type={message?.type}>{message?.text}</Banner>
      <div className="split">
        <section className="panel">
          <div className="toolbar">
            <div className="chips" role="tablist" aria-label="Фильтр по типу">
              {[
                ['ALL', 'Все'],
                ['EXPENSE', 'Расходы'],
                ['INCOME', 'Доходы'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={filter === value ? 'chip active' : 'chip'}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              className="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск по описанию или категории"
              aria-label="Поиск операций"
            />
          </div>
          {visible.length === 0 ? (
            <p className="empty">
              {transactions.length === 0 ? 'Операций пока нет.' : 'Ничего не найдено.'}
            </p>
          ) : (
            <ul className="entity-list">
              {visible.map((item) => (
                <li key={item.id} className="entity-row">
                  <div>
                    <strong>{item.description || 'Без описания'}</strong>
                    <p className="row-meta">
                      <span>{formatDate(item.date)}</span>
                      <span>{categoryName(item.category)}</span>
                      <TypeBadge type={item.category?.type} />
                    </p>
                  </div>
                  <div className="tx-side">
                    <span className={`amount ${item.category?.type === 'INCOME' ? 'income' : 'expense'}`}>
                      {signedMoney(item.amount, item.category?.type)}
                    </span>
                    <div className="row-actions">
                      <button type="button" className="btn ghost small" onClick={() => startEdit(item)}>
                        Изменить
                      </button>
                      <button type="button" className="btn ghost small" onClick={() => setPending(item)}>
                        Удалить
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside className="panel form-panel">
          <h2>{editingId ? 'Изменить операцию' : 'Новая операция'}</h2>
          {categories.length === 0 ? (
            <p className="empty">Сначала создайте категорию на соседней вкладке.</p>
          ) : (
            <form onSubmit={handleSubmit} className="form">
              <Field label="Сумма, ₽" error={errors.amount}>
                <input
                  inputMode="decimal"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="1500"
                />
              </Field>
              <Field label="Дата" error={errors.date}>
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </Field>
              <Field label="Категория" error={errors.categoryId}>
                <CategorySelect
                  categories={categories}
                  value={form.categoryId}
                  onChange={(categoryId) => setForm({ ...form, categoryId })}
                />
              </Field>
              <Field label="Описание">
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Продукты на неделю"
                  maxLength={200}
                />
              </Field>
              <div className="form-actions">
                <button type="submit" className="btn primary" disabled={saving}>
                  {saving ? 'Сохранение…' : editingId ? 'Сохранить' : 'Добавить'}
                </button>
                {editingId ? (
                  <button type="button" className="btn ghost" onClick={reset}>
                    Отмена
                  </button>
                ) : null}
              </div>
            </form>
          )}
        </aside>
      </div>
      {pending ? (
        <ConfirmDialog
          title="Удалить операцию"
          text={`Удалить операцию на ${signedMoney(pending.amount, pending.category?.type)}?`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}
