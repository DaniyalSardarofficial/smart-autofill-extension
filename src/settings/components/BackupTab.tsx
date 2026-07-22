import React, { useState } from 'react';
import { Download, Upload, KeyRound, Info, AlertCircle } from 'lucide-react';
import { FieldDefinitions, UserProfile } from '../../types';
import { EncryptedBackup, encryptBackup, decryptBackup } from '../../storage/crypto';

interface BackupTabProps {
  profile: UserProfile;
  definitions: FieldDefinitions;
  oldPw: string;
  setOldPw: (val: string) => void;
  newPw: string;
  setNewPw: (val: string) => void;
  confirmNewPw: string;
  setConfirmNewPw: (val: string) => void;
  onChangePassword: () => void;
  onResetToDefaults: () => void;
  onAuthReset: () => void;
  onImportComplete: (profile: UserProfile, definitions: FieldDefinitions) => void;
  showNotification: (type: 'success' | 'error', text: string) => void;
}

export default function BackupTab({
  profile,
  definitions,
  oldPw,
  setOldPw,
  newPw,
  setNewPw,
  confirmNewPw,
  setConfirmNewPw,
  onChangePassword,
  onResetToDefaults,
  onAuthReset,
  onImportComplete,
  showNotification
}: BackupTabProps) {
  // Export states
  const [exportPassword, setExportPassword] = useState('');
  const [exportError, setExportError] = useState('');

  // Import states
  const [importPassword, setImportPassword] = useState('');
  const [isEncryptedImport, setIsEncryptedImport] = useState(false);
  const [pendingImportData, setPendingImportData] = useState<EncryptedBackup | null>(null);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportError('');
    if (exportPassword.length < 4) {
      setExportError('Export password must be at least 4 characters.');
      return;
    }

    try {
      const backupRaw = {
        userProfile: profile,
        fieldDefinitions: definitions,
        exportedAt: new Date().toISOString()
      };

      const encrypted = await encryptBackup(backupRaw, exportPassword);
      
      const blob = new Blob([JSON.stringify(encrypted, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smart_autofill_backup_encrypted_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportPassword('');
      showNotification('success', 'Encrypted backup downloaded successfully!');
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : 'Encryption failed.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.encrypted && parsed.ciphertext) {
          setIsEncryptedImport(true);
          setPendingImportData(parsed as EncryptedBackup);
        } else if (parsed.userProfile && parsed.fieldDefinitions) {
          // Plaintext import (legacy support)
          if (window.confirm('⚠️ WARNING: This backup is unencrypted (plaintext). Importing plaintext backups is supported for legacy files but less secure.\n\nOverwrite current settings?')) {
            onImportComplete(parsed.userProfile, parsed.fieldDefinitions);
            showNotification('success', 'Legacy configuration imported successfully!');
          }
        } else {
          showNotification('error', 'Invalid file structure. Missing required backup elements.');
        }
      } catch (err: unknown) {
        showNotification('error', `Failed to parse file: ${err instanceof Error ? err.message : 'Invalid file'}`);
      }
    };
    reader.readAsText(file);
  };

  const handleDecryptImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingImportData || !importPassword) return;

    try {
      const decrypted = await decryptBackup<{
        userProfile: UserProfile;
        fieldDefinitions: FieldDefinitions;
      }>(pendingImportData, importPassword);

      if (decrypted.userProfile && decrypted.fieldDefinitions) {
        onImportComplete(decrypted.userProfile, decrypted.fieldDefinitions);
        showNotification('success', 'Encrypted backup successfully decrypted and imported!');
        setPendingImportData(null);
        setIsEncryptedImport(false);
        setImportPassword('');
      } else {
        showNotification('error', 'Decrypted payload is corrupt or invalid.');
      }
    } catch (err: unknown) {
      showNotification('error', 'Decryption failed. Incorrect password.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-100">Backup & JSON Configuration</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">Export your settings as encrypted JSON files or restore previous backups securely.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export Backup */}
        <div className="p-4 bg-slate-900/40 border border-slate-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-indigo-400 flex items-center gap-2">
            <Download className="w-4 h-4" /> Secure Encrypted Export
          </h3>
          <p className="text-xs text-slate-400">Encrypt your profiles and configuration with a custom password before saving to disk.</p>
          
          <form onSubmit={handleExport} className="space-y-3">
            <div>
              <label className="block text-[9px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Export Password</label>
              <input
                type="password"
                value={exportPassword}
                onChange={(e) => { setExportPassword(e.target.value); setExportError(''); }}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                placeholder="Set password for this backup"
              />
            </div>
            {exportError && (
              <div className="text-[10px] text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> {exportError}
              </div>
            )}
            <button
              type="submit"
              disabled={!exportPassword}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900/40 disabled:text-slate-500 text-white rounded-lg text-xs font-semibold shadow glow-indigo transition duration-150 flex items-center justify-center gap-1.5 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              Download Encrypted Backup
            </button>
          </form>
        </div>

        {/* Import Backup */}
        <div className="p-4 bg-slate-900/40 border border-slate-900 rounded-xl space-y-4">
          <h3 className="text-xs font-bold text-cyan-400 flex items-center gap-2">
            <Upload className="w-4 h-4" /> Secure Restore
          </h3>
          <p className="text-xs text-slate-400">Restore your profile details from a previously saved JSON configuration file.</p>
          
          {!isEncryptedImport ? (
            <label className="w-full py-2 bg-slate-850 hover:bg-slate-800 text-slate-200 border border-slate-850 rounded-lg text-xs font-semibold transition duration-150 flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Backup File (.json)
              <input
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          ) : (
            <form onSubmit={handleDecryptImport} className="space-y-3">
              <div className="p-2 bg-cyan-950/40 border border-cyan-900/50 rounded-lg text-[10px] text-cyan-300 flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>Selected file is encrypted. Enter password to decrypt:</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={importPassword}
                  onChange={(e) => setImportPassword(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                  placeholder="Enter decryption password"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!importPassword}
                  className="px-4 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-900/45 disabled:text-slate-500 text-white rounded-lg text-xs font-semibold transition duration-150"
                >
                  Import
                </button>
              </div>
              <button
                type="button"
                onClick={() => { setIsEncryptedImport(false); setPendingImportData(null); }}
                className="text-[10px] text-slate-500 hover:text-slate-300 transition"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Password Management */}
      <div className="pt-4 border-t border-slate-900 space-y-4">
        <h3 className="text-xs font-bold text-slate-300 flex items-center gap-2"><KeyRound className="w-4 h-4 text-indigo-400" /> Master Password</h3>
        <div className="p-4 bg-slate-900/40 border border-slate-900 rounded-xl space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Current Password</label>
              <input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition" placeholder="Current" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">New Password</label>
              <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition" placeholder="New (min 4)" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Confirm New</label>
              <input type="password" value={confirmNewPw} onChange={(e) => setConfirmNewPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onChangePassword()} className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition" placeholder="Confirm new" />
            </div>
          </div>
          <button onClick={onChangePassword} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow glow-indigo transition duration-150 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" /> Change Password
          </button>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-900 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-slate-350">Developer Reset Controls</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={onResetToDefaults}
              className="px-3 py-1.5 bg-slate-950 hover:bg-rose-950/20 text-slate-400 hover:text-rose-400 border border-slate-900 hover:border-rose-900/30 rounded-lg text-[10px] font-semibold transition"
            >
              Reset Aliases
            </button>
            <button
              onClick={onAuthReset}
              className="px-3 py-1.5 bg-rose-950/30 hover:bg-rose-950/50 text-rose-400 hover:text-rose-300 border border-rose-900/30 hover:border-rose-800/50 rounded-lg text-[10px] font-semibold transition"
            >
              ⚠ Reset Everything
            </button>
          </div>
        </div>
        <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-lg text-[10px] text-amber-300/80 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed font-normal">All profile and matching details are stored <strong>entirely on your local browser database</strong>. The extension makes zero API requests, collects no cookies, contains no analytics scripts, and operates completely offline. Data is encrypted with AES-256-GCM using a key derived from your master password via PBKDF2.</p>
        </div>
      </div>
    </div>
  );
}
