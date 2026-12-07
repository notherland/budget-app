import { useMemo, useState } from 'react';
import { api } from '../api';
import { TYPE_LABEL } from '../format';
import { Banner, ConfirmDialog, Field, PageHeader, TypeBadge } from '../ui';

const emptyForm = { name: '', type: 'EXPENSE' };

export function CategoriesPage({ categories, transactions, budgets, onChange }) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const expense = useMemo(
    () => categories.filter((item) => item.type === 'EXPENSE').sort(byName),
    [categories]
  );
  const income = useMemo(
    () => categories.filter((item) => item.type === 'INCOME').sort(byName),
    [categories]
  );

  function usageCount(id) {
    const txs = transactions.filter((item) => item.category?.id === id).length;
    const limits = budgets.filter((item) => item.category?.id === id).length;
    return txs + limits;
  }

  function askDelete(category) {
    if (usageCount(category.id) > 0) {
      setMessage({
        type: 'error',
        text: 'Категория используется в операциях или бюджетах. Сначала уберите эти записи.',
      });
      return;
    }
    setMessage(null);
    setPending(category);
  }

  function startEdit(category) {
    setEditingId(category.id);
    setForm({ name: category.name || '', type: category.type || 'EXPENSE' });
    setErrors({});
    setMessage(null);
  }

  function reset() {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const name = form.name.trim();
    if (!name) nextErrors.name = 'Введите название.';
    if (!form.type) nextErrors.type = 'Выберите тип.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setMessage(null);
    try {
      const body = { name, type: form.type };
      if (editingId) await api.categories.update(editingId, body);
      else await api.categories.create(body);
      await onChange();
      reset();
      setMessage({
        type: 'ok',
        text: editingId ? 'Категория обновлена.' : 'Категория добавлена.',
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
      await api.categories.remove(pending.id);
      await onChange();
      if (editingId === pending.id) reset();
      setPending(null);
      setMessage({ type: 'ok', text: 'Категория удалена.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
      setPending(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Категории" text="Доходы и расходы, к которым привязаны операции и бюджеты." />
      <Banner type={message?.type}>{message?.text}</Banner>
      <div className="split">
        <section className="stack">
          <CategoryGroup title="Расходы" items={expense} transactions={transactions} budgets={budgets} onEdit={startEdit} onDelete={askDelete} />
          <CategoryGroup title="Доходы" items={income} transactions={transactions} budgets={budgets} onEdit={startEdit} onDelete={askDelete} />
        </section>
        <aside className="panel form-panel">
          <h2>{editingId ? 'Изменить категорию' : 'Новая категория'}</h2>
          <form onSubmit={handleSubmit} className="form">
            <Field label="Название" error={errors.name}>
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Продукты"
                maxLength={80}
              />
            </Field>
            <Field label="Тип" error={errors.type}>
              <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                <option value="EXPENSE">{TYPE_LABEL.EXPENSE}</option>
                <option value="INCOME">{TYPE_LABEL.INCOME}</option>
              </select>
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
        </aside>
      </div>
      {pending ? (
        <ConfirmDialog
          title="Удалить категорию"
          text={`Удалить «${pending.name}»?`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}

function CategoryGroup({ title, items, transactions, budgets, onEdit, onDelete }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {items.length === 0 ? (
        <p className="empty">Пока пусто.</p>
      ) : (
        <ul className="entity-list">
          {items.map((item) => {
            const txCount = transactions.filter((tx) => tx.category?.id === item.id).length;
            const budgetCount = budgets.filter((budget) => budget.category?.id === item.id).length;
            return (
              <li key={item.id} className="entity-row">
                <div>
                  <strong>{item.name}</strong>
                  <p className="row-meta">
                    <TypeBadge type={item.type} />
                    <span>
                      {txCount} опер. · {budgetCount} бюдж.
                    </span>
                  </p>
                </div>
                <div className="row-actions">
                  <button type="button" className="btn ghost small" onClick={() => onEdit(item)}>
                    Изменить
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => onDelete(item)}>
                    Удалить
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function byName(a, b) {
  return (a.name || '').localeCompare(b.name || '', 'ru');
}
