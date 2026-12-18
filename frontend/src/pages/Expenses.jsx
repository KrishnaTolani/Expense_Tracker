import { useCallback, useEffect, useState } from 'react';
import {
  createExpense,
  deleteExpense,
  fetchCategories,
  listExpenses,
  updateExpense
} from '../api/expenses.js';
import { currency, shortDate } from '../lib/format.js';
import ExpenseForm from '../components/ExpenseForm.jsx';

const emptyFilters = { category: '', from: '', to: '', search: '', sort: 'date' };

export default function Expenses() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [modal, setModal] = useState(null); // null | 'create' | expense object
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadList = useCallback(() => {
    const params = {
      page,
      limit: 10,
      sort: filters.sort,
      category: filters.category || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      search: filters.search || undefined
    };
    listExpenses(params)
      .then((body) => {
        setItems(body.data);
        setPagination(body.pagination);
      })
      .catch((err) => setError(err.message));
  }, [page, filters]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch((err) => setError(err.message));
  }, []);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters(emptyFilters);
    setPage(1);
  };

  const handleSubmit = async (payload) => {
    if (modal === 'create') {
      await createExpense(payload);
      setNotice('Expense added.');
    } else {
      await updateExpense(modal.id, payload);
      setNotice('Expense updated.');
    }
    loadList();
  };

  const handleDelete = async (expense) => {
    if (!window.confirm(`Delete this ${expense.category} expense of ${currency(expense.amount)}?`)) {
      return;
    }
    try {
      await deleteExpense(expense.id);
      setNotice('Expense deleted.');
      loadList();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>Expenses</h1>
        <button type="button" className="btn btn-primary" onClick={() => setModal('create')}>
          Add expense
        </button>
      </div>

      {error ? <p className="banner banner-error">{error}</p> : null}
      {notice ? <p className="banner banner-success">{notice}</p> : null}

      <section className="panel filters">
        <label className="field">
          <span>Category</span>
          <select name="category" value={filters.category} onChange={handleFilterChange}>
            <option value="">All</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>From</span>
          <input type="date" name="from" value={filters.from} onChange={handleFilterChange} />
        </label>
        <label className="field">
          <span>To</span>
          <input type="date" name="to" value={filters.to} onChange={handleFilterChange} />
        </label>
        <label className="field">
          <span>Search note</span>
          <input type="search" name="search" value={filters.search} onChange={handleFilterChange} placeholder="e.g. groceries" />
        </label>
        <label className="field">
          <span>Sort by</span>
          <select name="sort" value={filters.sort} onChange={handleFilterChange}>
            <option value="date">Newest first</option>
            <option value="amount">Highest amount</option>
            <option value="createdAt">Recently added</option>
          </select>
        </label>
        <button type="button" className="btn btn-ghost" onClick={resetFilters}>
          Reset
        </button>
      </section>

      <section className="panel">
        {items.length === 0 ? (
          <p className="muted">No expenses match the current filters.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Note</th>
                <th className="num">Amount</th>
                <th className="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id}>
                  <td>{shortDate(e.date)}</td>
                  <td>{e.category}</td>
                  <td>{e.note || '—'}</td>
                  <td className="num">{currency(e.amount)}</td>
                  <td className="num">
                    <button type="button" className="btn btn-ghost" onClick={() => setModal(e)}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger" onClick={() => handleDelete(e)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <footer className="pager">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={pagination.page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span className="muted">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </span>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </footer>
      </section>

      {modal ? (
        <ExpenseForm
          expense={modal === 'create' ? null : modal}
          categories={categories}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
        />
      ) : null}
    </section>
  );
}
