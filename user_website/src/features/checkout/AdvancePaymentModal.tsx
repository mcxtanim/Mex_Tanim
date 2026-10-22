"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Smartphone,
  CreditCard,
  CheckCircle2,
} from "lucide-react";

export interface AdvancePaymentData {
  channel: "bKash" | "Nagad" | "Rocket";
  transactionId: string;
  senderNumber: string;
}

interface AdvancePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  deliveryCharge: number;
  dueAmount: number;
  configuredNumbers?: {
    bkash?: string;
    nagad?: string;
    rocket?: string;
  };
  initialPayment?: AdvancePaymentData | null;
  onConfirm: (payment: AdvancePaymentData) => void;
  language?: string;
}

// Crisp official vector icons
const BKASH_ICON = (
  <svg viewBox="0 0 48 48" className="w-6 h-6 shrink-0" fill="none">
    <path
      d="M3.7 20.3L23.4 39.5L43.8 20.3L37.1 27L23.4 20.3L10.4 27L3.7 20.3Z"
      fill="#E2136E"
    />
    <path
      d="M23.4 8.5L34.1 19.2L44.3 9L23.4 8.5Z"
      fill="#D12053"
    />
    <path
      d="M23.4 8.5L12.7 19.2L2.5 9L23.4 8.5Z"
      fill="#E2136E"
    />
  </svg>
);

const NAGAD_ICON = (
  <svg viewBox="0 0 48 48" className="w-6 h-6 shrink-0" fill="none">
    <circle cx="24" cy="24" r="21" fill="#F7941D" />
    <path
      d="M24 8C15.2 8 8 15.2 8 24C8 32.8 15.2 40 24 40C32.8 40 40 32.8 40 24"
      stroke="#ED1C24"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <circle cx="24" cy="24" r="6" fill="#FFFFFF" />
  </svg>
);

const ROCKET_ICON = (
  <svg viewBox="0 0 48 48" className="w-6 h-6 shrink-0" fill="none">
    <circle cx="24" cy="24" r="21" fill="#8C3494" />
    <path
      d="M24 10L31 22L27 23L27 33L21 33L21 23L17 22L24 10Z"
      fill="#FFFFFF"
    />
    <path
      d="M21 34L27 34L24 38L21 34Z"
      fill="#F8A01B"
    />
  </svg>
);

