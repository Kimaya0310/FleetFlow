import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Check, X, Filter } from 'lucide-react';
import { ORDER_STATUS_LIST, ORDER_STATUS } from '../constants/status';
import { useOrders } from '../hooks/useOrders';
import { useDashboard } from '../hooks/useDashboard';
import { Card } from '../components/ui/Card';
import { SearchInput } from '../components/ui/SearchInput';
import { Dropdown } from '../components/ui/Dropdown';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { Pagination } from '../components/ui/Pagination';
import { DataTable } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { pageTransition } from '../animations/motionVariants';
import { formatCurrency } from '../utils/formatters';

export default function OrdersPage() {
  const navigate = useNavigate();
  const { orders, acceptOrder, cancelOrder } = useOrders();
  const { globalSearch } = useDashboard();
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const pageSize = 6;

  const filtered = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
      const matchCat = categoryFilter === 'All' || o.storeCategory === categoryFilter;
      const matchQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.store.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.riderName.toLowerCase().includes(q);
      return matchStatus && matchCat && matchQuery;
    });
  }, [orders, statusFilter, categoryFilter, search, globalSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns = useMemo(
    () => [
      {
        key: 'id',
        header: 'Order ID',
        render: (o) => (
          <span className="font-mono-num text-xs font-semibold text-[#2563EB]">{o.id}</span>
        ),
      },
      {
        key: 'store',
        header: 'Store',
        render: (o) => (
          <div>
            <p className="text-xs font-medium text-[#0F172A] dark:text-slate-100">{o.store}</p>
            <p className="text-[11px] text-[#64748B]">{o.placedAt}</p>
          </div>
        ),
      },
      {
        key: 'customer',
        header: 'Customer',
        render: (o) => (
          <div>
            <p className="text-xs font-medium text-[#0F172A] dark:text-slate-200">{o.customer}</p>
            <p className="text-[11px] text-[#64748B] truncate max-w-[170px]">{o.address}</p>
          </div>
        ),
      },
      {
        key: 'amount',
        header: 'Amount',
        render: (o) => (
          <span className="font-mono-num text-xs font-semibold text-[#0F172A] dark:text-slate-100">
            {formatCurrency(o.amount)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (o) => <StatusBadge status={o.status} />,
      },
      {
        key: 'riderName',
        header: 'Assigned Rider',
        render: (o) => <span className="text-xs text-[#0F172A] dark:text-slate-300">{o.riderName}</span>,
      },
      {
        key: 'eta',
        header: 'ETA',
        render: (o) => <span className="font-mono-num text-xs text-[#64748B]">{o.eta}</span>,
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (o) => (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="xs" onClick={() => navigate(`/orders/${o.id}`)}>
              <Eye className="w-3.5 h-3.5" />
            </Button>
            {o.status === ORDER_STATUS.PLACED && (
              <Button variant="success" size="xs" onClick={() => acceptOrder(o.id)}>
                <Check className="w-3.5 h-3.5" />
                Accept
              </Button>
            )}
            {o.status !== ORDER_STATUS.DELIVERED && o.status !== ORDER_STATUS.CANCELLED && (
              <Button
                variant="outline"
                size="xs"
                className="text-[#EF4444] border-red-200 dark:border-red-900/50"
                onClick={() => setCancelTarget(o.id)}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [navigate, acceptOrder]
  );

  return (
    <motion.div {...pageTransition} className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...ORDER_STATUS_LIST].map((st) => {
          const count = st === 'All' ? orders.length : orders.filter((o) => o.status === st).length;
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all flex items-center gap-2 ${
                active
                  ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#2563EB] dark:border-[#2563EB]'
                  : 'bg-white dark:bg-slate-900 text-[#64748B] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <span>{st}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-num ${
                  active ? 'bg-white/15 text-white' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <Card padding="p-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setCurrentPage(1);
            }}
            placeholder="Filter by Order ID, Store, Customer, or Rider..."
            className="w-full sm:w-80"
          />
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-[#64748B] hidden sm:block" />
            <Dropdown
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
              }}
              options={[
                { value: 'All', label: 'All Categories' },
                { value: 'Food', label: 'Food Delivery' },
                { value: 'Grocery', label: 'Grocery' },
              ]}
              className="w-44"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          onRowClick={(row) => navigate(`/orders/${row.id}`)}
          emptyTitle="No matching orders"
          emptyDescription="No orders match your current filters."
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filtered.length}
          pageSize={pageSize}
        />
      </Card>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelTarget && cancelOrder(cancelTarget)}
        title="Confirm Order Cancellation"
        message={`Cancel order ${cancelTarget}? This action cannot be undone.`}
        confirmText="Cancel Order"
      />
    </motion.div>
  );
}
