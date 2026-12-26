import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  LayoutGrid,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useDineDeskStore } from '@/stores/useDineDeskStore';

const GUIDE_SEEN_KEY = 'dinedesk_welcome_seen_v1';

interface DemoGuideDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function DemoGuideDrawer({ open, onClose }: DemoGuideDrawerProps) {
  const navigate = useNavigate();
  const orders = useDineDeskStore((s) => s.orders);
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  // Show gentle welcome popup ONCE for a brand-new client visiting the demo link
  useEffect(() => {
    try {
      const seen = localStorage.getItem(GUIDE_SEEN_KEY);
      if (!seen) {
        const timer = window.setTimeout(() => setWelcomeOpen(true), 600);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const dismissWelcome = (openGuideAfter = false) => {
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    setWelcomeOpen(false);
    if (openGuideAfter) {
      // handled by parent button click if needed
    }
  };

  const pendingBillOrder = orders.find((o) => o.paymentStatus === 'bill_pending');

  const steps = [
    {
      num: '1',
      title: 'Seat a Walk-in Customer',
      desc: 'Open Tables, click any green Available table (like T1), choose guest count, and tap "Start Order".',
      tip: 'Occupied table (T2) also lets you transfer guests to another table.',
      cta: 'Open Tables',
      icon: LayoutGrid,
      color: 'bg-green-50 text-[#16A34A] border-green-200',
      action: () => {
        onClose();
        navigate('/tables');
      },
    },
    {
      num: '2',
      title: 'Take Food Order & Send KOT',
      desc: 'Tap any dish to add it to the cart. Add cooking notes (Less spicy, No onion) and tap "Place Order / Send KOT".',
      tip: 'Switching between Dine In & Takeaway works in one tap.',
      cta: 'Open POS',
      icon: ShoppingBag,
      color: 'bg-orange-50 text-[#EA580C] border-orange-200',
      action: () => {
        onClose();
        navigate('/pos');
      },
    },
    {
      num: '3',
      title: 'Generate Bill, Discount & Payment',
      desc: 'Apply 5% / 10% / custom discount, accept Cash (with change calc), UPI QR, Card, or Split Payment, and print/download the 80mm receipt PDF.',
      tip: 'GST (CGST 2.5% + SGST 2.5%) calculates automatically.',
      cta: 'Try Billing',
      icon: CreditCard,
      color: 'bg-purple-50 text-purple-600 border-purple-200',
      action: () => {
        onClose();
        if (pendingBillOrder) {
          navigate(`/billing/${pendingBillOrder.id}`);
        } else {
          navigate('/orders?tab=bill_pending');
        }
      },
    },
    {
      num: '4',
      title: 'Book an Advance Reservation',
      desc: 'Create a booking from Reservations. The system auto-suggests the best table and prevents double-booking.',
      tip: 'Try both Timeline View and List View.',
      cta: 'Book Table',
      icon: CalendarClock,
      color: 'bg-blue-50 text-[#2563EB] border-blue-200',
      action: () => {
        onClose();
        navigate('/reservations?new=1');
      },
    },
    {
      num: '5',
      title: 'Add Dishes & Manage Stock',
      desc: 'Go to Menu Management to add a new dish or category. Toggle any dish "Out of Stock" and check how POS disables it immediately.',
      tip: 'Old paid invoices stay untouched when you change prices.',
      cta: 'Open Menu',
      icon: UtensilsCrossed,
      color: 'bg-slate-100 text-[#172033] border-slate-200',
      action: () => {
        onClose();
        navigate('/menu');
      },
    },
  ];

  return (
    <>
      {/* First-visit Welcome Dialog for unattended client demos */}
      <Dialog
        open={welcomeOpen}
        onClose={() => dismissWelcome()}
        title="Welcome to DineDesk"
        description="Interactive Restaurant Management Demo — The Spice Garden"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569] leading-relaxed">
            Explore how your restaurant can manage tables, reservations, kitchen orders,
            GST billing, and menu items from one simple screen — on laptop, tablet, or phone.
          </p>
          <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3.5 text-xs text-orange-900 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
              Safe to click & test everything
            </p>
            <p className="text-orange-800">
              All data is simulated and saved in your browser. No real payments are charged,
              and you can reset anytime from Settings.
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-1">
            <Button variant="outline" onClick={() => dismissWelcome()}>
              Explore on my own
            </Button>
            <Button
              onClick={() => {
                dismissWelcome();
                navigate('/tables');
              }}
            >
              Start with Floor Plan
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Always-accessible Interactive Demo Guide Drawer */}
      <Drawer
        open={open}
        onClose={onClose}
        title="Quick Demo Guide"
        subtitle="Try these 5 core workflows in 2 minutes"
        widthClass="max-w-md"
        footer={
          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
              Changes save automatically
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/settings');
              }}
              className="font-semibold text-[#EA580C] hover:underline cursor-pointer"
            >
              Reset Demo
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {steps.map(({ num, title, desc, tip, cta, icon: Icon, color, action }) => (
            <div
              key={num}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5 transition-shadow hover:shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                      STEP {num}
                    </span>
                    <h4 className="font-display text-sm font-bold text-[#172033]">
                      {title}
                    </h4>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">{desc}</p>
                  <p className="mt-1.5 text-[11px] font-medium text-[#64748B]">
                    Tip: {tip}
                  </p>
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <Button size="sm" variant="softOrange" onClick={action} className="h-8 px-3">
                  {cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Drawer>
    </>
  );
}