export function AdvancePaymentModal({
  isOpen,
  onClose,
  deliveryCharge,
  dueAmount,
  configuredNumbers,
  initialPayment,
  onConfirm,
  language = "bn",
}: AdvancePaymentModalProps) {
  const [selectedChannel, setSelectedChannel] = useState<"bKash" | "Nagad" | "Rocket">("bKash");
  const [transactionId, setTransactionId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const defaultNumber = "01611657757";
  const channelNumbers: Record<"bKash" | "Nagad" | "Rocket", string> = {
    bKash: configuredNumbers?.bkash?.trim() || defaultNumber,
    Nagad: configuredNumbers?.nagad?.trim() || defaultNumber,
    Rocket: configuredNumbers?.rocket?.trim() || defaultNumber,
  };

  useEffect(() => {
    if (initialPayment) {
      setSelectedChannel(initialPayment.channel);
      setTransactionId(initialPayment.transactionId);
      setSenderNumber(initialPayment.senderNumber);
    }
  }, [initialPayment, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentNumber = channelNumbers[selectedChannel];

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(currentNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenApp = () => {
    const deepLinks: Record<string, string> = {
      bKash: "bkash://",
      Nagad: "nagad://",
      Rocket: "rocket://",
    };
    const targetLink = deepLinks[selectedChannel];
    if (targetLink && typeof window !== "undefined") {
      window.location.href = targetLink;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanTrx = transactionId.trim().toUpperCase();
    const cleanPhone = senderNumber.trim().replace(/[^0-9]/g, "");

    if (!cleanTrx) {
      setErrorMsg(language === "bn" ? "অনুগ্রহ করে Transaction ID (TrxID) লিখুন" : "Please enter the Transaction ID");
      return;
    }

    if (cleanTrx.length < 4) {
      setErrorMsg(language === "bn" ? "সঠিক Transaction ID লিখুন" : "Please enter a valid Transaction ID");
      return;
    }

    if (!cleanPhone || cleanPhone.length < 11) {
      setErrorMsg(language === "bn" ? "অনুগ্রহ করে যে নম্বর থেকে পেমেন্ট করেছেন সেই ১১ ডিজিটের নম্বর দিন" : "Please enter the 11-digit sender mobile number");
      return;
    }

    onConfirm({
      channel: selectedChannel,
      transactionId: cleanTrx,
      senderNumber: cleanPhone,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar with Gradient Accent */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-50 via-white to-orange-50/30">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-orange-500 text-white shadow-xs">
                <CreditCard className="w-4 h-4" />
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                {language === "bn" ? "অগ্রিম ডেলিভারি চার্জ পরিশোধ" : "Advance Delivery Charge Payment"}
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-1">
              {language === "bn"
                ? "অর্ডারটি নিশ্চিত করতে অনুগ্রহ করে অগ্রিম ডেলিভারি চার্জ পরিশোধ করুন"
                : "Please pay the delivery charge in advance to confirm your order"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Amount & Due Banner */}
        <div className="px-5 sm:px-6 pt-4 pb-1">
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-orange-100 uppercase tracking-wider block">
                {language === "bn" ? "প্রদেয় ডেলিভারি চার্জ" : "Payable Delivery Charge"}
              </span>
              <span className="text-2xl font-black font-mono">৳{deliveryCharge}</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-bold text-orange-100 block">
                {language === "bn" ? "পণ্য হাতে পেয়ে প্রদেয় (বাকি)" : "Cash on Delivery Due"}
              </span>
              <span className="text-sm font-extrabold text-white font-mono bg-white/20 px-2.5 py-0.5 rounded-lg inline-block mt-0.5">
                ৳{dueAmount}
              </span>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Method Select Tabs (bKash / Nagad / Rocket) */}
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase text-slate-600 tracking-wider">
              {language === "bn" ? "পেমেন্ট মাধ্যম বেছে নিন" : "Select Payment Method"}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {/* bKash */}
              <button
                type="button"
                onClick={() => {
                  setSelectedChannel("bKash");
                  setErrorMsg("");
                }}
                className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  selectedChannel === "bKash"
                    ? "border-[#E2136E] bg-pink-50/60 shadow-sm scale-102"
                    : "border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300"
                }`}
              >
                {BKASH_ICON}
                <span className={`text-xs font-black ${selectedChannel === "bKash" ? "text-[#E2136E]" : "text-slate-700"}`}>
                  bKash
                </span>
              </button>

              {/* Nagad */}
              <button
                type="button"
                onClick={() => {
                  setSelectedChannel("Nagad");
                  setErrorMsg("");
                }}
                className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  selectedChannel === "Nagad"
                    ? "border-[#F7941D] bg-orange-50/60 shadow-sm scale-102"
                    : "border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300"
                }`}
              >
                {NAGAD_ICON}
                <span className={`text-xs font-black ${selectedChannel === "Nagad" ? "text-[#F7941D]" : "text-slate-700"}`}>
                  Nagad
                </span>
              </button>

              {/* Rocket */}
              <button
                type="button"
                onClick={() => {
                  setSelectedChannel("Rocket");
                  setErrorMsg("");
                }}
                className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  selectedChannel === "Rocket"
                    ? "border-[#8C3494] bg-purple-50/60 shadow-sm scale-102"
                    : "border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300"
                }`}
              >
                {ROCKET_ICON}
                <span className={`text-xs font-black ${selectedChannel === "Rocket" ? "text-[#8C3494]" : "text-slate-700"}`}>
                  Rocket
                </span>
              </button>
            </div>
          </div>

          {/* Number Display & App Deep Link Card */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                  {selectedChannel} {language === "bn" ? "পেমেন্ট নম্বর" : "Payment Number"}
                </span>
                <span className="text-base sm:text-lg font-black font-mono text-slate-900 tracking-wider">
                  {currentNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{language === "bn" ? "কপি হয়েছে!" : "Copied!"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{language === "bn" ? "কপি করুন" : "Copy"}</span>
                  </>
                )}
              </button>
            </div>

            {/* Open Mobile App Trigger */}
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 font-medium">
                {language === "bn"
                  ? "ফোনে সরাসরি অ্যাপে যেতে:"
                  : "To open mobile app directly:"}
              </span>
              <button
                type="button"
                onClick={handleOpenApp}
                className="px-2.5 py-1 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 border border-orange-500/20 text-[11px] font-bold transition flex items-center gap-1 active:scale-95 cursor-pointer shrink-0"
              >
                <Smartphone className="w-3 h-3" />
                <span>{language === "bn" ? `${selectedChannel} অ্যাপ ওপেন করুন` : `Open ${selectedChannel}`}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </button>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed bg-white p-2 rounded-xl border border-slate-200">
              💡 <strong>নির্দেশিকা:</strong> আপনার {selectedChannel} অ্যাপে গিয়ে <strong>Payment / Send Money</strong> অপশন থেকে উপরের নম্বরে ঠিক <strong>৳{deliveryCharge}</strong> টাকা পরিশোধ করুন। পেমেন্ট সম্পন্ন হলে ফিরতি SMS-এর Transaction ID ও আপনার নম্বর নিচে লিখুন।
            </p>
          </div>

          {/* Form Inputs: TrxID and Sender Mobile Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-extrabold text-slate-700 flex items-center justify-between">
                <span>Transaction ID (TrxID) <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. BKA98765LK"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 placeholder:font-sans placeholder:text-slate-400 uppercase focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-extrabold text-slate-700">
                <span>{language === "bn" ? "প্রেরকের নম্বর (Sender Number)" : "Sender Mobile Number"} <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="tel"
                required
                placeholder="01XXXXXXXXX"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              {language === "bn" ? "বাতিল করুন" : "Cancel"}
            </button>
            <button
              type="submit"
              className="flex-2 py-3 px-5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-black shadow-lg shadow-orange-500/25 transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{language === "bn" ? "পেমেন্ট তথ্য নিশ্চিত করুন" : "Confirm Payment Info"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
