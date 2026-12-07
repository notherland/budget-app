const moneyFormat = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
});

export const TYPE_LABEL = {
  INCOME: 'Доход',
  EXPENSE: 'Расход',
};

export function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return moneyFormat.format(number);
}

export function signedMoney(amount, type) {
  const formatted = money(amount);
  if (type === 'INCOME') return `+${formatted}`;
  if (type === 'EXPENSE') return `−${formatted}`;
  return formatted;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) return iso;
  return `${day}.${month}.${year}`;
}

export function categoryName(category) {
  if (!category) return 'Без категории';
  return category.name || `Категория #${category.id}`;
}

function toIso(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayIso() {
  return toIso(new Date());
}

export function currentMonth() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const label = new Intl.DateTimeFormat('ru-RU', {
    month: 'long',
    year: 'numeric',
  }).format(now);
  return { start: toIso(start), end: toIso(end), label };
}

export function inRange(date, start, end) {
  return Boolean(date) && date >= start && date <= end;
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

export function sumAmounts(items) {
  return items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
}

export function spentForBudget(budget, transactions) {
  return sumAmounts(
    transactions.filter(
      (tx) =>
        tx.category?.id === budget.category?.id &&
        inRange(tx.date, budget.startDate, budget.endDate)
    )
  );
}

export function plural(count, one, few, many) {
  const value = Math.abs(count) % 100;
  const last = value % 10;
  if (value > 10 && value < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function parseAmount(value) {
  const number = Number(String(value).trim().replace(',', '.'));
  if (!Number.isFinite(number) || number <= 0) return null;
  return number;
}
