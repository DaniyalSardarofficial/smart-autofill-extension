import { useState, useEffect } from 'react';
import { Sparkles, Trash2, Settings, ArrowLeft, Eye, Check, AlertCircle, CheckCircle, Lock, ShieldCheck, KeyRound } from 'lucide-react';
import { AutofillMatch, ScannedField } from '../types';
import { getUserProfile, getFieldDefinitions } from '../storage/db';
import { matchScannedFields } from '../content/detector';
import { isSetup, isUnlocked, setupPassword, unlock, resetEverything } from '../storage/crypto';
import { t } from '../utils/i18n';

type ViewType = 'loading' | 'setup' | 'locked' | 'main' | 'preview';

export default function Popup() {
  const [view, setView] = useState<ViewType>('loading');
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<AutofillMatch[]>([]);
  const [selectedMatches, setSelectedMatches] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isExtensionContext, setIsExtensionContext] = useState(true);
  const [profileName, setProfileName] = useState('Default Profile');

  // Auth state
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    setIsExtensionContext(typeof chrome !== 'undefined' && !!chrome.tabs);
    try {
      const setup = await isSetup();
      if (!setup) {
        setView('setup');
        return;
      }
      const unlocked = await isUnlocked();
      if (!unlocked) {
        setView('locked');
        return;
      }
      // Already unlocked — load profile name
      try {
        const p = await getUserProfile();
        if (p.profileName) setProfileName(p.profileName);
      } catch { /* ignore — data load may fail gracefully */ }
      setView('main');
    } catch {
      setView('setup');
    }
  };

  const handleSetup = async () => {
    setAuthError('');
    if (password.length < 4) {
      setAuthError('Password must be at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      await setupPassword(password);
      setPassword('');
      setConfirmPassword('');
      try {
        const p = await getUserProfile();
        if (p.profileName) setProfileName(p.profileName);
      } catch { /* ignore */ }
      setView('main');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUnlock = async () => {
    setAuthError('');
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }
    setAuthLoading(true);
    try {
      await unlock(password);
      setPassword('');
      try {
        const p = await getUserProfile();
        if (p.profileName) setProfileName(p.profileName);
      } catch { /* ignore */ }
      setView('main');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Unlock failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleReset = async () => {
    const confirmed = window.confirm(
      '⚠️ DANGER: This will permanently delete ALL your saved profiles, custom fields, and encrypted data.\n\nThis action CANNOT be undone.\n\nContinue?'
    );
    if (!confirmed) return;
    try {
      await resetEverything();
      setPassword('');
      setConfirmPassword('');
      setAuthError('');
      setView('setup');
    } catch {
      setAuthError('Reset failed. Please try again.');
    }
  };

  const getActiveTab = async (): Promise<chrome.tabs.Tab | null> => {
    if (typeof chrome === 'undefined' || !chrome.tabs) return null;
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0] || null);
      });
    });
  };

  // Robust message sender: tries sendMessage first, then injects content script and retries.
  const sendMessageToTab = async (tabId: number, msg: unknown): Promise<Record<string, unknown>> => {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, msg, (response) => {
        if (chrome.runtime.lastError) {
          // Content script not injected yet — inject it programmatically then retry
          chrome.scripting.executeScript(
            { target: { tabId }, files: ['content.js'] },
            () => {
              if (chrome.runtime.lastError) {
                resolve({ success: false, error: chrome.runtime.lastError.message });
                return;
              }
              // Small delay for script to initialise, then retry
              setTimeout(() => {
                chrome.tabs.sendMessage(tabId, msg, (retryResponse) => {
                  if (chrome.runtime.lastError) {
                    resolve({ success: false, error: chrome.runtime.lastError.message });
                  } else {
                    resolve(retryResponse);
                  }
                });
              }, 150);
            }
          );
        } else {
          resolve(response);
        }
      });
    });
  };

  const showToast = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleScanMatches = async () => {
    setLoading(true);
    setMessage(null);
    const tab = await getActiveTab();

    if (!tab || !tab.id) {
      // Sandbox/development mock fallback
      setTimeout(() => {
        const mockMatches: AutofillMatch[] = [
          { fieldKey: 'fullName', valuePath: 'personal.fullName', value: 'Demo User', elementSelector: '[data-autofill-id="af-1"]', elementName: 'Full Name', foundByFeature: 'Label (Exact)', score: 99 },
          { fieldKey: 'email', valuePath: 'personal.email', value: 'demo@example.com', elementSelector: '[data-autofill-id="af-2"]', elementName: 'Email Address', foundByFeature: 'ID/Name (Exact)', score: 99 },
          { fieldKey: 'phone', valuePath: 'personal.phone', value: '+1-555-000-1234', elementSelector: '[data-autofill-id="af-3"]', elementName: 'Phone Number', foundByFeature: 'Placeholder (Partial)', score: 90 },
        ];
        setMatches(mockMatches);
        const initialSelected: Record<string, boolean> = {};
        mockMatches.forEach(m => { initialSelected[m.elementSelector] = !!m.value; });
        setSelectedMatches(initialSelected);
        setLoading(false);
        setView('preview');
      }, 600);
      return;
    }

    // Step 1: Ask content script to scan DOM (no storage access in content script)
    const scanResponse = await sendMessageToTab(tab.id, { action: 'SCAN_DOM' }) as {
      success: boolean; fields?: ScannedField[]; error?: string;
    };

    if (!scanResponse?.success) {
      setLoading(false);
      showToast('error', scanResponse?.error || 'Failed to scan page fields.');
      return;
    }

    // Step 2: Match in trusted popup context (decryption happens here)
    let found: AutofillMatch[] = [];
    try {
      const [profile, definitions] = await Promise.all([
        getUserProfile(),
        getFieldDefinitions(),
      ]);
      found = matchScannedFields(scanResponse.fields || [], definitions, profile);
    } catch (err: unknown) {
      setLoading(false);
      showToast('error', err instanceof Error ? err.message : 'Failed to load profile.');
      return;
    }

    setLoading(false);
    setMatches(found);
    const initialSelected: Record<string, boolean> = {};
    found.forEach((m) => { initialSelected[m.elementSelector] = !!m.value; });
    setSelectedMatches(initialSelected);
    if (found.length === 0) {
      showToast('error', 'No matchable form fields found on this page.');
    } else {
      setView('preview');
    }
  };

  const handleFillAllDirectly = async () => {
    setLoading(true);
    setMessage(null);
    const tab = await getActiveTab();

    if (!tab || !tab.id) {
      setTimeout(() => {
        setLoading(false);
        showToast('success', 'Form autofilled! (Mock environment)');
      }, 500);
      return;
    }

    // Step 1: Scan DOM
    const scanResponse = await sendMessageToTab(tab.id, { action: 'SCAN_DOM' }) as {
      success: boolean; fields?: ScannedField[]; error?: string;
    };
    if (!scanResponse?.success) {
      setLoading(false);
      showToast('error', scanResponse?.error || 'Failed to scan page. Refresh and try again.');
      return;
    }

    // Step 2: Match in trusted popup context
    let validMatches: AutofillMatch[];
    try {
      const [profile, definitions] = await Promise.all([
        getUserProfile(),
        getFieldDefinitions(),
      ]);
      validMatches = matchScannedFields(scanResponse.fields || [], definitions, profile)
        .filter((m) => !!m.value);
    } catch (err: unknown) {
      setLoading(false);
      showToast('error', err instanceof Error ? err.message : 'Failed to load profile.');
      return;
    }

    if (validMatches.length === 0) {
      setLoading(false);
      showToast('error', 'No fields found with profile values to fill.');
      return;
    }

    // Step 3: Fill
    const fillResponse = await sendMessageToTab(tab.id, { action: 'FILL_FORM', matches: validMatches }) as {
      success: boolean; count?: number; error?: string;
    };
    setLoading(false);
    if (fillResponse?.success) {
      showToast('success', `Autofilled ${fillResponse.count} fields successfully!`);
    } else {
      showToast('error', fillResponse?.error || 'Autofill failed.');
    }
  };

  const handleConfirmFill = async () => {
    setLoading(true);
    const tab = await getActiveTab();
    const matchesToFill = matches.filter(m => selectedMatches[m.elementSelector] && !!m.value);

    if (matchesToFill.length === 0) {
      setLoading(false);
      showToast('error', 'No fields selected to fill.');
      return;
    }

    if (!tab || !tab.id) {
      setTimeout(() => {
        setLoading(false);
        setView('main');
        showToast('success', `Filled ${matchesToFill.length} fields! (Mock environment)`);
      }, 500);
      return;
    }

    const response = await sendMessageToTab(tab.id, { action: 'FILL_FORM', matches: matchesToFill });
    setLoading(false);
    if (response && response.success) {
      setView('main');
      showToast('success', `Filled ${response.count} fields successfully!`);
    } else {
      showToast('error', (response?.error as string) || 'Autofill failed.');
    }
  };

  const handleClearForm = async () => {
    setLoading(true);
    setMessage(null);
    const tab = await getActiveTab();

    if (!tab || !tab.id) {
      setTimeout(() => {
        setLoading(false);
        showToast('success', 'Form cleared! (Mock environment)');
      }, 500);
      return;
    }

    const response = await sendMessageToTab(tab.id, { action: 'CLEAR_FORM' });
    setLoading(false);
    if (response && response.success) {
      showToast('success', `Cleared ${response.count} matching fields.`);
    } else {
      showToast('error', (response?.error as string) || 'Failed to clear form.');
    }
  };

  const handleOpenSettings = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open('settings.html', '_blank');
    }
  };

  const toggleSelectAll = () => {
    const allSelected = matches.every(m => !m.value || selectedMatches[m.elementSelector]);
    const nextState: Record<string, boolean> = {};
    matches.forEach(m => {
      nextState[m.elementSelector] = m.value ? !allSelected : false;
    });
    setSelectedMatches(nextState);
  };

  const toggleMatchSelection = (selector: string) => {
    setSelectedMatches(prev => ({
      ...prev,
      [selector]: !prev[selector]
    }));
  };

  const getConfidenceBadgeColor = (score: number) => {
    if (score >= 95) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (score >= 80) return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
    return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  };

  // ─── Loading Screen ───────────────────────────────────────────────────────
  if (view === 'loading') {
    return (
      <div className="w-[400px] bg-slate-950 p-10 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-[10px] text-slate-500 font-medium tracking-wider">Loading…</p>
        </div>
      </div>
    );
  }

  // ─── Setup Screen (First-Time Password Creation) ──────────────────────────
  if (view === 'setup') {
    return (
      <div className="w-[400px] bg-slate-950 p-5 border border-slate-800/80 rounded-xl overflow-hidden relative">
        <div className="absolute top-[-50px] right-[-50px] w-[150px] h-[150px] bg-indigo-600/10 rounded-full blur-[40px] pointer-events-none" />
        <div className="absolute bottom-[-50px] left-[-50px] w-[150px] h-[150px] bg-brand-500/10 rounded-full blur-[40px] pointer-events-none" />

        <div className="space-y-4 relative z-10">
          <div className="text-center pb-3 border-b border-slate-900">
            <div className="mx-auto w-10 h-10 bg-gradient-to-tr from-brand-600 to-indigo-500 rounded-xl flex items-center justify-center mb-3 glow-indigo">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-sm font-bold tracking-wide bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
              {t('setupTitle', 'Set Up Smart Autofill')}
            </h1>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
              {t('setupDesc', 'Create a master password to encrypt your data locally. This password never leaves your device.')}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">{t('masterPassword', 'Master Password')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && document.getElementById('confirm-pw')?.focus()}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition"
                placeholder={t('minChars', 'Minimum 4 characters')}
                autoFocus
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">{t('confirmPassword', 'Confirm Password')}</label>
              <input
                id="confirm-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSetup()}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition"
                placeholder={t('reEnterPassword', 'Re-enter password')}
              />
            </div>

            {authError && (
              <div className="p-2 rounded-lg bg-rose-950/90 border border-rose-800 text-[10px] text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              onClick={handleSetup}
              disabled={authLoading}
              className="w-full py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:from-brand-900 disabled:to-indigo-950 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition duration-200 shadow-md glow-indigo disabled:cursor-not-allowed"
            >
              <KeyRound className="w-4 h-4" />
              {authLoading ? t('settingUp', 'Setting up…') : t('setMasterPassword', 'Set Master Password')}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-900 text-[10px] text-slate-600 flex justify-between">
            <span>{t('encryptionInfo', 'AES-256-GCM + PBKDF2')}</span>
            <span>{t('localOnly', '100% Local Encryption')}</span>
          </div>
        </div>
      </div>
    );
  }

  // ─── Locked Screen (Unlock with Password) ─────────────────────────────────
  if (view === 'locked') {
    return (
      <div className="w-[400px] bg-slate-950 p-5 border border-slate-800/80 rounded-xl overflow-hidden relative">
        <div className="absolute top-[-50px] right-[-50px] w-[150px] h-[150px] bg-indigo-600/10 rounded-full blur-[40px] pointer-events-none" />
        <div className="absolute bottom-[-50px] left-[-50px] w-[150px] h-[150px] bg-brand-500/10 rounded-full blur-[40px] pointer-events-none" />

        <div className="space-y-4 relative z-10">
          <div className="text-center pb-3 border-b border-slate-900">
            <div className="mx-auto w-10 h-10 bg-gradient-to-tr from-slate-800 to-slate-700 rounded-xl flex items-center justify-center mb-3 border border-slate-700">
              <Lock className="w-5 h-5 text-slate-400" />
            </div>
            <h1 className="text-sm font-bold tracking-wide text-slate-200">
              {t('unlockTitle', 'Smart Autofill Locked')}
            </h1>
            <p className="text-[10px] text-slate-500 mt-1">
              {t('unlockDesc', 'Enter your master password to unlock.')}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setAuthError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition"
                placeholder={t('masterPassword', 'Master Password')}
                autoFocus
              />
            </div>

            {authError && (
              <div className="p-2 rounded-lg bg-rose-950/90 border border-rose-800 text-[10px] text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              onClick={handleUnlock}
              disabled={authLoading}
              className="w-full py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:from-brand-900 disabled:to-indigo-950 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition duration-200 shadow-md glow-indigo disabled:cursor-not-allowed"
            >
              <Lock className="w-4 h-4" />
              {authLoading ? t('unlocking', 'Unlocking…') : t('unlock', 'Unlock')}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-900">
            <button
              onClick={handleReset}
              className="w-full text-[10px] text-slate-600 hover:text-rose-400 transition py-1 text-center"
            >
              {t('forgotPassword', 'Forgot password? Reset all data →')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Main & Preview Views (existing functionality) ────────────────────────
  return (
    <div className="w-[400px] bg-slate-950 p-4 border border-slate-800/80 rounded-xl overflow-hidden relative shadow-2xl">
      {/* Decorative Glow elements */}
      <div className="absolute top-[-50px] right-[-50px] w-[150px] h-[150px] bg-indigo-600/10 rounded-full blur-[40px] pointer-events-none" />
      <div className="absolute bottom-[-50px] left-[-50px] w-[150px] h-[150px] bg-brand-500/10 rounded-full blur-[40px] pointer-events-none" />

      {message && (
        <div className={`absolute top-2 left-4 right-4 z-50 p-2.5 rounded-lg border flex items-center gap-2 text-xs shadow-lg animate-in slide-in-from-top duration-200 ${
          message.type === 'success' 
            ? 'bg-emerald-950/90 text-emerald-200 border-emerald-800' 
            : 'bg-rose-950/90 text-rose-200 border-rose-800'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {view === 'main' ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-900">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-gradient-to-tr from-brand-600 to-indigo-500 rounded-lg text-white font-bold glow-indigo">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm font-semibold tracking-wide bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
                  {t('smartAutofill', 'Smart Autofill')}
                </h1>
                <p className="text-[10px] text-slate-500 font-medium">{t('profile', 'Profile')}: <span className="text-indigo-400 font-semibold">{profileName}</span></p>
              </div>
            </div>
            
            <button 
              onClick={handleOpenSettings}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg border border-slate-800/50 hover:border-slate-700 transition duration-150"
              title={t('openSettings', 'Open Settings')}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {!isExtensionContext && (
            <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t('mockSandbox', 'Running in mock browser development sandbox.')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 pt-1">
            <button
              onClick={handleFillAllDirectly}
              disabled={loading}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:from-brand-900 disabled:to-indigo-950 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition duration-200 shadow-md glow-indigo disabled:cursor-not-allowed group"
            >
              <Sparkles className="w-4 h-4 group-hover:animate-pulse" />
              {loading ? t('processing', 'Processing...') : t('fillCurrentPage', 'Fill Current Page')}
            </button>

            <button
              onClick={handleScanMatches}
              disabled={loading}
              className="w-full py-2 px-4 bg-slate-900 hover:bg-slate-850 text-slate-200 rounded-lg text-xs font-medium border border-slate-800 hover:border-slate-750 flex items-center justify-center gap-2 transition duration-150"
            >
              <Eye className="w-4 h-4 text-slate-400" />
              {t('previewMatches', 'Preview Matches')}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleClearForm}
                disabled={loading}
                className="w-full py-2 px-3 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-rose-400 rounded-lg text-xs font-medium border border-slate-900 hover:border-rose-950/40 flex items-center justify-center gap-1.5 transition duration-150"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clearForm', 'Clear Form')}
              </button>

              <button
                onClick={handleOpenSettings}
                className="w-full py-2 px-3 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-indigo-400 rounded-lg text-xs font-medium border border-slate-900 hover:border-indigo-950/40 flex items-center justify-center gap-1.5 transition duration-150"
              >
                <Settings className="w-3.5 h-3.5" />
                {t('settings', 'Settings')}
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-900 text-[10px] text-slate-600 flex justify-between">
            <span>{t('localEncrypted', 'Local Encrypted Storage')}</span>
            <span>{t('noCloudSync', 'No Cloud Sync')}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-900">
            <button 
              onClick={() => setView('main')}
              className="p-1 hover:bg-slate-900 text-slate-400 hover:text-white rounded transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex-1">
              <h2 className="text-xs font-semibold text-white">{t('previewMatches', 'Preview Matches')}</h2>
              <p className="text-[10px] text-slate-500">{t('approveFields', 'Approve fields before injecting')}</p>
            </div>
            <button
              onClick={toggleSelectAll}
              className="text-[10px] text-brand-400 hover:text-brand-300 font-semibold"
            >
              {matches.every(m => !m.value || selectedMatches[m.elementSelector]) ? t('deselectAll', 'Deselect All') : t('selectAll', 'Select All')}
            </button>
          </div>

          <div className="max-h-[260px] overflow-y-auto pr-0.5 space-y-1.5">
            {matches.map((match) => {
              const hasVal = !!match.value;
              const isChecked = selectedMatches[match.elementSelector] || false;
              
              return (
                <div 
                  key={match.elementSelector} 
                  onClick={() => hasVal && toggleMatchSelection(match.elementSelector)}
                  className={`p-2 rounded-lg border flex items-start gap-2.5 transition duration-150 cursor-pointer ${
                    !hasVal 
                      ? 'bg-slate-950/40 border-slate-950 opacity-40 cursor-not-allowed'
                      : isChecked 
                        ? 'bg-brand-950/30 border-brand-800/40' 
                        : 'bg-slate-900/40 border-slate-900 hover:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={!hasVal}
                    onChange={(e) => {
                      e.stopPropagation();
                      toggleMatchSelection(match.elementSelector);
                    }}
                    className="mt-1 h-3.5 w-3.5 rounded border-slate-800 bg-slate-950 text-brand-600 focus:ring-brand-600 focus:ring-offset-0 focus:ring-1 cursor-pointer disabled:cursor-not-allowed"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-200 truncate">
                        {match.elementName}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium border shrink-0 ${getConfidenceBadgeColor(match.score)}`}>
                        {match.score}% Match
                      </span>
                    </div>
                    
                    <p className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">
                      {hasVal ? match.value : <span className="italic text-slate-600">{t('profileFieldEmpty', '(profile field empty)')}</span>}
                    </p>
                    
                    <span className="text-[8px] text-indigo-500 font-medium">
                      {t('matchedBy', 'Matched by')} {match.foundByFeature}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-900">
            <button
              onClick={() => setView('main')}
              className="py-1.5 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-900 rounded-lg text-xs font-semibold transition duration-150"
            >
              {t('back', 'Back')}
            </button>
            <button
              onClick={handleConfirmFill}
              disabled={loading || matches.filter(m => selectedMatches[m.elementSelector]).length === 0}
              className="py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition duration-150 glow-indigo disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-brand-600"
            >
              <Check className="w-3.5 h-3.5" />
              {t('confirmFill', 'Confirm & Fill')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
