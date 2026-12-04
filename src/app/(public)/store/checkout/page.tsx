"use client";

import {
  PaymentMethodChoice,
  type CheckoutPaymentMethod,
} from "@/components/checkout/PaymentMethodChoice";

import { BubblesSlider } from "@/components/checkout/BubblesSlider";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LoadingCard } from "@/components/ui/LoadingCard";
import { apiGet, apiPost } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import { usePaymentChargeEstimate } from "@/lib/paymentCharges";
import { useStoreCart } from "@/lib/storeCart";
import { ArrowLeft, CreditCard, MapPin, Package, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface PickupLocation {
  id: string;
  name: string;
  address: string | null;
  description: string | null;
}

interface StoreCredit {
  id: string;
  balance_ngn: number;
}

interface WalletData {
  balance: number;
  available_balance?: number;
  status: string;
}

interface CheckoutResponse {
  order_id: string;
  order_number: string;
  total_ngn: number;
  delivery_fee_ngn: number;
  requires_payment: boolean;
  bubbles_applied: number | null;
  bubbles_amount_ngn: number | null;
  paystack_amount_ngn: number | null;
}

interface PaymentInitResponse {
  payment_reference: string;
  authorization_url: string | null;
  access_code: string | null;
}

interface BuyNowSelection {
  variantId: string;
  quantity: number;
  slug: string;
}

interface BuyNowProduct {
  name: string;
  status: string;
  sourcing_type: string;
  preorder_lead_days?: number | null;
  base_price_ngn: number;
  requires_size_chart_ack: boolean;
  variants: Array<{
    id: string;
    name: string | null;
    sku: string;
    is_active: boolean;
    allow_backorder?: boolean;
    price_override_ngn: number | null;
    quantity_available: number;
  }>;
}

export default function StoreCheckoutPage() {
  const router = useRouter();
  const { cart, loading: cartLoading, clearCart, isAuthenticated } = useStoreCart();

  const locations = useApi<PickupLocation[]>("/api/v1/store/pickup-locations", {
    auth: false,
    enabled: isAuthenticated,
  });
  const credit = useApi<StoreCredit>("/api/v1/store/credits/me", { enabled: isAuthenticated });
  const wallet = useApi<WalletData>("/api/v1/wallet/me", { enabled: isAuthenticated });
  const pickupLocations = locations.data ?? [];
  const storeCredit = credit.data;
  const walletBalance =
    wallet.data?.status === "active"
      ? (wallet.data.available_balance ?? wallet.data.balance)
      : null;
  const loading = locations.loading || credit.loading || wallet.loading;
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("paystack");

  // Form state
  const [fulfillmentType, setFulfillmentType] = useState<"pickup" | "delivery">("pickup");
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");
  const [deliveryAddress, setDeliveryAddress] = useState({
    street: "",
    city: "",
    state: "Lagos",
    phone: "",
  });
  const [customerNotes, setCustomerNotes] = useState("");
  const [useStoreCredit, setUseStoreCredit] = useState(false);
  const [bubblesToApply, setBubblesToApply] = useState<number>(0);
  const [sizeChartAcked, setSizeChartAcked] = useState(false);
  const [buyNowReady, setBuyNowReady] = useState(false);
  const [buyNowSelection, setBuyNowSelection] = useState<BuyNowSelection | null>(null);
  const [buyNowProduct, setBuyNowProduct] = useState<BuyNowProduct | null>(null);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);
  const [buyNowLoading, setBuyNowLoading] = useState(false);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const variantId = query.get("buyNowVariant");
    if (variantId) {
      const quantity = Number(query.get("quantity") ?? "1");
      const slug = query.get("product") ?? "";
      if (
        !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(variantId) ||
        !slug ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 50
      ) {
        setBuyNowError("Invalid Buy Now selection. Return to the product and try again.");
      } else {
        setBuyNowSelection({ variantId, quantity, slug });
      }
    }
    setBuyNowReady(true);
  }, []);

  useEffect(() => {
    if (!buyNowSelection) return;
    let cancelled = false;
    setBuyNowLoading(true);
    apiGet<BuyNowProduct>(`/api/v1/store/products/${encodeURIComponent(buyNowSelection.slug)}`)
      .then((product) => {
        if (cancelled) return;
        const variant = product.variants.find(
          (item) => item.id === buyNowSelection.variantId && item.is_active
        );
        if (!variant || product.status !== "active") {
          setBuyNowError("This product option is no longer available.");
          return;
        }
        setBuyNowProduct(product);
      })
      .catch(() => {
        if (!cancelled) setBuyNowError("Unable to load the selected product.");
      })
      .finally(() => {
        if (!cancelled) setBuyNowLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [buyNowSelection]);

  // Buy Now is an independent single-SKU order. The ordinary cart, its discount
  // code, and all its other items remain untouched for another checkout.
  const quickVariant = buyNowProduct?.variants.find(
    (variant) => variant.id === buyNowSelection?.variantId
  );
  const quickSubtotal = quickVariant && buyNowSelection
    ? (quickVariant.price_override_ngn ?? buyNowProduct!.base_price_ngn) *
      buyNowSelection.quantity
    : 0;
  const quickDiscountPercent = Number(cart?.member_discount_percent ?? 0);
  const quickDiscount = Math.round(quickSubtotal * quickDiscountPercent) / 100;
  const quickItemIsPreorder = Boolean(
    buyNowProduct &&
      quickVariant &&
      buyNowSelection &&
      (buyNowProduct.sourcing_type === "preorder" ||
        (quickVariant.allow_backorder &&
          buyNowProduct.sourcing_type !== "dropship" &&
          quickVariant.quantity_available < buyNowSelection.quantity))
  );
  const quickBuyCart = quickVariant && buyNowProduct && buyNowSelection
    ? {
        items: [{
          id: quickVariant.id,
          product_name: buyNowProduct.name,
          quantity: buyNowSelection.quantity,
          unit_price_ngn: quickVariant.price_override_ngn ?? buyNowProduct.base_price_ngn,
          is_preorder: quickItemIsPreorder,
          preorder_lead_days: quickItemIsPreorder
            ? buyNowProduct.preorder_lead_days || 14
            : null,
        }],
        requires_size_chart_ack: buyNowProduct.requires_size_chart_ack,
        subtotal_ngn: quickSubtotal,
        discount_amount_ngn: quickDiscount,
        total_ngn: Math.max(0, quickSubtotal - quickDiscount),
      }
    : null;
  const checkoutCart = buyNowSelection ? quickBuyCart : cart;
  const requiresSizeChartAck = Boolean(
    checkoutCart?.requires_size_chart_ack ||
      (buyNowSelection ? false : cart?.items?.some((item) => item.requires_size_chart_ack))
  );

  const creditBalance = storeCredit?.balance_ngn || 0;
  const creditToApply = checkoutCart && useStoreCredit ? Math.min(creditBalance, checkoutCart.total_ngn) : 0;
  const afterCredit = checkoutCart ? Math.max(0, checkoutCart.total_ngn - creditToApply) : 0;

  // Partial Bubbles calculations
  const maxBubbles = walletBalance ?? 0;
  const maxBubblesNeeded = Math.floor(afterCredit / 100); // ₦100 = exactly 1 Bubble
  const effectiveBubbles =
    paymentMethod === "manual_transfer"
      ? 0
      : Math.min(bubblesToApply, maxBubbles, maxBubblesNeeded);
  const bubblesValueNgn = effectiveBubbles * 100;
  const paystackAmount = Math.max(0, afterCredit - bubblesValueNgn);

  const chargeEstimate = usePaymentChargeEstimate({
    purpose: "store_order",
    paymentMethod,
    subtotalKobo: Math.round(paystackAmount * 100),
    enabled: Boolean(checkoutCart && checkoutCart.items.length > 0 && paystackAmount > 0),
  });
  const totalPayableNgn = paystackAmount > 0 ? chargeEstimate.totalNgn : 0;
  const formatStoreNaira = (val: number) =>
    Math.round(val * 100) % 100 === 0
      ? `₦${val.toLocaleString()}`
      : `₦${val.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  useEffect(() => {
    if (locations.data?.length)
      setSelectedLocationId((current) => current || locations.data![0].id);
  }, [locations.data]);

  // Redirect if not logged in
  useEffect(() => {
    if (!isAuthenticated && !cartLoading) {
      const destination = `/store/checkout${window.location.search}`;
      router.push(`/login?redirect=${encodeURIComponent(destination)}`);
    }
  }, [isAuthenticated, cartLoading, router]);

  const handleCheckout = async () => {
    if (!checkoutCart || checkoutCart.items.length === 0) {
      toast.error(buyNowSelection ? "Selected product is unavailable" : "Your cart is empty");
      return;
    }

    if (fulfillmentType === "pickup" && !selectedLocationId) {
      toast.error("Please select a pickup location");
      return;
    }

    if (fulfillmentType === "delivery") {
      if (!deliveryAddress.street || !deliveryAddress.city || !deliveryAddress.phone) {
        toast.error("Please fill in all delivery fields");
        return;
      }
    }

    if (requiresSizeChartAck && !sizeChartAcked) {
      toast.error("Please review and acknowledge the swimwear size chart before placing your order");
      return;
    }

    setProcessing(true);
    try {
      // Step 1: Create the order
      const checkoutPayload = {
        fulfillment_type: fulfillmentType,
        pickup_location_id: fulfillmentType === "pickup" ? selectedLocationId : undefined,
        delivery_address: fulfillmentType === "delivery" ? deliveryAddress : undefined,
        customer_notes: customerNotes || undefined,
        apply_store_credit: useStoreCredit,
        bubbles_to_apply: effectiveBubbles > 0 ? effectiveBubbles : undefined,
        size_chart_acknowledged: requiresSizeChartAck ? sizeChartAcked : true,

      };

      const checkoutPath = buyNowSelection
        ? `/api/v1/store/checkout/start?buy_now_variant_id=${encodeURIComponent(
            buyNowSelection.variantId
          )}&buy_now_quantity=${buyNowSelection.quantity}`
        : "/api/v1/store/checkout/start";
      const orderResult = await apiPost<CheckoutResponse>(
        checkoutPath,
        checkoutPayload,
        { auth: true }
      );

      // If bubbles fully covered the order — no Paystack needed
      if (!orderResult.requires_payment || orderResult.total_ngn <= 0) {
        const bubblesMsg = orderResult.bubbles_applied
          ? ` ${orderResult.bubbles_applied} 🫧 Bubbles used.`
          : "";
        toast.success(`Order ${orderResult.order_number} placed!${bubblesMsg}`);
        if (!buyNowSelection) clearCart();
        router.push(`/account/orders/${orderResult.order_number}`);
        return;
      }

      // Step 2: Initialize Paystack payment via store checkout endpoint
      const paymentResult = await apiPost<PaymentInitResponse>(
        "/api/v1/store/checkout/payment",
        { order_id: orderResult.order_id, payment_method: paymentMethod },
        { auth: true }
      );

      if (paymentResult.authorization_url) {
        if (!buyNowSelection) clearCart();
        window.location.href = paymentResult.authorization_url;
        return;
      }

      // Fallback: payment created but no URL
      toast.success(`Order ${orderResult.order_number} created!`);
      if (!buyNowSelection) clearCart();
      router.push(`/account/orders/${orderResult.order_number}`);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Checkout failed";
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  };

  if (!isAuthenticated) {
    return <LoadingCard text="Redirecting to login..." />;
  }

  if (loading || cartLoading || !buyNowReady || buyNowLoading) {
    return <LoadingCard text="Loading checkout..." />;
  }

  if (buyNowError) {
    return (
      <div className="max-w-lg mx-auto py-12 space-y-4">
        <Alert variant="error" title="Buy Now unavailable">{buyNowError}</Alert>
        <Link href="/store"><Button>Browse Store</Button></Link>
      </div>
    );
  }

  if (!checkoutCart || checkoutCart.items.length === 0) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <Alert variant="info" title="Cart is empty">
          Add some items to your cart before checking out.
        </Alert>
        <Link href="/store" className="mt-4 inline-block">
          <Button>Browse Products</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Back Link */}
      <Link
        href={buyNowSelection ? `/store/product/${buyNowSelection.slug}` : "/store/cart"}
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-cyan-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Cart
      </Link>

      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 text-white mb-4">
          <CreditCard className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Checkout Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Fulfillment Type */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              How would you like to receive your order?
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <label
                className={`relative flex cursor-pointer flex-col rounded-xl border-2 p-4 transition-all ${
                  fulfillmentType === "pickup"
                    ? "border-cyan-500 bg-cyan-50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="pickup"
                  checked={fulfillmentType === "pickup"}
                  onChange={() => setFulfillmentType("pickup")}
                  className="sr-only"
                />
                <div className="flex items-center gap-3">
                  <Package className="w-6 h-6 text-cyan-600" />
                  <div>
                    <span className="font-medium text-slate-900">Pool Pickup</span>
                    <p className="text-sm text-slate-500">Free • Pick up at a pool session</p>
                  </div>
                </div>
              </label>

              <label
                className={`relative flex cursor-pointer flex-col rounded-xl border-2 p-4 transition-all ${
                  fulfillmentType === "delivery"
                    ? "border-cyan-500 bg-cyan-50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={fulfillmentType === "delivery"}
                  onChange={() => setFulfillmentType("delivery")}
                  className="sr-only"
                />
                <div className="flex items-center gap-3">
                  <Truck className="w-6 h-6 text-cyan-600" />
                  <div>
                    <span className="font-medium text-slate-900">Home Delivery</span>
                    <p className="text-sm text-slate-500">Fee may apply • Lagos only</p>
                  </div>
                </div>
              </label>
            </div>
          </Card>

          {/* Pickup Location */}
          {fulfillmentType === "pickup" && (
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-cyan-600" />
                Select Pickup Location
              </h2>
              <div className="space-y-3">
                {pickupLocations.map((location) => (
                  <label
                    key={location.id}
                    className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all ${
                      selectedLocationId === location.id
                        ? "border-cyan-500 bg-cyan-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="location"
                      value={location.id}
                      checked={selectedLocationId === location.id}
                      onChange={() => setSelectedLocationId(location.id)}
                      className="mt-1"
                    />
                    <div>
                      <span className="font-medium text-slate-900">{location.name}</span>
                      {location.address && (
                        <p className="text-sm text-slate-500">{location.address}</p>
                      )}
                      {location.description && (
                        <p className="text-sm text-slate-500 mt-1">{location.description}</p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </Card>
          )}

          {/* Delivery Address */}
          {fulfillmentType === "delivery" && (
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Truck className="w-5 h-5 text-cyan-600" />
                Delivery Address
              </h2>
              <div className="grid gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    value={deliveryAddress.street}
                    onChange={(e) =>
                      setDeliveryAddress((prev) => ({
                        ...prev,
                        street: e.target.value,
                      }))
                    }
                    placeholder="123 Example Street, Lekki"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                    <input
                      type="text"
                      value={deliveryAddress.city}
                      onChange={(e) =>
                        setDeliveryAddress((prev) => ({
                          ...prev,
                          city: e.target.value,
                        }))
                      }
                      placeholder="Lagos"
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone *</label>
                    <input
                      type="tel"
                      value={deliveryAddress.phone}
                      onChange={(e) =>
                        setDeliveryAddress((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      placeholder="08012345678"
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Notes */}
          <Card className="p-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Order Notes (optional)
            </label>
            <textarea
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Any special instructions for your order..."
              rows={3}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-400 focus:border-transparent resize-none"
            />
          </Card>

        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <Card className="p-6 sticky top-24">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Summary</h2>

            {/* Items */}
            <div className="space-y-2 text-sm pb-4 border-b border-slate-100">
              {checkoutCart.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-slate-600 truncate block max-w-[180px]">
                      {item.product_name} × {item.quantity}
                    </span>
                    {"is_preorder" in item && item.is_preorder && (
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 text-[10px] font-medium bg-amber-100 text-amber-800 rounded">
                        Pre-order
                      </span>
                    )}
                  </div>
                  <span className="text-slate-900 whitespace-nowrap">
                    ₦{(item.unit_price_ngn * item.quantity).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-3 text-sm pt-4">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="text-slate-900">₦{checkoutCart.subtotal_ngn.toLocaleString()}</span>
              </div>

              {checkoutCart.discount_amount_ngn > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span>-₦{checkoutCart.discount_amount_ngn.toLocaleString()}</span>
                </div>
              )}

              {/* Store Credit */}
              {creditBalance > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-slate-600">
                      Use Store Credit (₦{creditBalance.toLocaleString()})
                    </span>
                    <input
                      type="checkbox"
                      checked={useStoreCredit}
                      onChange={(e) => setUseStoreCredit(e.target.checked)}
                      className="rounded border-slate-300 text-cyan-500 focus:ring-cyan-500"
                    />
                  </label>
                  {useStoreCredit && creditToApply > 0 && (
                    <div className="flex justify-between text-emerald-600 mt-2">
                      <span>Credit Applied</span>
                      <span>-₦{creditToApply.toLocaleString()}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Bubbles deduction */}
              {effectiveBubbles > 0 && (
                <div className="flex justify-between text-cyan-600 font-medium pt-2">
                  <span className="flex items-center gap-1">🫧 {effectiveBubbles} Bubbles</span>
                  <span>-₦{bubblesValueNgn.toLocaleString()}</span>
                </div>
              )}

              {/* Payment processing charges (Paystack only) */}
              {chargeEstimate.additionalCharges.map((charge, idx) => (
                <div key={idx} className="flex justify-between text-slate-600">
                  <span>{charge.label}</span>
                  <span>{formatStoreNaira(charge.amount_kobo / 100)}</span>
                </div>
              ))}

              <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-semibold">
                <span className="text-slate-900">Total</span>
                <span className="text-cyan-600">
                  {paystackAmount <= 0
                    ? `${effectiveBubbles} 🫧`
                    : formatStoreNaira(totalPayableNgn)}
                </span>
              </div>
            </div>

            {/* The payment method belongs next to the total and action, not in a second card. */}
            {afterCredit > 0 && (
              <div className="mt-5 border-t border-slate-200 pt-4 space-y-3">
                <PaymentMethodChoice
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  disabled={processing}
                  onlineProcessingFeeKobo={chargeEstimate.paystackFeeKobo}
                />
                {paymentMethod !== "manual_transfer" && walletBalance !== null && maxBubbles > 0 && (
                  <BubblesSlider
                    amountDueNgn={afterCredit}
                    walletBalance={maxBubbles}
                    bubblesToApply={effectiveBubbles}
                    onChange={setBubblesToApply}
                  />
                )}
              </div>
            )}

            {/* Size Chart Acknowledgment */}
            {requiresSizeChartAck && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl my-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sizeChartAcked}
                    onChange={(e) => setSizeChartAcked(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded border-amber-300 text-cyan-600 focus:ring-cyan-500"
                  />
                  <span className="text-xs sm:text-sm text-amber-900 leading-relaxed font-medium">
                    I have reviewed the size chart and understand that swimwear sizing may vary. All swimwear sales are final.
                  </span>
                </label>
              </div>
            )}

            <Button
              onClick={handleCheckout}
              disabled={processing || (requiresSizeChartAck && !sizeChartAcked)}
              size="lg"
              className="w-full mt-2"
            >
              {processing ? (
                "Processing..."
              ) : (
                <span className="flex items-center justify-center gap-2">
                  {paystackAmount <= 0 ? (
                    <span className="text-lg leading-none">🫧</span>
                  ) : (
                    <CreditCard className="w-5 h-5" />
                  )}
                  {paystackAmount <= 0
                    ? `Pay with ${effectiveBubbles} Bubbles`
                    : paymentMethod === "manual_transfer"
                      ? "Continue to bank transfer"
                      : effectiveBubbles > 0
                        ? `Pay ${formatStoreNaira(totalPayableNgn)} + ${effectiveBubbles} 🫧`
                        : `Pay ${formatStoreNaira(totalPayableNgn)}`}
                </span>
              )}
            </Button>

            <p className="mt-4 text-xs text-center text-slate-500">
              {paystackAmount <= 0
                ? "🫧 Fully covered by your Bubbles wallet"
                : effectiveBubbles > 0
                  ? "🫧 Bubbles applied · remaining paid via Paystack"
                  : paymentMethod === "manual_transfer"
                    ? "Transfer details and receipt submission on the next page"
                    : "🔒 Secure payment via Paystack"}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
