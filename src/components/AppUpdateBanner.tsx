import React, { useEffect, useState } from 'react';
import { RefreshCcw, ShieldCheck } from 'lucide-react';
import { onAppUpdateApplying } from '../registerServiceWorker';

export function AppUpdateBanner() {
  const [updatingVersion, setUpdatingVersion] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAppUpdateApplying((version) => {
      setUpdatingVersion(version);
    });
    return unsubscribe;
  }, []);

  if (!updatingVersion) return null;

  const isBn = (localStorage.getItem('lang') || 'bn') === 'bn';

  return (
    <div className="fixed bottom-4 right-4 z-[250] max-w-sm bg-emerald-700 text-white px-4 py-3.5 rounded-2xl shadow-2xl border border-emerald-500 flex items-center gap-3">
      <div className="p-2 bg-white/15 rounded-xl flex-shrink-0">
        <RefreshCcw className="w-5 h-5 animate-spin" />
      </div>
      <div className="text-xs leading-snug space-y-0.5">
        <p className="font-black flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
          {isBn ? 'নতুন আপডেট পাওয়া গেছে!' : 'New Update Detected!'}
        </p>
        <p className="text-emerald-100 font-medium">
          {isBn
            ? 'পুরোনো সকল ডাটা সম্পূর্ণ অক্ষুণ্ণ রেখে অ্যাপ স্বয়ংক্রিয়ভাবে আপডেট হচ্ছে...'
            : 'Updating Web APK automatically while keeping all your data intact...'}
        </p>
      </div>
    </div>
  );
}
