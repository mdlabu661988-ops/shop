import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Wifi, 
  WifiOff, 
  RefreshCcw, 
  Database, 
  X, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  ShieldCheck, 
  AlertCircle,
  HardDrive
} from 'lucide-react';
import { OfflineAction, clearOfflineQueue, removeOfflineAction } from '../registerServiceWorker';

interface OfflineModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  offlineQueue: OfflineAction[];
  onSync: () => Promise<void>;
  isSyncing: boolean;
  lang: string;
}

export function OfflineModal({
  isOpen,
  onClose,
  isOnline,
  offlineQueue,
  onSync,
  isSyncing,
  lang,
}: OfflineModalProps) {
  const [clearing, setClearing] = useState(false);
  const [cacheClearSuccess, setCacheClearSuccess] = useState(false);

  if (!isOpen) return null;

  const isBn = lang === 'bn';

  const handleClearCache = async () => {
    setClearing(true);
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(key => caches.delete(key)));
        setCacheClearSuccess(true);
        setTimeout(() => setCacheClearSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Error clearing caches:', err);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${isOnline ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400' : 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'}`}>
              {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {isBn ? 'Workbox অফলাইন ও ক্যাশ স্ট্যাটাস' : 'Workbox Offline & Cache Status'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {isOnline ? (isBn ? 'অনলাইন সংযোগ সচল' : 'Online Connection Active') : (isBn ? 'অফলাইন মোড সচল (ক্যাশ ডাটা)' : 'Offline Mode Active (Cached Data)')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-slate-700 dark:text-slate-300 text-xs leading-relaxed">
          {/* Status Banner */}
          <div className={`p-4 rounded-xl border flex items-start gap-3 ${
            isOnline 
              ? 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/50' 
              : 'bg-amber-50/80 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/50'
          }`}>
            {isOnline ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="font-bold text-slate-900 dark:text-white text-xs">
                {isOnline
                  ? (isBn ? 'Workbox সার্ভিস ওয়ার্কার সক্রিয়' : 'Workbox Service Worker Active')
                  : (isBn ? 'ইন্টারনেট সংযোগ বিচ্ছিন্ন (Offline)' : 'Internet Disconnected (Offline)')}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {isOnline
                  ? (isBn ? 'সকল স্ট্যাটিক ফাইল ও API রেসপন্স স্বয়ংক্রিয়ভাবে ক্যাশ করা হচ্ছে। ইন্টারনেট চলে গেলেও আপনার শপ চালু থাকবে।' : 'Static assets and key API responses are cached via Workbox. If internet drops, shop operations continue seamlessly.')
                  : (isBn ? 'ক্যাশ থেকে আপনার শপের ডাটা প্রদর্শিত হচ্ছে। নতুন কার্যক্রমগুলো অফলাইন কিউতে জমা থাকবে এবং ইন্টারনেট ফিরলে সিঙ্ক হবে।' : 'Shop data is being served from local cache. New actions are stored in offline queue and will sync when internet returns.')}
              </p>
            </div>
          </div>

          {/* Cached Modules Grid */}
          <div className="space-y-2">
            <h4 className="font-black text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              {isBn ? 'অফলাইনে ক্যাশকৃত মডিউলসমূহ' : 'Cached Offline Modules'}
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {[
                { name: isBn ? 'ড্যাশবোর্ড ও ব্যালেন্স' : 'Dashboard & Balances' },
                { name: isBn ? 'এমএফএস ও রিচার্জ হিসেব' : 'MFS & Recharge Records' },
                { name: isBn ? 'কাস্টমার ও বাকির খাতা' : 'Customers & Due Book' },
                { name: isBn ? 'ইনভেন্টরি ও প্রোডাক্ট' : 'Inventory & Products' },
                { name: isBn ? 'দৈনিক রিপোর্ট ও হিস্ট্রি' : 'History & Daily Reports' },
                { name: isBn ? 'দোকানের সেটিংস' : 'Shop Settings & Profile' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                  <span className="truncate">{item.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Offline Queue Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                {isBn ? 'পেন্ডিং অফলাইন কিউ' : 'Pending Offline Queue'}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">
                  {offlineQueue.length}
                </span>
              </h4>
              {offlineQueue.length > 0 && isOnline && (
                <button
                  onClick={onSync}
                  disabled={isSyncing}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCcw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isBn ? 'এখনই সিঙ্ক করুন' : 'Sync Now'}
                </button>
              )}
            </div>

            {offlineQueue.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 dark:text-slate-500 font-medium">
                {isBn ? 'কোনো পেন্ডিং অফলাইন অপারেশন নেই (সব আপ-টু-ডেট)' : 'No pending offline operations (All up-to-date)'}
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {offlineQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700"
                  >
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </p>
                    </div>
                    <button
                      onClick={() => removeOfflineAction(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                      title="Remove from queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Storage & Service Worker Details */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                Workbox Engine
              </span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">v7.0.0 (Workbox-SW)</span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Strategy
              </span>
              <span className="font-bold text-slate-800 dark:text-slate-200">NetworkFirst + StaleWhileRevalidate</span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 flex items-center justify-between gap-3">
          <button
            onClick={handleClearCache}
            disabled={clearing}
            className="px-3 py-2 text-xs font-bold text-slate-600 hover:text-amber-700 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            {clearing
              ? 'Refreshing...'
              : cacheClearSuccess
                ? (isBn ? 'ক্যাশ রিফ্রেশ হয়েছে (ডাটা নিরাপদ)' : 'Cache Refreshed (Data Safe)')
                : (isBn ? 'অ্যাপ ক্যাশ রিফ্রেশ (ডাটা অপরিবর্তিত)' : 'Refresh App Cache (Data Safe)')}
          </button>
          
          <div className="flex items-center gap-2">
            {offlineQueue.length > 0 && isOnline && (
              <button
                onClick={onSync}
                disabled={isSyncing}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCcw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isBn ? 'সব সিঙ্ক করুন' : 'Sync All'}
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {isBn ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
