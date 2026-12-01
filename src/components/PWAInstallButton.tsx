import React, { useState } from 'react';
import { Download, CheckCircle2, Monitor } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../translations';

interface PWAInstallButtonProps {
  lang: Language;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang, className = '' }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [downloading, setDownloading] = useState(false);

  const isBn = lang === 'bn';

  const handleDownloadClick = () => {
    setDownloading(true);
    setTimeout(() => setDownloading(false), 1800);
  };

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      <a
        href="/api/download-apk"
        download="Shop-Management-System.apk"
        onClick={handleDownloadClick}
        className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-lg shadow-emerald-200/70 transition-all cursor-pointer active:scale-[0.98]"
      >
        <Download className={`w-4 h-4 ${downloading ? 'animate-bounce' : ''}`} />
        <span>
          {downloading
            ? (isBn ? 'ডাউনলোড হচ্ছে...' : 'Downloading APK...')
            : (isBn ? 'ডাউনলোড মোবাইল অ্যাপ (APK)' : 'Download Mobile App (APK)')}
        </span>
      </a>

      {isInstalled ? (
        <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold">
          <CheckCircle2 className="w-4 h-4" />
          <span>{isBn ? 'পিসিতে ইনস্টল করা আছে' : 'Installed on PC'}</span>
        </div>
      ) : isInstallable ? (
        <button
          type="button"
          onClick={() => {
            void install();
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition-all cursor-pointer active:scale-[0.98]"
        >
          <Monitor className="w-4 h-4" />
          <span>{isBn ? 'পিসি অ্যাপ ইনস্টল করুন' : 'Install PC App'}</span>
        </button>
      ) : null}
    </div>
  );
};
