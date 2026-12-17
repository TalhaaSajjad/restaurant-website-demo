import React, { useState } from 'react';
import {
  Check,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { CAFEELA_INFO } from '../data/restaurantData';
import { CinematicButton } from './CinematicButton';

export interface CartItem {
  id: string;
  title: string;
  pricePkr: number;
  quantity: number;
  note?: string;
}

export interface WishlistItem {
  id: string;
  title: string;
  pricePkr: number;
  note?: string;
}

interface OrderCartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  wishlist: WishlistItem[];
  onMoveWishlistToCart: (item: WishlistItem) => void;
  onRemoveWishlist: (id: string) => void;
}

type OrderStep = 'received' | 'preparing' | 'dispatched';

export function OrderCartDrawer({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  wishlist,
  onMoveWishlistToCart,
  onRemoveWishlist,
}: OrderCartDrawerProps) {
  const [activeTab, setActiveTab] = useState<'cart' | 'wishlist' | 'tracker'>('cart');
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  const [placedOrder, setPlacedOrder] = useState<{
    orderId: string;
    totalPkr: number;
    mode: 'delivery' | 'pickup';
    step: OrderStep;
    destination: string;
  } | null>(null);

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.pricePkr * item.quantity, 0);
  const deliveryFee =
    fulfillment === 'pickup' || subtotal === 0 || subtotal >= 3500 ? 0 : 150;
  const totalPkr = subtotal + deliveryFee;
  const belowMinDelivery =
    fulfillment === 'delivery' && subtotal > 0 && subtotal < CAFEELA_INFO.minOrderPkr;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (belowMinDelivery) {
      setError(
        `Minimum order for DHA delivery is PKR ${CAFEELA_INFO.minOrderPkr}. Add PKR ${
          CAFEELA_INFO.minOrderPkr - subtotal
        } more or switch to Self Pickup.`,
      );
      return;
    }
    if (!customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (customerPhone.trim().length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (fulfillment === 'delivery' && !address.trim()) {
      setError('Please enter your DHA street or house address for delivery.');
      return;
    }

    setError('');
    const orderId = `CF-${Math.floor(100000 + Math.random() * 900000)}`;
    setPlacedOrder({
      orderId,
      totalPkr,
      mode: fulfillment,
      step: 'preparing',
      destination:
        fulfillment === 'delivery'
          ? address.trim()
          : 'Pickup at 44-C, Street 10, Shahbaz Commercial',
    });
    onClearCart();
    setActiveTab('tracker');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cafeela Online Order & Cart"
      className="fixed inset-0 z-50 flex justify-end bg-black/78"
    >
      <div className="glass-panel relative flex h-full w-full max-w-lg flex-col border-l border-white/15">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#E6B34B]">
              {CAFEELA_INFO.brand} · {CAFEELA_INFO.branch}
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#FAF6F0]">
              Online Order &amp; Wishlist
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order drawer"
            className="rounded-lg border border-white/15 bg-white/[0.04] p-2 text-[#C2B7AE] hover:border-[#D62828]/70 hover:text-[#FAF6F0] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Tabs */}
        <div className="grid grid-cols-3 gap-1 border-b border-white/10 bg-black/35 p-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className={`rounded-lg py-2 font-medium transition-colors cursor-pointer ${
              activeTab === 'cart'
                ? 'bg-[#D62828] text-[#FAF6F0]'
                : 'text-[#C2B7AE] hover:text-[#FAF6F0]'
            }`}
          >
            Cart ({cart.reduce((a, b) => a + b.quantity, 0)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wishlist')}
            className={`rounded-lg py-2 font-medium transition-colors cursor-pointer ${
              activeTab === 'wishlist'
                ? 'bg-[#D62828] text-[#FAF6F0]'
                : 'text-[#C2B7AE] hover:text-[#FAF6F0]'
            }`}
          >
            Wishlist ({wishlist.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tracker')}
            className={`rounded-lg py-2 font-medium transition-colors cursor-pointer ${
              activeTab === 'tracker'
                ? 'bg-[#D62828] text-[#FAF6F0]'
                : 'text-[#C2B7AE] hover:text-[#FAF6F0]'
            }`}
          >
            Order Tracker
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {activeTab === 'cart' && (
            <>
              {/* Delivery vs Self Pickup Toggle */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/35 p-1.5">
                <button
                  type="button"
                  onClick={() => setFulfillment('delivery')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                    fulfillment === 'delivery'
                      ? 'bg-[#D62828]/20 text-[#FAF6F0] border border-[#D62828]/50'
                      : 'text-[#A69B92] hover:text-[#FAF6F0]'
                  }`}
                >
                  <Truck className="h-3.5 w-3.5 text-[#E6B34B]" />
                  <span>DHA Delivery</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillment('pickup')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                    fulfillment === 'pickup'
                      ? 'bg-[#D62828]/20 text-[#FAF6F0] border border-[#D62828]/50'
                      : 'text-[#A69B92] hover:text-[#FAF6F0]'
                  }`}
                >
                  <Store className="h-3.5 w-3.5 text-[#E6B34B]" />
                  <span>Takeaway Pickup</span>
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center space-y-3 border border-dashed border-white/15 rounded-xl">
                  <ShoppingBag className="h-8 w-8 text-[#D62828]" />
                  <p className="font-display text-2xl text-[#FAF6F0]">Your cart is empty</p>
                  <p className="max-w-xs text-xs text-[#A69B92]">
                    Add White Karahi, BBQ Platters, Steaks, or Sunday Breakfast dishes from the
                    menu to begin your order.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#FAF6F0] truncate">
                          {item.title}
                        </p>
                        <p className="mt-0.5 font-mono tabular-nums text-xs text-[#E6B34B]">
                          PKR {(item.pricePkr * item.quantity).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.title}`}
                          className="rounded-md border border-white/15 bg-white/[0.05] p-1.5 text-[#FAF6F0] hover:border-[#D62828]/70 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono tabular-nums text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Increase quantity of ${item.title}`}
                          className="rounded-md border border-white/15 bg-white/[0.05] p-1.5 text-[#FAF6F0] hover:border-[#D62828]/70 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.title}`}
                          className="ml-1 rounded-md p-1.5 text-[#A69B92] hover:text-[#EF4444] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Checkout Details Form when cart has items */}
              {cart.length > 0 && (
                <form id="cafeela-checkout-form" onSubmit={handlePlaceOrder} className="space-y-4 pt-2 border-t border-white/10">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs text-[#C2B7AE]">Your Name</span>
                      <input
                        type="text"
                        placeholder="Bilal Ahmed"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3 py-2 text-sm text-[#FAF6F0] placeholder:text-[#70645E] focus:border-[#D62828] focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs text-[#C2B7AE]">Mobile Number</span>
                      <input
                        type="tel"
                        placeholder="0321-0000000"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3 py-2 text-sm font-mono tabular-nums text-[#FAF6F0] placeholder:text-[#70645E] focus:border-[#D62828] focus:outline-none"
                      />
                    </label>
                  </div>

                  {fulfillment === 'delivery' ? (
                    <label className="block space-y-1">
                      <span className="flex items-center gap-1.5 text-xs text-[#C2B7AE]">
                        <MapPin className="h-3.5 w-3.5 text-[#E6B34B]" />
                        Delivery Address (DHA Karachi)
                      </span>
                      <input
                        type="text"
                        placeholder="House / Flat, Street & Phase (e.g. Phase 6, Khayaban-e-Shahbaz)"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3 py-2 text-sm text-[#FAF6F0] placeholder:text-[#70645E] focus:border-[#D62828] focus:outline-none"
                      />
                    </label>
                  ) : (
                    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs text-[#C2B7AE]">
                      Takeaway counter: <span className="text-[#FAF6F0]">{CAFEELA_INFO.address}</span> · Ready in 25 mins.
                    </div>
                  )}

                  {error && (
                    <p role="alert" className="text-xs font-medium text-[#F59E0B]">
                      {error}
                    </p>
                  )}
                </form>
              )}
            </>
          )}

          {activeTab === 'wishlist' && (
            <div className="space-y-3">
              {wishlist.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center space-y-3 border border-dashed border-white/15 rounded-xl">
                  <Heart className="h-8 w-8 text-[#D62828]" />
                  <p className="font-display text-2xl text-[#FAF6F0]">No saved dishes yet</p>
                  <p className="max-w-xs text-xs text-[#A69B92]">
                    Tap the heart icon on any Cafeela Karahi, BBQ Platter, or Steak card to save it
                    here.
                  </p>
                </div>
              ) : (
                wishlist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#FAF6F0] truncate">{item.title}</p>
                      <p className="mt-0.5 font-mono tabular-nums text-xs text-[#E6B34B]">
                        PKR {item.pricePkr.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <CinematicButton
                        size="sm"
                        variant="primary"
                        onClick={() => onMoveWishlistToCart(item)}
                      >
                        Add to Cart
                      </CinematicButton>
                      <button
                        type="button"
                        onClick={() => onRemoveWishlist(item.id)}
                        aria-label={`Remove ${item.title} from wishlist`}
                        className="rounded-md p-2 text-[#A69B92] hover:text-[#EF4444] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'tracker' && (
            <div className="space-y-5">
              {placedOrder ? (
                <div className="space-y-5 rounded-xl border border-[#D62828]/50 bg-white/[0.04] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-[#E6B34B]">Live Order Status</p>
                      <p className="font-mono tabular-nums text-lg font-semibold text-[#FAF6F0]">
                        {placedOrder.orderId}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-medium text-[#FAF6F0]">
                      PKR {placedOrder.totalPkr.toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-[#C2B7AE]">{placedOrder.destination}</p>

                  <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
                    {[
                      { key: 'received', label: 'Order Confirmed by Cafeela DHA Desk' },
                      { key: 'preparing', label: 'Copper Karahi & Charcoal Grill Preparing' },
                      {
                        key: 'dispatched',
                        label:
                          placedOrder.mode === 'delivery'
                            ? 'Rider En Route Across DHA'
                            : 'Ready for Counter Pickup',
                      },
                    ].map((st, i) => {
                      const done = i <= 1 || placedOrder.step === 'dispatched';
                      return (
                        <div key={st.key} className="flex items-center gap-3">
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-md ${
                              done
                                ? 'bg-[#D62828] text-[#FAF6F0]'
                                : 'border border-white/20 text-[#A69B92]'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </div>
                          <span className={done ? 'text-[#FAF6F0] font-medium' : 'text-[#A69B92]'}>
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-between items-center border-t border-white/10 pt-4 text-xs text-[#A69B92]">
                    <span>UAN Support: 021-111-112-999</span>
                    {placedOrder.step !== 'dispatched' && (
                      <button
                        type="button"
                        onClick={() =>
                          setPlacedOrder((prev) =>
                            prev ? { ...prev, step: 'dispatched' } : prev,
                          )
                        }
                        className="text-[#E6B34B] hover:underline cursor-pointer"
                      >
                        Refresh Dispatch
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/15 p-8 text-center space-y-2">
                  <p className="font-display text-2xl text-[#FAF6F0]">No active order</p>
                  <p className="text-xs text-[#A69B92]">
                    Place a delivery or pickup order from your cart to track kitchen progress in real
                    time, or call UAN 021-111-112-999.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Totals & Submit */}
        {activeTab === 'cart' && cart.length > 0 && (
          <div className="border-t border-white/10 bg-black/45 px-6 py-5 space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#C2B7AE]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">PKR {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[#C2B7AE]">
                <span>
                  {fulfillment === 'pickup'
                    ? 'Takeaway Fee'
                    : subtotal >= 3500
                      ? 'DHA Delivery (Free above PKR 3,500)'
                      : 'DHA Delivery Charge'}
                </span>
                <span className="font-mono tabular-nums">
                  {deliveryFee === 0 ? 'Free' : `PKR ${deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold text-[#FAF6F0]">
                <span>Total Payable (Cash / Card on Delivery)</span>
                <span className="font-mono tabular-nums text-[#E6B34B]">
                  PKR {totalPkr.toLocaleString()}
                </span>
              </div>
            </div>

            <CinematicButton
              type="submit"
              form="cafeela-checkout-form"
              variant="primary"
              className="w-full"
            >
              {fulfillment === 'delivery' ? 'Place DHA Delivery Order' : 'Confirm Takeaway Order'}
            </CinematicButton>
          </div>
        )}
      </div>
    </div>
  );
}
