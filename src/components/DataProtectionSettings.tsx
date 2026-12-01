import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Unlock, RotateCcw, Eye, EyeOff, History } from 'lucide-react';

interface DeletedRecordRow {
  id: number;
  table_name: string;
  record_id: string;
  deleted_by_username: string;
  deleted_by_role: string;
  record_snapshot: string;
  deleted_at: string;
}

export function DataProtectionSettings({
  fetchWithAuth,
  currentUser,
  lang,
}: {
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>;
  currentUser: any;
  lang: string;
}) {
  const [lockEnabled, setLockEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [deletedRecords, setDeletedRecords] = useState<DeletedRecordRow[]>([]);
  const [showArchive, setShowArchive] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showToggleConfirm, setShowToggleConfirm] = useState(false);
  const [targetLockValue, setTargetLockValue] = useState<boolean>(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isBn = lang === 'bn';
  const canManage = currentUser?.role === 'admin' || currentUser?.role === 'shop_owner';

  const loadProtectionStatus = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth('/api/delete-protection/status');
      if (res.ok) {
        const data = await res.json();
        setLockEnabled(data.lockEnabled !== false);
      }
      if (canManage) {
        const auditRes = await fetchWithAuth('/api/deleted-records');
        if (auditRes.ok) {
          setDeletedRecords(await auditRes.json());
        }
      }
    } catch (err) {
      console.error('Failed to load delete protection status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProtectionStatus();
  }, []);

  const handleRequestToggle = () => {
    setTargetLockValue(!lockEnabled);
    setPasswordInput('');
    setStatusMsg(null);
    setShowToggleConfirm(true);
  };

  const handleConfirmToggle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      setStatusMsg({
        type: 'err',
        text: isBn ? 'পাসওয়ার্ড লিখুন।' : 'Please enter your password.',
      });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetchWithAuth('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'delete_password_lock',
          value: targetLockValue ? 'true' : 'false',
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setLockEnabled(targetLockValue);
        setShowToggleConfirm(false);
        setPasswordInput('');
        setStatusMsg({
          type: 'ok',
          text: targetLockValue
            ? (isBn ? 'ডাটা ডিলিট পাসওয়ার্ড লক চালু করা হয়েছে।' : 'Password lock for deletions enabled.')
            : (isBn ? 'পাসওয়ার্ড লক বন্ধ করা হয়েছে (তবুও অনুমতি কনফার্মেশন ও আর্কাইভ চালু থাকবে)।' : 'Password lock disabled (confirmation modal and archive remain active).'),
        });
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to update setting' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Error updating setting' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestoreRecord = async (id: number) => {
    try {
      const res = await fetchWithAuth(`/api/deleted-records/${id}/restore`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg({
          type: 'ok',
          text: isBn ? 'তথ্যটি সফলভাবে পুনরুদ্ধার (Restore) করা হয়েছে!' : 'Record restored successfully!',
        });
        loadProtectionStatus();
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'Restore failed' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Restore error' });
    }
  };

  if (loading) {
    return <div className="text-xs text-slate-400 py-3">{isBn ? 'লোড হচ্ছে...' : 'Loading...'}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">
              {isBn
                ? 'স্থায়ী ডাটা সুরক্ষা ও অনুমতি লক সক্রিয় রয়েছে'
                : 'Permanent Data Protection & Permission Lock Active'}
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {isBn
                ? 'মালিক বা অ্যাডমিনের অনুমতি ছাড়া কোন লেনদেন, কাস্টমার, ইনভেন্টরি বা ব্যাকআপ ডাটা মুছা যাবে না। স্টাফ বা ম্যানেজার কোন তথ্য মুছতে পারবেন না এবং অ্যাপ/এপিকে আপডেট হলেও পুরোনো সকল ডাটা সম্পূর্ণ অক্ষুণ্ণ থাকবে।'
                : 'No transaction, customer, inventory, or backup record can be deleted without explicit Owner/Admin permission. App/APK updates automatically apply without touching stored data.'}
            </p>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl text-xs font-bold border ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
              : 'bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {canManage && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {lockEnabled ? (
                <Lock className="w-4 h-4 text-emerald-600" />
              ) : (
                <Unlock className="w-4 h-4 text-amber-600" />
              )}
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-white">
                  {isBn ? 'ডাটা মুছতে পাসওয়ার্ড বাধ্যতামূলক করুন' : 'Require Password to Delete Data'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lockEnabled
                    ? (isBn ? 'চালু আছে: ডাটা মুছতে মালিকের পাসওয়ার্ড লাগবে' : 'Enabled: Password required before any deletion')
                    : (isBn ? 'বন্ধ আছে: শুধুমাত্র কনফার্মেশন পপ-আপ লাগবে' : 'Disabled: Only confirmation modal required')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestToggle}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                lockEnabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
              }`}
            >
              {lockEnabled ? (isBn ? 'লক চালু (Active)' : 'Locked (ON)') : (isBn ? 'লক বন্ধ (OFF)' : 'Unlocked (OFF)')}
            </button>
          </div>

          {showToggleConfirm && (
            <form onSubmit={handleConfirmToggle} className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {targetLockValue
                  ? (isBn ? 'লক চালু করতে আপনার পাসওয়ার্ড দিন:' : 'Enter password to enable delete lock:')
                  : (isBn ? 'লক বন্ধ করতে আপনার অ্যাকাউন্ট পাসওয়ার্ড দিন:' : 'Enter password to disable delete lock:')}
              </p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={isBn ? 'পাসওয়ার্ড...' : 'Password...'}
                    className="w-full pl-3 pr-9 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isBn ? 'নিশ্চিত করুন' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowToggleConfirm(false)}
                  className="px-3 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {canManage && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              setShowArchive(!showArchive);
              if (!showArchive) loadProtectionStatus();
            }}
            className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600" />
              {isBn ? 'ডিলিট আর্কাইভ ও পুনরুদ্ধার (Deleted Records Archive)' : 'Deleted Records Archive & Restore'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px]">
              {deletedRecords.length}
            </span>
          </button>

          {showArchive && (
            <div className="max-h-64 overflow-y-auto space-y-2 p-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              {deletedRecords.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-4">
                  {isBn ? 'এখনো কোন তথ্য মুছা হয়নি।' : 'No records have been deleted.'}
                </p>
              ) : (
                deletedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 dark:text-white truncate">
                        {rec.table_name} (#{rec.record_id})
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        By {rec.deleted_by_username} • {new Date(rec.deleted_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreRecord(rec.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold flex items-center gap-1 flex-shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {isBn ? 'ফিরিয়ে আনুন' : 'Restore'}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
