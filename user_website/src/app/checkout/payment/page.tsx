"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Smartphone,
  ArrowLeft,
  Lock,
  PhoneCall,
  Truck,
  CreditCard,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { Header } from "@/features/shared/Header";
import { Footer } from "@/features/shared/Footer";
import { FloatingChat } from "@/features/shared/FloatingChat";
import { useCart } from "@/features/cart/CartContext";
import { useLanguage } from "@/features/shared/LanguageContext";
import { useStoreSettings } from "@/features/shared/storeSettingsService";
import { supabase } from "@/lib/supabase";

const ADMIN_ORDERS_KEY = "mex_tanim_admin_orders";
const CHECKOUT_PENDING_KEY = "mex_checkout_pending";

// Official Brand Logos for Mobile Financial Services
const BKASH_LOGO = (
  <div className="h-10 w-full flex items-center justify-center">
    <img src="/bkash-logo.png" alt="bKash" className="h-9 w-auto max-w-[90%] object-contain drop-shadow-sm" />
  </div>
);

const NAGAD_LOGO = (
  <div className="h-10 w-full flex items-center justify-center">
    <img src="/nagad-logo.png" alt="Nagad" className="h-9 w-auto max-w-[90%] object-contain drop-shadow-sm" />
  </div>
);

const ROCKET_LOGO = (
  <div className="h-10 w-full flex items-center justify-center">
    <img src="/rocket-logo.png" alt="Rocket" className="h-9 w-auto max-w-[90%] object-contain drop-shadow-sm" />
  </div>
);

type PaymentChannel = "bKash" | "Nagad" | "Rocket";

interface PendingOrderData {
  name: string;
  phone: string;
  division: string;
  district: string;
  upazila: string;
  area: string;
  orderNotes?: string;
  saveAddress?: boolean;
  checkoutItems: Array<{
    id: string;
    name: string;
    nameBn?: string;
    price: number;
    image: string;
    quantity: number;
  }>;
  itemTotal: number;
  deliveryCharge: number;
  totalPayable: number;
}

function PaymentPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, subtotal, clearCart } = useCart();
  const { language } = useLanguage();
  const settings = useStoreSettings();

  const [pendingData, setPendingData] = useState<PendingOrderData | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<PaymentChannel>("bKash");
  const [transactionId, setTransactionId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [appOpenNotice, setAppOpenNotice] = useState("");

  const defaultNumber = "01611657757";
  const channelNumbers: Record<PaymentChannel, string> = {
    bKash: settings.bkashNumber?.trim() || defaultNumber,
    Nagad: settings.nagadNumber?.trim() || defaultNumber,
    Rocket: (settings as any).rocketNumber?.trim() || defaultNumber,
  };

  const activeNumber = channelNumbers[selectedChannel] || defaultNumber;

  // Load pending order data on mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CHECKOUT_PENDING_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setPendingData(parsed);
        if (parsed.phone) {
          setSenderNumber(parsed.phone);
        }
      } else {
        // Fallback: check saved address and cart items
        let phoneFromAddr = "";
        let addrObj: any = null;
        try {
          const savedAddr = localStorage.getItem("mex_tanim_saved_address");
          if (savedAddr) {
            addrObj = JSON.parse(savedAddr);
            if (addrObj.phone) {
              phoneFromAddr = addrObj.phone;
              setSenderNumber(addrObj.phone);
            }
          }
        } catch {}

        if (cart && cart.length > 0) {
          const isOutside = addrObj?.division && addrObj.division !== "Dhaka";
          const dCharge = isOutside ? 120 : 60;
          setPendingData({
            name: addrObj?.name || "Customer",
            phone: phoneFromAddr,
            division: addrObj?.division || "Dhaka",
            district: addrObj?.district || "Dhaka",
            upazila: addrObj?.upazila || "Dhaka City",
            area: addrObj?.area || "House #1, Road #1",
            checkoutItems: cart.map((item) => ({
              id: item.product.id,
              name: item.product.name,
              nameBn: item.product.nameBn,
              price: item.product.price,
              image: item.product.image,
              quantity: item.quantity,
            })),
            itemTotal: subtotal,
            deliveryCharge: dCharge,
            totalPayable: subtotal + dCharge,
          });
        }
      }
    } catch (err) {
      console.warn("Session read notice:", err);
    }
  }, [cart, subtotal]);

  const handleCopyNumber = () => {
    try {
      navigator.clipboard.writeText(activeNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const getAppUri = (channel: PaymentChannel) => {
    if (typeof window === "undefined") {
      return channel === "bKash"
        ? "intent://#Intent;scheme=bkash;package=com.bKash.customerapp;end;"
        : channel === "Nagad"
        ? "intent://#Intent;scheme=nagad;package=com.konasl.nagad;end;"
        : "intent://#Intent;scheme=rocket;package=com.dbbl.mbs.apps.main;end;";
    }

    const ua = navigator.userAgent || "";
    const isIOS = /iphone|ipad|ipod/i.test(ua);
    const isAndroid = /android/i.test(ua);

    if (isIOS) {
      if (channel === "bKash") return "bkash://";
      if (channel === "Nagad") return "nagad://";
      return "rocket://";
    }

    if (isAndroid) {
      if (channel === "bKash") {
        return "intent://#Intent;scheme=bkash;package=com.bKash.customerapp;end;";
      }
      if (channel === "Nagad") {
        return "intent://#Intent;scheme=nagad;package=com.konasl.nagad;end;";
      }
      return "intent://#Intent;scheme=rocket;package=com.dbbl.mbs.apps.main;end;";
    }

    return "#";
  };

  const handleAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    handleCopyNumber();
    if (typeof window === "undefined") return;

    const ua = navigator.userAgent || "";
    const isIOS = /iphone|ipad|ipod/i.test(ua);
    const isAndroid = /android/i.test(ua);

    if (!isAndroid && !isIOS) {
      // Desktop / PC Browser
      e.preventDefault();
      setAppOpenNotice(
        language === "bn"
          ? `পেমেন্ট নম্বর (${activeNumber}) কপি করা হয়েছে! আপনার মোবাইলের ${selectedChannel} অ্যাপে গিয়ে পেমেন্ট করুন।`
          : `Number copied (${activeNumber})! Please pay from your mobile ${selectedChannel} app.`
      );
      setTimeout(() => setAppOpenNotice(""), 6000);
      return;
    }

    // Mobile (Android / iOS)
    setAppOpenNotice(
      language === "bn"
        ? `${selectedChannel} অ্যাপ ওপেন হচ্ছে... নম্বর (${activeNumber}) কপি হয়েছে!`
        : `Opening ${selectedChannel} App... Copied ${activeNumber}!`
    );
    setTimeout(() => setAppOpenNotice(""), 5000);

    const uri = getAppUri(selectedChannel);

    // Explicitly navigate to ensure the intent is launched
    try {
      if (uri && uri !== "#") {
        window.location.href = uri;
      }
    } catch (err) {
      console.warn("App launch intent notice:", err);
    }
  };

  const deliveryCharge = pendingData?.deliveryCharge ?? 120;
  const itemTotal = pendingData?.itemTotal ?? 0;
  const totalAmount = pendingData?.totalPayable ?? (itemTotal + deliveryCharge);

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanTrx = transactionId.trim().toUpperCase();
    if (!cleanTrx || cleanTrx.length < 5) {
      setErrorMsg(
        language === "bn"
          ? "অনুগ্রহ করে ফিরতি SMS থেকে সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন।"
          : "Please enter a valid Transaction ID (TrxID) received from SMS."
      );
      return;
    }

    const cleanPhone = senderNumber.trim().replace(/[^0-9]/g, "");
    if (cleanPhone.length < 11) {
      setErrorMsg(
        language === "bn"
          ? "অনুগ্রহ করে ১১ ডিজিটের সঠিক মোবাইল নম্বর লিখুন যা থেকে টাকা পাঠিয়েছেন।"
          : "Please enter the 11-digit mobile number used to send the payment."
      );
      return;
    }

    if (!pendingData || pendingData.checkoutItems.length === 0) {
      setErrorMsg(
        language === "bn"
          ? "অর্ডারের তথ্য পাওয়া যায়নি। অনুগ্রহ করে আবার চেকআউট পেজ থেকে চেষ্টা করুন।"
          : "Order data missing. Please return to checkout."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const generatedOrderNum = `MT-${Math.floor(100000 + Math.random() * 900000)}`;
      const nowIso = new Date().toISOString();
      const orderId = `ORD-${Date.now()}`;

      const adminOrderObj = {
        id: orderId,
        orderNumber: `#${generatedOrderNum}`,
        customerName: pendingData.name.trim(),
        customerEmail: "",
        customerPhone: pendingData.phone.trim(),
        shippingAddress: {
          street: `${pendingData.area.trim()} (${pendingData.upazila})`,
          city: pendingData.upazila,
          district: `${pendingData.district}, ${pendingData.division}`,
          postalCode: "1200",
        },
        items: pendingData.checkoutItems.map((item) => ({
          productId: item.id,
          title: language === "bn" ? item.nameBn || item.name : item.name,
          quantity: item.quantity,
          unitPrice: item.price,
          image: item.image,
        })),
        subtotal: pendingData.itemTotal,
        deliveryCharge: pendingData.deliveryCharge,
        totalAmount: pendingData.totalPayable,
        status: "Pending",
        paymentMethod: `${selectedChannel} (Advance Delivery Charge)`,
        paymentStatus: "Advance Paid",
        transactionId: cleanTrx,
        paymentChannel: selectedChannel,
        senderNumber: cleanPhone,
        advancePaid: pendingData.deliveryCharge,
        dueAmount: pendingData.itemTotal,
        verificationStatus: "Pending",
        notes: pendingData.orderNotes?.trim() || undefined,
        createdAt: nowIso,
        statusHistory: [
          {
            status: "Order Placed",
            timestamp: nowIso,
            note: `Advance delivery charge paid via ${selectedChannel} (TrxID: ${cleanTrx}, Sender: ${cleanPhone}). Remaining due on delivery: ৳${pendingData.itemTotal}`,
          },
        ],
      };

      // Save to localStorage for instant Admin Sync
      try {
        const existingOrdersRaw = localStorage.getItem(ADMIN_ORDERS_KEY);
        const existingOrders = existingOrdersRaw ? JSON.parse(existingOrdersRaw) : [];
        const updatedOrders = [adminOrderObj, ...existingOrders];
        localStorage.setItem(ADMIN_ORDERS_KEY, JSON.stringify(updatedOrders));
      } catch (err) {
        console.warn("LocalStorage order notice:", err);
      }

      // Cross-tab sync via BroadcastChannel
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        try {
          const bc = new BroadcastChannel("mex_tanim_store_sync");
          bc.postMessage({ type: "ORDER_PLACED", orderId });
          bc.close();
        } catch {}
      }

      // Save to Supabase public.orders
      if (supabase) {
        try {
          const { error: dbErr } = await supabase.from("orders").insert({
            id: orderId,
            order_number: adminOrderObj.orderNumber,
            customer_name: adminOrderObj.customerName,
            customer_email: null,
            phone: adminOrderObj.customerPhone,
            product_name: pendingData.checkoutItems
              .map((i) => `${i.name} (x${i.quantity})`)
              .join(", "),
            address: `${pendingData.area.trim()}, ${pendingData.upazila}, ${pendingData.district}, ${pendingData.division}`,
            shipping_address: adminOrderObj.shippingAddress,
            delivery_area: pendingData.division,
            delivery_charge: pendingData.deliveryCharge,
            items: adminOrderObj.items,
            total_amount: pendingData.totalPayable,
            payment_method: adminOrderObj.paymentMethod,
            payment_status: "Advance Paid",
            transaction_id: cleanTrx,
            payment_channel: selectedChannel,
            sender_number: cleanPhone,
            advance_paid: pendingData.deliveryCharge,
            due_amount: pendingData.itemTotal,
            verification_status: "Pending",
            status: "Pending",
            created_at: nowIso,
          });

          if (dbErr) {
            console.error("Supabase order insert error:", dbErr);
          }
        } catch (err) {
          console.warn("Supabase insert notice:", err);
        }
      }

      // Clear pending checkout from sessionStorage & clear Cart
      try {
        sessionStorage.removeItem(CHECKOUT_PENDING_KEY);
        sessionStorage.setItem("mex_completed_order", JSON.stringify(adminOrderObj));
      } catch {}

      clearCart();

      // Navigate to order confirmation success page
      router.push(`/checkout/success?orderId=${orderId}`);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to place order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <div>
        <Header
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory="all"
          onSelectCategory={(cat) => router.push(`/?cat=${cat}`)}
        />

        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {/* Step Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-center space-x-2 sm:space-x-4 text-xs font-bold text-slate-500">
              <Link
                href="/checkout"
                className="flex items-center space-x-1.5 text-emerald-600 hover:text-emerald-700 transition"
              >
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[11px] font-black">
                  ✓
                </span>
                <span>{language === "bn" ? "ডেলিভারি ঠিকানা" : "Shipping"}</span>
              </Link>

              <span className="text-slate-300">──►</span>

              <div className="flex items-center space-x-1.5 text-orange-600">
                <span className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-[11px] font-black shadow-md shadow-orange-500/30">
                  2
                </span>
                <span className="font-extrabold">
                  {language === "bn" ? "অগ্রিম ডেলিভারি চার্জ" : "Advance Payment"}
                </span>
              </div>

              <span className="text-slate-300">──►</span>

              <div className="flex items-center space-x-1.5 text-slate-400">
                <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-[11px]">
                  3
                </span>
                <span>{language === "bn" ? "কনফার্মেশন" : "Confirmation"}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Left Column: Payment Channel & Input Form */}
            <div className="md:col-span-7 space-y-5">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-xs space-y-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full border border-orange-200/60">
                      {language === "bn" ? "ধাপ ২: পেমেন্ট মেথড" : "Step 2: Payment"}
                    </span>
                    <Link
                      href="/checkout"
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{language === "bn" ? "ঠিকানা পরিবর্তন" : "Edit Address"}</span>
                    </Link>
                  </div>

                  <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-2">
                    {language === "bn"
                      ? "অগ্রিম ডেলিভারি চার্জ পরিশোধ করুন"
                      : "Pay Advance Delivery Fee"}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    {language === "bn"
                      ? "পণ্য পাঠানো নিশ্চিত করতে শুধু ডেলিভারি চার্জ অগ্রিম দিন। বাকি টাকা পণ্য হাতে পেয়ে ক্যাশে দিবেন।"
                      : "Pay the advance shipping charge to confirm dispatch. Remaining balance is Cash on Delivery."}
                  </p>
                </div>

                {/* 3 Payment Channel Selector Cards */}
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-slate-700 block">
                    {language === "bn" ? "পেমেন্ট মাধ্যম বেছে নিন:" : "Select Payment Method:"}
                  </label>
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                    {/* bKash */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChannel("bKash");
                        setErrorMsg("");
                      }}
                      className={`p-3 sm:p-3.5 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer relative ${
                        selectedChannel === "bKash"
                          ? "border-[#E2136E] bg-pink-50/60 shadow-md shadow-pink-500/10 scale-[1.02]"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      {selectedChannel === "bKash" && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#E2136E] text-white flex items-center justify-center text-[10px] font-bold">
                          ✓
                        </span>
                      )}
                      {BKASH_LOGO}
                      <span className="font-black text-xs text-slate-900">bKash</span>
                    </button>

                    {/* Nagad */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChannel("Nagad");
                        setErrorMsg("");
                      }}
                      className={`p-3 sm:p-3.5 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer relative ${
                        selectedChannel === "Nagad"
                          ? "border-[#F7941D] bg-amber-50/60 shadow-md shadow-amber-500/10 scale-[1.02]"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      {selectedChannel === "Nagad" && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#F7941D] text-white flex items-center justify-center text-[10px] font-bold">
                          ✓
                        </span>
                      )}
                      {NAGAD_LOGO}
                      <span className="font-black text-xs text-slate-900">Nagad</span>
                    </button>

                    {/* Rocket */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChannel("Rocket");
                        setErrorMsg("");
                      }}
                      className={`p-3 sm:p-3.5 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer relative ${
                        selectedChannel === "Rocket"
                          ? "border-[#8C3494] bg-purple-50/60 shadow-md shadow-purple-500/10 scale-[1.02]"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      {selectedChannel === "Rocket" && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#8C3494] text-white flex items-center justify-center text-[10px] font-bold">
                          ✓
                        </span>
                      )}
                      {ROCKET_LOGO}
                      <span className="font-black text-xs text-slate-900">Rocket</span>
                    </button>
                  </div>
                </div>

                {/* Account Number & Deep Link Card */}
                <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-lg shadow-slate-950/20">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      {selectedChannel} Personal / Merchant No.
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      {language === "bn" ? "অফিসিয়াল নম্বর" : "Official Account"}
                    </span>
                  </div>

                  {/* Number & Copy Row */}
                  <div className="flex items-center justify-between gap-3 bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">
                        {language === "bn" ? "পেমেন্ট নম্বর:" : "Payment Number:"}
                      </span>
                      <span className="font-mono font-black text-lg sm:text-xl tracking-wider text-amber-400">
                        {activeNumber}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5 border border-slate-700 active:scale-95 cursor-pointer shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">
                            {language === "bn" ? "কপি হয়েছে!" : "Copied!"}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{language === "bn" ? "কপি করুন" : "Copy"}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Direct App Launch Button */}
                  <div className="space-y-2 pt-1">
                    <a
                      href={getAppUri(selectedChannel)}
                      onClick={handleAppClick}
                      className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition flex items-center justify-center gap-2 border border-white/15 cursor-pointer active:scale-95 text-center select-none"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-orange-400" />
                      <span>
                        {language === "bn"
                          ? `সরাসরি ${selectedChannel} অ্যাপ ওপেন করুন`
                          : `Open ${selectedChannel} App Directly`}
                      </span>
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </a>

                    {appOpenNotice && (
                      <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{appOpenNotice}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-0.5">
                      <span>{language === "bn" ? "অথবা ডায়াল করুন:" : "Or dial:"}</span>
                      <a
                        href={
                          selectedChannel === "bKash"
                            ? "tel:*247%23"
                            : selectedChannel === "Nagad"
                            ? "tel:*167%23"
                            : "tel:*322%23"
                        }
                        className="font-mono font-bold text-amber-400 hover:text-amber-300 underline"
                      >
                        {selectedChannel === "bKash" ? "*247#" : selectedChannel === "Nagad" ? "*167#" : "*322#"}
                      </a>
                    </div>
                  </div>
                </div>

                {/* Instructions Steps */}
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 text-xs space-y-2 text-slate-800">
                  <h4 className="font-extrabold text-amber-900 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-amber-600" />
                    <span>{language === "bn" ? "পেমেন্ট করার নিয়ম:" : "Payment Instructions:"}</span>
                  </h4>
                  <ol className="list-decimal list-inside space-y-1 text-slate-700 text-[11px] leading-relaxed pl-1 font-medium">
                    <li>
                      {language === "bn"
                        ? `আপনার ${selectedChannel} অ্যাপে যান অথবা ডায়াল কোড ব্যবহার করুন।`
                        : `Open your ${selectedChannel} App or dial USSD code.`}
                    </li>
                    <li>
                      {language === "bn"
                        ? `Send Money / Payment অপশন থেকে উপরের নম্বরে ঠিক ৳${deliveryCharge} পরিশোধ করুন।`
                        : `Send exactly ৳${deliveryCharge} to the number above via Send Money / Payment.`}
                    </li>
                    <li>
                      {language === "bn"
                        ? "পেমেন্ট সম্পন্ন হলে মেসেজ থেকে TrxID কপি করে নিচের বক্সে দিন।"
                        : "Copy the Transaction ID (TrxID) from the confirmation SMS and paste it below."}
                    </li>
                  </ol>
                </div>

                {/* Form Inputs: TrxID & Sender Number */}
                <form onSubmit={handleConfirmOrder} className="space-y-4 pt-1">
                  {errorMsg && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700 flex items-center gap-2 animate-in fade-in">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-800 flex items-center justify-between">
                      <span>
                        {language === "bn"
                          ? "ট্রানজেকশন আইডি (TrxID) *"
                          : "Transaction ID (TrxID) *"}
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        e.g. BKA8762LK
                      </span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        selectedChannel === "bKash"
                          ? "e.g. BKA718912"
                          : selectedChannel === "Nagad"
                          ? "e.g. 72KA9182"
                          : "e.g. RCK198234"
                      }
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 focus:border-orange-500 focus:bg-white rounded-xl text-sm font-mono font-black text-slate-900 tracking-wider outline-none transition uppercase"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-800 flex items-center justify-between">
                      <span>
                        {language === "bn"
                          ? `টাকা প্রেরক ${selectedChannel} নম্বর *`
                          : `Sender ${selectedChannel} Mobile Number *`}
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        ১১ ডিজিট
                      </span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="01XXXXXXXXX"
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 focus:border-orange-500 focus:bg-white rounded-xl text-sm font-mono font-bold text-slate-900 outline-none transition"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 px-6 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white rounded-2xl font-black text-sm shadow-xl shadow-orange-600/25 transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                        <span>
                          {language === "bn"
                            ? `অর্ডার নিশ্চিত করুন (বাকি ৳${itemTotal} ক্যাশ)`
                            : `Confirm Order (Cash Due ৳${itemTotal})`}
                        </span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Right Column: Order Summary & Reassurance */}
            <div className="md:col-span-5 space-y-5 sticky top-28">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-black text-slate-900 text-sm">
                    {language === "bn" ? "অর্ডারের সারসংক্ষেপ" : "Order Summary"}
                  </h3>
                  {pendingData && (
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {pendingData.name} • {pendingData.phone}
                    </p>
                  )}
                </div>

                {/* Items */}
                {pendingData && pendingData.checkoutItems.length > 0 && (
                  <div className="max-h-48 overflow-y-auto space-y-2.5 divide-y divide-slate-100 pr-1 scrollbar-thin">
                    {pendingData.checkoutItems.map((item) => (
                      <div key={item.id} className="pt-2.5 first:pt-0 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2 min-w-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <h5 className="font-bold text-slate-900 truncate max-w-[130px]">
                              {item.name}
                            </h5>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ৳{item.price} × {item.quantity}
                            </span>
                          </div>
                        </div>
                        <span className="font-bold font-mono text-slate-900">
                          ৳{item.price * item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pricing Split */}
                <div className="border-t border-slate-100 pt-3 space-y-2.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>{language === "bn" ? "পণ্যের মোট মূল্য" : "Items Subtotal"}</span>
                    <span className="font-bold text-slate-900 font-mono">৳{itemTotal}</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>{language === "bn" ? "ডেলিভারি চার্জ" : "Delivery Charge"}</span>
                    <span className="font-bold text-slate-900 font-mono">৳{deliveryCharge}</span>
                  </div>

                  {/* Highlighted Advance Delivery Charge */}
                  <div className="bg-orange-50 border border-orange-200/80 rounded-xl p-3 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-black text-orange-950 block">
                        {language === "bn" ? "এখন প্রদেয় (অগ্রিম চার্জ)" : "Pay Now (Advance Fee)"}
                      </span>
                      <span className="text-[10px] text-orange-700">
                        {language === "bn" ? "বিকাশ / নগদ / রকেট" : "Via bKash / Nagad / Rocket"}
                      </span>
                    </div>
                    <span className="text-lg font-black font-mono text-orange-600">
                      ৳{deliveryCharge}
                    </span>
                  </div>

                  {/* Cash Due on Delivery */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800 block">
                        {language === "bn"
                          ? "ডেলিভারির সময় প্রদেয় বাকি টাকা"
                          : "Cash Due on Delivery"}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {language === "bn"
                          ? "(পণ্য হাতে পেয়ে দেখে দিবেন)"
                          : "(Pay to courier upon delivery)"}
                      </span>
                    </div>
                    <span className="text-base font-black font-mono text-slate-900">
                      ৳{itemTotal}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-2 flex justify-between items-baseline">
                    <span className="text-xs font-extrabold text-slate-600">
                      {language === "bn" ? "সর্বমোট মূল্য" : "Total Order Value"}
                    </span>
                    <span className="text-base font-black text-slate-900 font-mono">
                      ৳{totalAmount}
                    </span>
                  </div>
                </div>

                {/* Trust Badges */}
                <div className="pt-2 border-t border-slate-100 space-y-2 text-[11px] text-slate-500 font-medium">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{language === "bn" ? "১০০% নিরাপদ ও নির্ভরযোগ্য ডেলিভারি" : "100% Secure & Reliable"}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Truck className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span>{language === "bn" ? "সারা বাংলাদেশে দ্রুততম হোম ডেলিভারি" : "Fast Nationwide Delivery"}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <PhoneCall className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span>{language === "bn" ? "যেকোনো সহায়তায় হেল্পলাইন: 01611657757" : "Helpline: 01611657757"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <Footer />
      <FloatingChat />
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PaymentPageContent />
    </Suspense>
  );
}
