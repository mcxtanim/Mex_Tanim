"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ShoppingBag,
  Navigation,
  CreditCard,
  Truck,
  Phone,
  MapPin,
  Clock,
  Check,
} from "lucide-react";
import { Header } from "@/features/shared/Header";
import { Footer } from "@/features/shared/Footer";
import { FloatingChat } from "@/features/shared/FloatingChat";
import { useLanguage } from "@/features/shared/LanguageContext";

function SuccessPageContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const { language } = useLanguage();
  const [order, setOrder] = useState<any | null>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("mex_completed_order");
      if (stored) {
        setOrder(JSON.parse(stored));
      } else {
        const rawOrders = localStorage.getItem("mex_tanim_admin_orders");
        if (rawOrders) {
          const list = JSON.parse(rawOrders);
          const found = list.find((o: any) => o.id === orderId);
          if (found) setOrder(found);
        }
      }
    } catch (e) {
      console.warn("Read completed order error:", e);
    }
  }, [orderId]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <div>
        <Header
          searchQuery=""
          setSearchQuery={() => {}}
          selectedCategory="all"
          onSelectCategory={() => {}}
        />

        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-sm text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
            {/* Animated Success Badge */}
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner animate-bounce">
              <CheckCircle2 className="w-12 h-12" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-4 py-1 rounded-full text-xs font-black bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 font-mono">
                {order?.orderNumber || (orderId ? `#${orderId}` : "#MT-ORDER")}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                {language === "bn"
                  ? "অর্ডার সফলভাবে গ্রহণ করা হয়েছে!"
                  : "Order Placed Successfully!"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                {language === "bn"
                  ? "ধন্যবাদ! আপনার অগ্রিম ডেলিভারি চার্জ পেমেন্ট তথ্য সংরক্ষণ করা হয়েছে। খুব শীঘ্রই আমাদের সাপোর্ট টিম কল করে পার্সেল পাঠানোর তথ্য নিশ্চিত করবে।"
                  : "Thank you! Your advance payment details have been recorded. Our team will verify and dispatch your order shortly."}
              </p>
            </div>

            {/* Order Receipt Card */}
            {order && (
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 text-left text-xs space-y-3">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-semibold">
                    {language === "bn" ? "গ্রাহকের নাম" : "Customer Name"}
                  </span>
                  <span className="font-extrabold text-slate-900">{order.customerName}</span>
                </div>

                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-semibold">
                    {language === "bn" ? "মোবাইল নম্বর" : "Phone Number"}
                  </span>
                  <span className="font-extrabold text-slate-900 font-mono">{order.customerPhone}</span>
                </div>

                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-semibold">
                    {language === "bn" ? "ডেলিভারি ঠিকানা" : "Delivery Address"}
                  </span>
                  <span className="font-extrabold text-slate-900 text-right max-w-xs">
                    {order.shippingAddress?.street}, {order.shippingAddress?.district}
                  </span>
                </div>

                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-semibold">
                    {language === "bn" ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                  </span>
                  <span className="font-extrabold text-slate-900 flex items-center space-x-1">
                    <span>{order.paymentMethod}</span>
                  </span>
                </div>

                {order.transactionId && (
                  <div className="flex justify-between border-b border-slate-200 pb-2 bg-amber-50/60 -mx-3 px-3 py-1.5 rounded-lg border border-amber-200/60">
                    <span className="text-amber-900 font-bold">
                      {language === "bn" ? "ট্রানজেকশন আইডি (TrxID)" : "Transaction ID"}
                    </span>
                    <span className="font-mono font-black text-amber-900 bg-white px-2 py-0.5 rounded border border-amber-300 text-[11px]">
                      {order.transactionId}
                    </span>
                  </div>
                )}

                {order.senderNumber && (
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500 font-semibold">
                      {language === "bn" ? "টাকা প্রেরক নম্বর" : "Sender Phone"}
                    </span>
                    <span className="font-mono font-bold text-slate-900">{order.senderNumber}</span>
                  </div>
                )}

                {order.advancePaid > 0 && (
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-emerald-700 font-bold">
                      {language === "bn" ? "অগ্রিম ডেলিভারি চার্জ পরিশোধিত" : "Advance Paid"}
                    </span>
                    <span className="font-black text-emerald-700 font-mono">
                      ৳{order.advancePaid}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-baseline pt-1">
                  <div>
                    <span className="font-black text-slate-800 text-sm block">
                      {language === "bn"
                        ? "ডেলিভারির সময় প্রদেয় বাকি ক্যাশ"
                        : "Due Cash on Delivery"}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {language === "bn"
                        ? "(পণ্য হাতে পেয়ে ডেলিভারিম্যানকে দিবেন)"
                        : "(Pay to courier upon delivery)"}
                    </span>
                  </div>
                  <span className="text-xl font-black text-orange-600 font-mono">
                    ৳{order.dueAmount !== undefined ? order.dueAmount : order.totalAmount}
                  </span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/orders"
                className="flex-1 py-3.5 px-6 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs shadow-lg transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Navigation className="w-4 h-4 text-orange-400" />
                <span>{language === "bn" ? "আমার অর্ডার ট্র্যাক করুন" : "Track My Order"}</span>
              </Link>

              <Link
                href="/"
                className="flex-1 py-3.5 px-6 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-bold text-xs shadow-lg shadow-orange-500/25 transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{language === "bn" ? "আরও কেনাকাটা করুন" : "Continue Shopping"}</span>
              </Link>
            </div>
          </div>
        </main>
      </div>

      <Footer />
      <FloatingChat />
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <SuccessPageContent />
    </Suspense>
  );
}
