import React, { useState, useEffect } from 'react';
import { 
  User, MapPin, GraduationCap, Briefcase, Code, Sliders, Database, 
  Plus, Trash2, Save, CheckCircle, AlertCircle, Sparkles, Lock, ShieldCheck, KeyRound 
} from 'lucide-react';
import {
  isSetup, isUnlocked, setupPassword as setupPw, unlock as unlockExt,
  lock as lockExt, changePassword as changePw, resetEverything,
} from '../storage/crypto';
import { t } from '../utils/i18n';
import { UserProfile, FieldDefinitions, EducationEntry, ExperienceEntry } from '../types';
import { 
  getUserProfile, saveUserProfile, 
  getFieldDefinitions, saveFieldDefinitions, 
  DEFAULT_FIELD_DEFINITIONS,
  DEFAULT_PROFILE,
  getActiveProfileId, setActiveProfileId,
  getProfilesMap,
  createNewProfile, deleteProfile, renameProfile
} from '../storage/db';

// Import refactored tab components
import PersonalInfoTab from './components/PersonalInfoTab';
import AddressDetailsTab from './components/AddressDetailsTab';
import EducationHistoryTab from './components/EducationHistoryTab';
import WorkExperienceTab from './components/WorkExperienceTab';
import SkillsTab from './components/SkillsTab';
import CustomFieldsTab from './components/CustomFieldsTab';
import BackupTab from './components/BackupTab';

type TabType = 'personal' | 'address' | 'education' | 'experience' | 'skills' | 'custom' | 'backup';

