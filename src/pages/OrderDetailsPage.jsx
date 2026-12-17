import React, { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Phone, Package, CheckCircle2, Clock } from 'lucide-react';
import { ROUTES } from '../constants/routes';
import { ORDER_STATUS, RIDER_STATUS } from '../constants/status';
import { useOrders } from '../hooks/useOrders';
import { useRiders } from '../hooks/useRiders';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Dropdown } from '../components/ui/Dropdown';
import { ErrorState } from '../components/ui/ErrorState';
import { pageTransition } from '../animations/motionVariants';
import { formatCurrency } from '../utils/formatters';
import { USE_MOCK_API } from '../api/axiosClient';

export default function OrderDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders, acceptOrder, cancelOrder, assignRider } = useOrders();
  const { riders } = useRiders();

  const order = useMemo(() => orders.find((o) => o.id === id) || null, [orders, id]);

  const onlineRiderOptions = useMemo(
    () =>
      riders
        .filter((r) => r.status !== RIDER_STATUS.OFFLINE)
        .map((r) => ({ value: r.id, label: `${r.name} (${r.currentOrders} active)` })),
    [riders]
  );

  if (!order) {
    return (
      <Card>
        <ErrorState
          title={`Order ${id} not found`}
          description="This order may have been archived or the ID is invalid."
          onRetry={() => navigate(ROUTES.ORDERS)}
        />
      </Card>
    );
  }

  return (
    <motion.div {...pageTransition} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.ORDERS)}>
            <ArrowLeft className="w-4 h-4" /> Back to Orders
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-heading font-bold font-mono-num text-[#0F172A] dark:text-white">
                {order.id}
              </h2>
              <StatusBadge status={order.status} />
            </div>
            <p className="text-xs text-[#64748B]">
              Placed at {order.placedAt} • {order.store} ({order.storeCategory})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {order.status === ORDER_STATUS.PLACED && (
            <Button variant="success" size="sm" onClick={() => acceptOrder(order.id)}>
              Accept Order
            </Button>
          )}
          {order.status !== ORDER_STATUS.DELIVERED && order.status !== ORDER_STATUS.CANCELLED && (
            <Button variant="danger" size="sm" onClick={() => cancelOrder(order.id)}>
              Cancel Order
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-5">
          <h3 className="text-sm font-heading font-bold">Delivery &amp; Customer Summary</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
              <p className="text-[#64748B]">Customer</p>
              <p className="text-sm font-semibold mt-1">{order.customer}</p>
              <p className="text-[#64748B] flex items-center gap-1 mt-1">
                <Phone className="w-3 h-3" /> {order.customerPhone || '+91 98450 00000'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
              <p className="text-[#64748B]">Drop-off Location</p>
              <p className="text-sm font-semibold mt-1 flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                {order.address}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
              <p className="text-[#64748B]">Order Value</p>
              <p className="text-lg font-heading font-bold font-mono-num mt-1">
                {formatCurrency(order.amount)}
              </p>
              <p className="text-[#64748B] flex items-center gap-1 mt-0.5">
                <Package className="w-3 h-3" /> {order.items} items • {order.distance}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800">
              <p className="text-[#64748B] mb-2">Assign / Reassign Rider</p>
              {USE_MOCK_API && order.status !== ORDER_STATUS.DELIVERED && order.status !== ORDER_STATUS.CANCELLED ? (
                <Dropdown
                  value={order.riderId || ''}
                  onChange={(rid) => assignRider(order.id, rid)}
                  options={onlineRiderOptions}
                  placeholder="Select rider..."
                />
              ) : (
                <p className="text-sm font-semibold">{order.riderName}</p>
              )}
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-sm font-heading font-bold">Dispatch Timeline</h3>
          <div className="space-y-4">
            {(order.timeline || []).map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    step.done
                      ? 'bg-emerald-50 text-[#22C55E] dark:bg-emerald-950/50'
                      : 'bg-slate-100 text-[#64748B] dark:bg-slate-800'
                  }`}
                >
                  {step.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white">{step.label}</p>
                  <p className="text-[11px] font-mono-num text-[#64748B]">{step.time}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}
