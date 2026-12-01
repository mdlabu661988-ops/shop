import React, { useState, useEffect } from 'react';
import { ShieldAlert, Lock, Eye, EyeOff, Trash2, X, ShieldCheck } from 'lucide-react';

export interface ProtectedDeleteRequest {
  title: string;
  itemLabel?: string;
  url: string;
  method?: 'DELETE' | 'POST';
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>;
  lang?: string;
}

type Listener = (req: ProtectedDeleteRequest & { resolve: (ok: boolean) => void }) => void;

let activeListener: Listener | null = null;

export function requestProtectedDelete(req: ProtectedDeleteRequest): Promise<boolean> {
  return new Promise((resolve) => {
    if (!activeListener) {
      console.error('DeletePermissionModalHost is not mounted.');
      resolve(false);
      return;
    }
    activeListener({ ...req, resolve });
  });
}

export function DeletePermissionModalHost() {
  const [pending, setPending] = useState<(ProtectedDeleteRequest & { resolve: (ok: boolean) => void }) | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [lockEnabled, setLockEnabled] = useState(true);
  const [checkingLock, setCheckingLock] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handler: Listener = (req) => {
      setPending(req);
      setPassword('');
      setShowPassword(false);
      setError(null);
      setCheckingLock(true);

      req.fetchWithAuth('/api/delete-protection/status')
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setLockEnabled(data.lockEnabled !== false);
          } else {
            setLockEnabled(true);
          }
        })
        .catch(() => {
          setLockEnabled(true);
        })
        .finally(() => {
          setCheckingLock(false);
        });
    };

    activeListener = handler;
    return () => {
      if (activeListener === handler) {
        activeListener = null;
      }
    };
  }, []);

  if (!pending) return null;

  const isBn = (pending.lang || localStorage.getItem('lang') || 'bn') === 'bn';

  let currentUserRole = 'staff';
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      currentUserRole = JSON.parse(rawUser)?.role || 'staff';
    }
  } catch {
    currentUserRole = 'staff';
  }

  const canDelete = currentUserRole === 'admin' || currentUserRole === 'shop_owner';

  const handleClose = () => {
    if (submitting) return;
    pending.resolve(false);
    setPending(null);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDelete) return;

    if (lockEnabled && !password.trim()) {
      setError(isBn ? 'ডাটা মুছতে আপনার অ্যাকাউন্টের পাসওয়ার্ড দিন।' : 'Please enter your account password to authorize deletion.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await pending.fetchWithAuth(pending.url, {
        method: pending.method || 'DELETE',
        headers: {
          'X-Confirm-Delete': 'true',
          ...(password ? { 'X-Delete-Password': password } : {}),
        },
      });

      if (res.ok) {
        pending.resolve(true);
        setPending(null);
      } else {
        let msg = isBn ? 'অনুমতি যাচাই ব্যর্থ হয়েছে।' : 'Authorization failed.';
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch {
          // ignore JSON parse error
        }
        setError(msg);
      }
    } catch (err: any) {
      setError(err?.message || (isBn ? 'নেটওয়ার্ক ত্রুটি হয়েছে।' : 'Network error occurred.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-red-50/70 dark:bg-red-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {isBn ? 'ডাটা মুছার অনুমতি যাচাই' : 'Data Delete Permission Required'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {isBn ? 'মালিকের অনুমতি ছাড়া কোন ডাটা মুছা যাবে না' : 'No data can be deleted without explicit authorization'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/70 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
            <p className="text-sm font-bold text-slate-800 dark:text-white">{pending.title}</p>
            {pending.itemLabel && (
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">{pending.itemLabel}</p>
            )}
          </div>

          {!canDelete ? (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 flex-shrink-0" />
                {isBn ? 'অনুমতি নেই (Access Blocked)' : 'Permission Denied'}
              </p>
              <p>
                {isBn
                  ? 'নিরাপত্তার স্বার্থে শুধুমাত্র শপ মালিক (Shop Owner) বা মূল অ্যাডমিন (Admin) ডাটা মুছার অনুমতি দিতে পারেন।'
                  : 'For data safety, only the Shop Owner or main Admin is permitted to delete records.'}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>
                  {isBn
                    ? 'সুরক্ষা ব্যাকআপ: মুছে ফেলার আগে এই তথ্যের একটি কপি সেটিংসের ডিলিট আর্কাইভে সংরক্ষিত থাকবে।'
                    : 'Safety Backup: A snapshot of this record will be archived in Settings before deletion.'}
                </span>
              </div>

              {checkingLock ? (
                <p className="text-xs text-slate-500 text-center py-2">
                  {isBn ? 'সুরক্ষা সেটিংস যাচাই হচ্ছে...' : 'Checking protection settings...'}
                </p>
              ) : lockEnabled ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isBn ? 'আপনার অ্যাকাউন্ট পাসওয়ার্ড দিন (অনুমতি নিশ্চিতকরণ)' : 'Enter Account Password to Authorize'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoFocus
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isBn ? 'পাসওয়ার্ড লিখুন...' : 'Enter your password...'}
                      className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500 text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-bold text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {isBn ? 'বাতিল করুন' : 'Cancel'}
            </button>
            {canDelete && (
              <button
                type="submit"
                disabled={submitting || checkingLock}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {submitting
                  ? (isBn ? 'যাচাই হচ্ছে...' : 'Verifying...')
                  : (isBn ? 'হ্যাঁ, আমার অনুমতিতে মুছুন' : 'Confirm With My Permission')}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