export default function Settings() {
  const [activeTab, setActiveTab] = useState<TabType>('personal');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [definitions, setDefinitions] = useState<FieldDefinitions | null>(null);
  const [activeProfileId, setActiveProfileIdState] = useState('default');
  const [profilesMap, setProfilesMap] = useState<Record<string, UserProfile>>({});
  
  // Custom field form inputs
  const [customFieldName, setCustomFieldName] = useState('');
  const [customFieldKey, setCustomFieldKey] = useState('');
  const [customFieldValue, setCustomFieldValue] = useState('');
  const [customFieldAliases, setCustomFieldAliases] = useState('');
  
  // Skill form input
  const [newSkill, setNewSkill] = useState('');
  
  // Auth state
  const [authView, setAuthView] = useState<'loading' | 'setup' | 'locked' | 'ready'>('loading');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Change password state
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');

  // Notification states
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaved, setIsSaved] = useState(true);

  // Check auth state on mount, then load data if unlocked
  useEffect(() => {
    async function checkAuthAndLoad() {
      try {
        const setup = await isSetup();
        if (!setup) { setAuthView('setup'); return; }
        const unlocked = await isUnlocked();
        if (!unlocked) { setAuthView('locked'); return; }
        await loadProfileData();
        setAuthView('ready');
      } catch {
        setAuthView('setup');
      }
    }
    checkAuthAndLoad();
  }, []);

  async function loadProfileData() {
    try {
      const activeId = await getActiveProfileId();
      const map = await getProfilesMap();
      const p = await getUserProfile();
      const d = await getFieldDefinitions();

      setActiveProfileIdState(activeId);
      setProfilesMap(map);
      setProfile(p);
      setDefinitions(d);
    } catch (err) {
      console.error('[SmartAutofill] Failed to load settings:', err);
      setProfile({ ...DEFAULT_PROFILE, profileName: 'Default Profile' });
      setDefinitions(DEFAULT_FIELD_DEFINITIONS);
      setProfilesMap({ default: { ...DEFAULT_PROFILE, profileName: 'Default Profile' } });
    }
  }

  const handleAuthSetup = async () => {
    setAuthError('');
    if (authPassword.length < 4) { setAuthError('Password must be at least 4 characters.'); return; }
    if (authPassword !== authConfirmPassword) { setAuthError('Passwords do not match.'); return; }
    setAuthLoading(true);
    try {
      await setupPw(authPassword);
      setAuthPassword(''); setAuthConfirmPassword('');
      await loadProfileData();
      setAuthView('ready');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally { setAuthLoading(false); }
  };

  const handleAuthUnlock = async () => {
    setAuthError('');
    if (!authPassword) { setAuthError('Please enter your password.'); return; }
    setAuthLoading(true);
    try {
      await unlockExt(authPassword);
      setAuthPassword('');
      await loadProfileData();
      setAuthView('ready');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Unlock failed.');
    } finally { setAuthLoading(false); }
  };

  const handleAuthReset = async () => {
    if (!window.confirm('⚠️ DANGER: This will permanently delete ALL your saved profiles, custom fields, and encrypted data.\n\nThis action CANNOT be undone.\n\nContinue?')) return;
    try {
      await resetEverything();
      setAuthPassword(''); setAuthConfirmPassword(''); setAuthError('');
      setProfile(null); setDefinitions(null);
      setAuthView('setup');
    } catch { setAuthError('Reset failed.'); }
  };

  const handleLockExtension = async () => {
    await lockExt();
    setProfile(null); setDefinitions(null);
    setAuthPassword(''); setAuthView('locked');
  };

  const handleChangePassword = async () => {
    if (!oldPw || !newPw) { showNotification('error', 'Please fill in both password fields.'); return; }
    if (newPw.length < 4) { showNotification('error', 'New password must be at least 4 characters.'); return; }
    if (newPw !== confirmNewPw) { showNotification('error', 'New passwords do not match.'); return; }
    try {
      await changePw(oldPw, newPw);
      setOldPw(''); setNewPw(''); setConfirmNewPw('');
      showNotification('success', 'Master password changed successfully!');
    } catch (err: unknown) {
      showNotification('error', err instanceof Error ? err.message : 'Password change failed.');
    }
  };

  const showNotification = (type: 'success' | 'error', text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 4000);
  };

  // State update helpers (mark page as unsaved)
  const handlePersonalChange = (key: keyof UserProfile['personal'], value: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      personal: {
        ...profile.personal,
        [key]: value
      }
    });
    setIsSaved(false);
  };

  const handleAddressChange = (key: keyof UserProfile['address'], value: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      address: {
        ...profile.address,
        [key]: value
      }
    });
    setIsSaved(false);
  };

  // Education state update handlers
  const handleAddEducation = () => {
    if (!profile) return;
    const newEntry: EducationEntry = {
      id: crypto.randomUUID(),
      institution: '',
      degree: '',
      fieldOfStudy: '',
      startYear: '',
      endYear: '',
      gpa: ''
    };
    setProfile({
      ...profile,
      education: [...profile.education, newEntry]
    });
    setIsSaved(false);
  };

  const handleRemoveEducation = (id: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      education: profile.education.filter(edu => edu.id !== id)
    });
    setIsSaved(false);
  };

  const handleEducationChange = (id: string, field: keyof EducationEntry, value: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      education: profile.education.map(edu => 
        edu.id === id ? { ...edu, [field]: value } : edu
      )
    });
    setIsSaved(false);
  };

  // Experience state update handlers
  const handleAddExperience = () => {
    if (!profile) return;
    const newEntry: ExperienceEntry = {
      id: crypto.randomUUID(),
      company: '',
      title: '',
      location: '',
      startDate: '',
      endDate: '',
      description: ''
    };
    setProfile({
      ...profile,
      experience: [...profile.experience, newEntry]
    });
    setIsSaved(false);
  };

  const handleRemoveExperience = (id: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      experience: profile.experience.filter(exp => exp.id !== id)
    });
    setIsSaved(false);
  };

  const handleExperienceChange = (id: string, field: keyof ExperienceEntry, value: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      experience: profile.experience.map(exp => 
        exp.id === id ? { ...exp, [field]: value } : exp
      )
    });
    setIsSaved(false);
  };

  // Skill state update handlers
  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newSkill.trim()) return;
    const skillToAdd = newSkill.trim();
    if (profile.skills.includes(skillToAdd)) {
      showNotification('error', 'Skill already exists.');
      return;
    }
    setProfile({
      ...profile,
      skills: [...profile.skills, skillToAdd]
    });
    setNewSkill('');
    setIsSaved(false);
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      skills: profile.skills.filter(s => s !== skillToRemove)
    });
    setIsSaved(false);
  };

  // Custom field dynamic update handlers
  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !definitions) return;
    if (!customFieldName.trim() || !customFieldKey.trim()) {
      showNotification('error', 'Name and Key are required.');
      return;
    }
    
    const key = customFieldKey.trim().toLowerCase().replace(/\s+/g, '_');
    const existingKeys = Object.keys(profile.custom);
    if (existingKeys.includes(key)) {
      showNotification('error', 'A custom field with this key already exists.');
      return;
    }

    const aliases = customFieldAliases.split(',')
      .map(s => s.trim().toLowerCase())
      .filter(s => s.length > 0);
      
    // Enforce name as default alias
    if (!aliases.includes(customFieldName.trim().toLowerCase())) {
      aliases.push(customFieldName.trim().toLowerCase());
    }
    if (!aliases.includes(key)) {
      aliases.push(key);
    }

    const fullPath = `custom.${key}`;
    const updatedProfile = {
      ...profile,
      custom: {
        ...profile.custom,
        [key]: customFieldValue
      }
    };

    const updatedDefs = {
      ...definitions,
      [`custom_${key}`]: {
        valuePath: fullPath,
        aliases: aliases
      }
    };

    setProfile(updatedProfile);
    setDefinitions(updatedDefs);
    
    setCustomFieldName('');
    setCustomFieldKey('');
    setCustomFieldValue('');
    setCustomFieldAliases('');
    setIsSaved(false);
    
    // Auto-save this addition
    handleSave(updatedProfile, updatedDefs);
  };

  const handleRemoveCustomField = (key: string) => {
    if (!profile || !definitions) return;
    
    const updatedCustom = { ...profile.custom };
    delete updatedCustom[key];

    const updatedDefs = { ...definitions };
    delete updatedDefs[`custom_${key}`];

    const updatedProfile = {
      ...profile,
      custom: updatedCustom
    };

    setProfile(updatedProfile);
    setDefinitions(updatedDefs);
    setIsSaved(false);

    // Auto-save deletion
    handleSave(updatedProfile, updatedDefs);
  };

  const handleResetToDefaults = () => {
    if (!window.confirm('Are you sure you want to reset all field definition aliases to default? Your custom profile values will be kept, but custom aliases and custom field bindings will be reset.')) {
      return;
    }
    setDefinitions(DEFAULT_FIELD_DEFINITIONS);
    setIsSaved(false);
    showNotification('success', 'Field definitions reset to default settings.');
  };

  // Profile Save / Persistence operations
  const handleSave = async (profileToSave = profile, defsToSave = definitions) => {
    if (!profileToSave || !defsToSave) return;
    
    try {
      await saveUserProfile(profileToSave);
      await saveFieldDefinitions(defsToSave);
      
      // Update maps local state
      const map = await getProfilesMap();
      setProfilesMap(map);
      
      setIsSaved(true);
      showNotification('success', 'Profile and field configurations saved successfully!');
    } catch (err) {
      showNotification('error', 'Failed to save configurations.');
    }
  };

  // Multi-profile switcher actions
  const handleProfileSwitch = async (id: string) => {
    if (!isSaved) {
      if (!window.confirm('You have unsaved changes. Switch profiles anyway? Unsaved progress will be lost.')) {
        return;
      }
    }
    await setActiveProfileId(id);
    await loadProfileData();
    setIsSaved(true);
  };

  const handleCreateProfile = async () => {
    const name = window.prompt('Enter a name for the new profile:');
    if (!name || !name.trim()) return;

    try {
      const newId = await createNewProfile(name.trim());
      await setActiveProfileId(newId);
      await loadProfileData();
      setIsSaved(true);
      showNotification('success', `Profile "${name}" created!`);
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  const handleCloneProfile = async () => {
    if (!profile) return;
    const name = window.prompt(`Enter a name for the cloned profile:`, `${profile.profileName} (Copy)`);
    if (!name || !name.trim()) return;

    try {
      const newId = await createNewProfile(name.trim(), activeProfileId);
      await setActiveProfileId(newId);
      await loadProfileData();
      setIsSaved(true);
      showNotification('success', `Cloned profile as "${name}"`);
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  const handleRenameProfile = async () => {
    const name = window.prompt('Enter new profile name:', profile?.profileName);
    if (!name || !name.trim() || name.trim() === profile?.profileName) return;

    try {
      await renameProfile(activeProfileId, name.trim());
      await loadProfileData();
      showNotification('success', 'Profile renamed.');
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  const handleDeleteProfile = async () => {
    if (Object.keys(profilesMap).length <= 1) return;
    if (!window.confirm(`Are you sure you want to delete profile "${profile?.profileName}"? This action cannot be undone.`)) return;

    try {
      await deleteProfile(activeProfileId);
      const remainingIds = Object.keys(profilesMap).filter(id => id !== activeProfileId);
      await setActiveProfileId(remainingIds[0]);
      await loadProfileData();
      setIsSaved(true);
      showNotification('success', 'Profile deleted.');
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  const handleImportComplete = (importedProfile: UserProfile, importedDefs: FieldDefinitions) => {
    setProfile(importedProfile);
    setDefinitions(importedDefs);
    setIsSaved(false);
  };

  // ─── Auth Screens ─────────────────────────────────────────────────────────
  if (authView === 'loading') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400 font-semibold tracking-wider">{t('settingUp', 'Loading…')}</p>
        </div>
      </div>
    );
  }

  if (authView === 'setup') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center relative">
        <div className="absolute top-[-200px] left-[-200px] w-[600px] h-[600px] bg-indigo-900/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="w-full max-w-md p-8 glass-panel rounded-2xl border border-slate-800 space-y-6">
          <div className="text-center">
            <div className="mx-auto w-14 h-14 bg-gradient-to-tr from-brand-600 to-indigo-500 rounded-2xl flex items-center justify-center mb-4 glow-indigo">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-white via-slate-100 to-indigo-400 bg-clip-text text-transparent">{t('setupTitle', 'Set Up Smart Autofill')}</h1>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{t('setupDesc', 'Create a master password to encrypt all your data locally. This password never leaves your device.')}</p>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">{t('masterPassword', 'Master Password')}</label>
              <input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && document.getElementById('settings-confirm-pw')?.focus()} className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2.5 px-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition" placeholder={t('minChars', 'Minimum 4 characters')} autoFocus />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">{t('confirmPassword', 'Confirm Password')}</label>
              <input id="settings-confirm-pw" type="password" value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAuthSetup()} className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2.5 px-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand-500 transition" placeholder={t('reEnterPassword', 'Re-enter password')} />
            </div>
            {authError && (
              <div className="p-2.5 rounded-lg bg-rose-950/90 border border-rose-800 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /><span>{authError}</span>
              </div>
            )}
            <button onClick={handleAuthSetup} disabled={authLoading} className="w-full py-3 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:from-brand-900 disabled:to-indigo-950 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition shadow-md glow-indigo disabled:cursor-not-allowed">
              <KeyRound className="w-4 h-4" />{authLoading ? t('settingUp', 'Setting up…') : t('setMasterPassword', 'Set Master Password')}
            </button>
          </div>
          <p className="text-[10px] text-slate-600 text-center">{t('encryptionInfo', 'AES-256-GCM + PBKDF2')} · {t('localOnly', '100% Local Encryption')}</p>
        </div>
      </div>
    );
  }

  if (authView === 'locked') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center relative">
        <div className="absolute bottom-[-200px] right-[-200px] w-[600px] h-[600px] bg-brand-600/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="w-full max-w-md p-8 glass-panel rounded-2xl border border-slate-800 space-y-6">
          <div className="text-center">
            <div className="mx-auto w-14 h-14 bg-gradient-to-tr from-slate-800 to-slate-700 rounded-2xl flex items-center justify-center mb-4 border border-slate-700">
              <Lock className="w-7 h-7 text-slate-400" />
            </div>
            <h1 className="text-xl font-bold text-slate-200">{t('unlockTitleDashboard', 'Dashboard Locked')}</h1>
            <p className="text-xs text-slate-500 mt-2">{t('unlockDescDashboard', 'Enter your master password to access settings.')}</p>
          </div>
          <div className="space-y-4">
            <input type="password" value={authPassword} onChange={(e) => { setAuthPassword(e.target.value); setAuthError(''); }} onKeyDown={(e) => e.key === 'Enter' && handleAuthUnlock()} className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2.5 px-3 text-sm text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition" placeholder={t('masterPassword', 'Master Password')} autoFocus />
            {authError && (
              <div className="p-2.5 rounded-lg bg-rose-950/90 border border-rose-800 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /><span>{authError}</span>
              </div>
            )}
            <button onClick={handleAuthUnlock} disabled={authLoading} className="w-full py-3 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:from-brand-900 disabled:to-indigo-950 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition shadow-md glow-indigo disabled:cursor-not-allowed">
              <Lock className="w-4 h-4" />{authLoading ? t('unlocking', 'Unlocking…') : t('unlockDashboard', 'Unlock Dashboard')}
            </button>
            <button onClick={handleAuthReset} className="w-full text-xs text-slate-600 hover:text-rose-400 transition py-1 text-center">{t('forgotPassword', 'Forgot password? Reset all data →')}</button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile || !definitions) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400 font-semibold tracking-wider">Loading Configuration...</p>
        </div>
      </div>
    );
  }

  const tabs: { id: TabType; name: string; icon: React.ReactNode }[] = [
    { id: 'personal', name: 'Personal Information', icon: <User className="w-4 h-4" /> },
    { id: 'address', name: 'Address Details', icon: <MapPin className="w-4 h-4" /> },
    { id: 'education', name: 'Education History', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'experience', name: 'Work Experience', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'skills', name: 'Skills & Tech', icon: <Code className="w-4 h-4" /> },
    { id: 'custom', name: 'Custom Fields', icon: <Sliders className="w-4 h-4" /> },
    { id: 'backup', name: 'Backup & JSON', icon: <Database className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative select-none">
      {/* Glow backgrounds */}
      <div className="absolute top-[-200px] left-[-200px] w-[600px] h-[600px] bg-indigo-900/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-200px] right-[-200px] w-[600px] h-[600px] bg-brand-600/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Header bar */}
      <header className="glass-panel sticky top-0 z-40 border-b border-slate-900 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-brand-600 to-indigo-500 rounded-xl text-white font-bold glow-indigo">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-wide bg-gradient-to-r from-white via-slate-100 to-indigo-400 bg-clip-text text-transparent">
              Smart Autofill Dashboard
            </h1>
            <p className="text-[11px] text-slate-500">Configure your application data locally and securely.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6 flex-wrap">
          {/* Profiles Switcher Bar */}
          <div className="flex items-center gap-2 bg-slate-900/40 p-1.5 rounded-xl border border-slate-800/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-1.5">Profile:</span>
            <select
              value={activeProfileId}
              onChange={(e) => handleProfileSwitch(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg py-1 px-2.5 text-xs text-slate-200 focus:outline-none focus:border-brand-500 transition cursor-pointer"
            >
              {Object.entries(profilesMap).map(([id, p]) => (
                <option key={id} value={id}>{p.profileName || 'Unnamed Profile'}</option>
              ))}
            </select>
            <button
              onClick={handleCreateProfile}
              className="p-1 hover:bg-slate-800 text-brand-400 hover:text-brand-300 rounded transition"
              title="Create New Profile"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={handleCloneProfile}
              className="text-[10px] font-semibold text-slate-400 hover:text-white px-1.5 py-1 hover:bg-slate-800 rounded transition"
              title="Clone Current Profile"
            >
              Clone
            </button>
            <button
              onClick={handleRenameProfile}
              className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 px-1.5 py-1 hover:bg-indigo-950/20 rounded transition"
              title="Rename Profile"
            >
              Rename
            </button>
            <button
              onClick={handleDeleteProfile}
              disabled={Object.keys(profilesMap).length <= 1}
              className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-950/25 rounded transition disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              title="Delete Profile"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {!isSaved && (
              <span className="text-xs text-amber-400 bg-amber-400/5 border border-amber-400/10 px-2.5 py-1 rounded-lg flex items-center gap-1.5 animate-pulse">
                <AlertCircle className="w-3.5 h-3.5" />
                Unsaved changes
              </span>
            )}
            <button
              onClick={() => handleSave()}
              className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow-md glow-indigo transition duration-150"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </button>
            <button
              onClick={handleLockExtension}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-400 rounded-lg text-xs font-medium border border-slate-800 hover:border-amber-900/40 transition duration-150"
              title="Lock the extension"
            >
              <Lock className="w-4 h-4" />
              Lock
            </button>
          </div>
        </div>
      </header>

      {/* Main layout container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Toast Notification */}
        {notification && (
          <div className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl border flex items-center gap-3 text-xs shadow-2xl animate-in slide-in-from-bottom duration-200 ${
            notification.type === 'success' 
              ? 'bg-emerald-950/95 text-emerald-200 border-emerald-800' 
              : 'bg-rose-950/95 text-rose-200 border-rose-800'
          }`}>
            {notification.type === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" /> : <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />}
            <div>
              <p className="font-semibold">{notification.type === 'success' ? 'Success' : 'Error'}</p>
              <p className="text-slate-400 mt-0.5">{notification.text}</p>
            </div>
          </div>
        )}

        {/* Sidebar Nav */}
        <nav className="glass-panel rounded-xl p-2.5 space-y-1 col-span-1 border border-slate-900">
          <p className="text-[10px] font-bold text-slate-600 px-3 py-1.5 uppercase tracking-wider">Profile Sections</p>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition duration-150 ${
                activeTab === tab.id
                  ? 'bg-brand-600 text-white shadow glow-indigo'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              {tab.icon}
              {tab.name}
            </button>
          ))}
        </nav>

        {/* Active Content Panel */}
        <main className="glass-panel rounded-xl p-6 col-span-1 md:col-span-3 min-h-[500px] border border-slate-900 flex flex-col justify-between">
          <div>
            {activeTab === 'personal' && (
              <PersonalInfoTab 
                personal={profile.personal} 
                onChange={handlePersonalChange} 
              />
            )}

            {activeTab === 'address' && (
              <AddressDetailsTab 
                address={profile.address} 
                onChange={handleAddressChange} 
              />
            )}

            {activeTab === 'education' && (
              <EducationHistoryTab 
                education={profile.education}
                onAdd={handleAddEducation}
                onRemove={handleRemoveEducation}
                onChange={handleEducationChange}
              />
            )}

            {activeTab === 'experience' && (
              <WorkExperienceTab 
                experience={profile.experience}
                onAdd={handleAddExperience}
                onRemove={handleRemoveExperience}
                onChange={handleExperienceChange}
              />
            )}

            {activeTab === 'skills' && (
              <SkillsTab 
                skills={profile.skills}
                newSkill={newSkill}
                setNewSkill={setNewSkill}
                onAdd={handleAddSkill}
                onRemove={handleRemoveSkill}
              />
            )}

            {activeTab === 'custom' && (
              <CustomFieldsTab 
                custom={profile.custom}
                definitions={definitions}
                customFieldName={customFieldName}
                setCustomFieldName={setCustomFieldName}
                customFieldKey={customFieldKey}
                setCustomFieldKey={setCustomFieldKey}
                customFieldValue={customFieldValue}
                setCustomFieldValue={setCustomFieldValue}
                customFieldAliases={customFieldAliases}
                setCustomFieldAliases={setCustomFieldAliases}
                onAdd={handleAddCustomField}
                onRemove={handleRemoveCustomField}
              />
            )}

            {activeTab === 'backup' && (
              <BackupTab 
                profile={profile}
                definitions={definitions}
                oldPw={oldPw}
                setOldPw={setOldPw}
                newPw={newPw}
                setNewPw={setNewPw}
                confirmNewPw={confirmNewPw}
                setConfirmNewPw={setConfirmNewPw}
                onChangePassword={handleChangePassword}
                onResetToDefaults={handleResetToDefaults}
                onAuthReset={handleAuthReset}
                onImportComplete={handleImportComplete}
                showNotification={showNotification}
              />
            )}
          </div>

          <div className="pt-6 border-t border-slate-900 mt-6 flex justify-between text-[10px] text-slate-600 font-medium">
            <span>Powered by Smart Autofill Layered Engine</span>
            <span>Version 1.0.0 (Manifest V3)</span>
          </div>
        </main>
      </div>
    </div>
  );
}
