import { useMemo, useState } from 'react';
import { api } from '../api';
import { categoryName, currentMonth, formatDate, parseAmount } from '../format';
import { Banner, BudgetMeter, CategorySelect, ConfirmDialog, Field, PageHeader } from '../ui';

function emptyForm() {
  const month = currentMonth();
  return {
    name: '',
    limitAmount: '',
    startDate: month.start,
    endDate: month.end,
    categoryId: '',
  };
}

export function BudgetsPage({ categories, transactions, budgets, onChange }) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const sorted = useMemo(() => {
    return [...budgets].sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  }, [budgets]);

  function startEdit(budget) {
    setEditingId(budget.id);
    setForm({
      name: budget.name || '',
      limitAmount: String(budget.limitAmount ?? ''),
      startDate: budget.startDate || '',
      endDate: budget.endDate || '',
      categoryId: budget.category?.id ? String(budget.category.id) : '',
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
    const name = form.name.trim();
    const limitAmount = parseAmount(form.limitAmount);
    if (!name) nextErrors.name = 'Введите название.';
    if (limitAmount == null) nextErrors.limitAmount = 'Лимит должен быть больше нуля.';
    if (!form.startDate) nextErrors.startDate = 'Укажите начало.';
    if (!form.endDate) nextErrors.endDate = 'Укажите конец.';
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      nextErrors.endDate = 'Конец периода не может быть раньше начала.';
    }
    if (!form.categoryId) nextErrors.categoryId = 'Выберите категорию.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setMessage(null);
    try {
      const body = {
        name,
        limitAmount,
        startDate: form.startDate,
        endDate: form.endDate,
        category: { id: Number(form.categoryId) },
      };
      if (editingId) await api.budgets.update(editingId, body);
      else await api.budgets.create(body);
      await onChange();
      reset();
      setMessage({
        type: 'ok',
        text: editingId ? 'Бюджет обновлён.' : 'Бюджет добавлен.',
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
      await api.budgets.remove(pending.id);
      await onChange();
      if (editingId === pending.id) reset();
      setPending(null);
      setMessage({ type: 'ok', text: 'Бюджет удалён.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
      setPending(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Бюджеты"
        text="Лимит по категории на период. Прогресс считается по операциям внутри дат."
      />
      <Banner type={message?.type}>{message?.text}</Banner>
      <div className="split">
        <section className="stack">
          {sorted.length === 0 ? (
            <section className="panel">
              <p className="empty">Бюджетов пока нет.</p>
            </section>
          ) : (
            sorted.map((budget) => (
              <article key={budget.id} className="panel">
                <BudgetMeter budget={budget} transactions={transactions} />
                <div className="row-actions meter-actions">
                  <button type="button" className="btn ghost small" onClick={() => startEdit(budget)}>
                    Изменить
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => setPending(budget)}>
                    Удалить
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
        <aside className="panel form-panel">
          <h2>{editingId ? 'Изменить бюджет' : 'Новый бюджет'}</h2>
          {categories.length === 0 ? (
            <p className="empty">Сначала создайте категорию.</p>
          ) : (
            <form onSubmit={handleSubmit} className="form">
              <Field label="Название" error={errors.name}>
                <input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="Продукты, ноябрь"
                  maxLength={80}
                />
              </Field>
              <Field label="Лимит, ₽" error={errors.limitAmount}>
                <input
                  inputMode="decimal"
                  value={form.limitAmount}
                  onChange={(event) => setForm({ ...form, limitAmount: event.target.value })}
                  placeholder="20000"
                />
              </Field>
              <Field label="Начало" error={errors.startDate}>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(event) => setForm({ ...form, startDate: event.target.value })}
                />
              </Field>
              <Field label="Конец" error={errors.endDate}>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(event) => setForm({ ...form, endDate: event.target.value })}
                />
              </Field>
              <Field label="Категория" error={errors.categoryId}>
                <CategorySelect
                  categories={categories}
                  value={form.categoryId}
                  onChange={(categoryId) => setForm({ ...form, categoryId })}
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
          title="Удалить бюджет"
          text={`Удалить «${pending.name}» (${categoryName(pending.category)}, ${formatDate(pending.startDate)} — ${formatDate(pending.endDate)})?`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}
