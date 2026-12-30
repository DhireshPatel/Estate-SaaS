'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export const ADMIN_PAGE_SIZE = 10;

// Shared loading / search / filter / pagination logic for the admin lists.
export default function usePagedList(buildQuery, initialFilters) {
  const [supabase] = useState(createClient);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ rows: [], total: 0, loading: true, error: '' });
  const request = useRef(0);

  const load = useCallback(async () => {
    const id = ++request.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    const from = (page - 1) * ADMIN_PAGE_SIZE;
    const { data, count, error } = await buildQuery(supabase, filters).range(from, from + ADMIN_PAGE_SIZE - 1);
    if (id !== request.current) return; // a newer search has started
    // deleting the last row of the last page: step back one page
    if (page > 1 && (error?.code === 'PGRST103' || (!error && data.length === 0))) return setPage(page - 1);
    setState({ rows: data || [], total: count || 0, loading: false, error: error?.message || '' });
  }, [supabase, buildQuery, filters, page]);

  useEffect(() => {
    const timer = setTimeout(load, 250); // debounce typing
    return () => clearTimeout(timer);
  }, [load]);

  const setFilter = (key, value) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  };

  return { supabase, ...state, filters, setFilter, page, setPage, reload: load, pages: Math.max(1, Math.ceil(state.total / ADMIN_PAGE_SIZE)) };
}

export function Pager({ page, pages, total, setPage }) {
  if (!total) return null;
  return (
    <div className="pagination">
      <button type="button" className="btn btn-light" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages} · {total} total</span>
      <button type="button" className="btn btn-light" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  );
}

export const cleanSearch = (v) => v.replace(/[,()"\\%*_:]/g, ' ').trim().slice(0, 60);
