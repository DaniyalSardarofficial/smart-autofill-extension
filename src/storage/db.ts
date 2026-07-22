import { UserProfile, FieldDefinitions } from '../types';
import { getValueByPath } from '../utils/pathUtils';
import {
  encryptData, decryptData,
  isSetup, isUnlocked, setupPassword, unlock, lock,
  changePassword, resetEverything,
} from './crypto';

// Re-export auth functions for convenience
export {
  isSetup, isUnlocked, setupPassword, unlock, lock,
  changePassword, resetEverything,
};

/** Combined auth status check for UI components. */
export async function isExtensionReady(): Promise<{ setup: boolean; unlocked: boolean }> {
  const setup = await isSetup();
  const unlocked = setup ? await isUnlocked() : false;
  return { setup, unlocked };
}

export const DEFAULT_PROFILE: UserProfile = {
  personal: {
    fullName: '',
    firstName: '',
    lastName: '',
    fatherName: '',
    dob: '',
    gender: '',
    email: '',
    phone: '',
    cnic: '',
    nationality: '',
  },
  address: {
    currentAddress: '',
    permanentAddress: '',
    city: '',
    postalCode: '',
    country: '',
  },
  education: [],
  experience: [],
  skills: [],
  custom: {},
};

export const DEFAULT_FIELD_DEFINITIONS: FieldDefinitions = {
  fullName: {
    valuePath: 'personal.fullName',
    aliases: [
      'full name', 'fullname', 'name', 'your name',
      'first and last name', 'applicant name', 'candidate name',
      'candidate_name', 'applicant_name', 'full_name',
      'applicant full name', 'your full name', 'complete name'
    ],
    // Skip fullName when the label clearly targets a different name field
    excludeIf: [
      'father', 'spouse', 'guardian', 'parent', 'mother',
      'first name', 'last name', 'surname', 'given name',
      'family name', 'forename', 'middle name'
    ]
  },
  firstName: {
    valuePath: 'personal.firstName',
    aliases: [
      'first name', 'firstname', 'given name', 'given_name',
      'forename', 'first_name', 'your first name', 'applicant first name'
    ],
    excludeIf: ['last', 'sur', 'family', 'father', 'spouse', 'middle']
  },
  lastName: {
    valuePath: 'personal.lastName',
    aliases: [
      'last name', 'lastname', 'surname', 'family name',
      'last_name', 'family_name', 'your last name', 'applicant last name'
    ],
    excludeIf: ['first', 'given', 'fore', 'father', 'spouse', 'middle']
  },
  fatherName: {
    valuePath: 'personal.fatherName',
    aliases: [
      // Most specific first for better matching
      'father/spouse name', 'father / spouse name',
      'father or spouse name', 'father spouse name',
      'father\'s / spouse\'s name', 'father\'s/spouse\'s name',
      'spouse name', 'spouse\'s name',
      'father name', 'father\'s name', 'fathers name',
      'guardian name', 'guardian\'s name', 'guardians name',
      'parent name', 'parent\'s name',
      'father_name', 'guardian', 'father'
    ]
  },
  dob: {
    valuePath: 'personal.dob',
    aliases: ['date of birth', 'dob', 'birth date', 'birthdate', 'date_of_birth', 'd.o.b', 'birth_date']
  },
  gender: {
    valuePath: 'personal.gender',
    aliases: ['gender', 'sex', 'select gender', 'your gender', 'gender_identity']
  },
  email: {
    valuePath: 'personal.email',
    aliases: [
      'email', 'email address', 'e-mail', 'personal email',
      'contact email', 'email_address', 'e_mail', 'your email'
    ]
  },
  phone: {
    valuePath: 'personal.phone',
    aliases: [
      'phone', 'phone number', 'mobile', 'mobile number',
      'contact number', 'cell phone', 'phone_number',
      'mobile_number', 'cell_number', 'contact_no', 'phone no'
    ]
  },
  cnic: {
    valuePath: 'personal.cnic',
    aliases: [
      'cnic', 'national id', 'national identity number',
      'cnic number', 'id card number', 'cnic_number',
      'id number', 'identity card', 'national id number'
    ]
  },
  nationality: {
    valuePath: 'personal.nationality',
    aliases: ['nationality', 'citizenship', 'citizen of', 'citizen_of', 'country of citizenship']
  },
  currentAddress: {
    valuePath: 'address.currentAddress',
    aliases: [
      'current address', 'address line 1', 'mailing address',
      'residential address', 'address', 'current_address', 'street address'
    ],
    excludeIf: ['permanent', 'home address']
  },
  permanentAddress: {
    valuePath: 'address.permanentAddress',
    aliases: ['permanent address', 'home address', 'permanent_address', 'domicile address']
  },
  city: {
    valuePath: 'address.city',
    aliases: ['city', 'town', 'location city', 'city name']
  },
  postalCode: {
    valuePath: 'address.postalCode',
    aliases: ['postal code', 'zip code', 'zip', 'zipcode', 'postcode', 'postal_code', 'zip_code']
  },
  country: {
    valuePath: 'address.country',
    aliases: ['country', 'nation', 'select country', 'your country', 'country_of_residence']
  },
  degree: {
    valuePath: 'education[0].degree',
    aliases: [
      'degree', 'qualification', 'education level',
      'academic degree', 'degree_title', 'level of education', 'degree level'
    ]
  },
  institution: {
    valuePath: 'education[0].institution',
    aliases: [
      'institution', 'university', 'college', 'school',
      'educational institution', 'university_name', 'school_name',
      'institute', 'name of institution'
    ]
  },
  fieldOfStudy: {
    valuePath: 'education[0].fieldOfStudy',
    aliases: [
      'field of study', 'major', 'specialization',
      'discipline', 'subject', 'field_of_study', 'area of study'
    ]
  },
  educationStartYear: {
    valuePath: 'education[0].startYear',
    aliases: [
      'education start year', 'degree start date', 'education start date',
      'started university', 'start_year', 'from (education)', 'edu start'
    ]
  },
  educationEndYear: {
    valuePath: 'education[0].endYear',
    aliases: [
      'education end year', 'graduation year', 'degree end date',
      'graduation date', 'graduated university', 'end_year', 'grad_year',
      'to (education)', 'passing year'
    ]
  },
  gpa: {
    valuePath: 'education[0].gpa',
    aliases: ['gpa', 'cgpa', 'grades', 'percentage', 'marks', 'academic_gpa', 'grade point']
  },
  jobTitle: {
    valuePath: 'experience[0].title',
    aliases: [
      'job title', 'title', 'designation', 'role',
      'position', 'job_title', 'current designation'
    ]
  },
  company: {
    valuePath: 'experience[0].company',
    aliases: [
      'company', 'employer', 'organization', 'previous employer',
      'company_name', 'employer name', 'organisation'
    ]
  },
  experienceLocation: {
    valuePath: 'experience[0].location',
    aliases: ['experience location', 'job location', 'company location', 'job_city', 'work location']
  },
  experienceStartDate: {
    valuePath: 'experience[0].startDate',
    aliases: ['experience start date', 'job start date', 'started work', 'job_start', 'from (experience)']
  },
  experienceEndDate: {
    valuePath: 'experience[0].endDate',
    aliases: ['experience end date', 'job end date', 'ended work', 'job_end', 'to (experience)']
  },
  experienceDescription: {
    valuePath: 'experience[0].description',
    aliases: [
      'experience description', 'job description',
      'roles and responsibilities', 'work summary', 'job_description', 'responsibilities'
    ]
  },
  skills: {
    valuePath: 'skills',
    aliases: [
      'skills', 'key skills', 'technical skills',
      'technologies', 'core competencies', 'skills_list', 'expertise'
    ]
  }
};

const isExtension = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

// ─── Encrypted storage helpers ────────────────────────────────────────────────

async function encryptedSet(key: string, value: unknown): Promise<void> {
  const cipher = await encryptData(value);
  if (isExtension) {
    return new Promise((resolve) => chrome.storage.local.set({ [key]: cipher }, resolve));
  } else {
    localStorage.setItem(key, cipher);
  }
}

async function encryptedGet<T>(key: string, fallback: T): Promise<T> {
  // chrome.storage.local returns the actual JS value (object/string/null),
  // while localStorage always returns a string or null.
  // We type as `unknown` here to handle both cases safely at runtime.
  const raw: unknown = await new Promise((resolve) => {
    if (isExtension) {
      chrome.storage.local.get([key], (r) => resolve(r[key] ?? null));
    } else {
      resolve(localStorage.getItem(key));
    }
  });

  if (raw === null || raw === undefined) return fallback;

  // ── Case 1: raw is already a JS object/array ──────────────────────────────
  // This happens when old code stored the value directly with chrome.storage.local.set({ profiles: obj })
  // (no encryption). Migrate it to encrypted format transparently.
  if (typeof raw === 'object' || Array.isArray(raw)) {
    try {
      const val = raw as T;
      await encryptedSet(key, val); // re-save encrypted
      return val;
    } catch {
      return fallback;
    }
  }

  if (typeof raw !== 'string') return fallback;

  // ── Case 2: raw is a JSON string (localStorage legacy plaintext) ──────────
  if (raw.startsWith('{') || raw.startsWith('[') || raw.startsWith('"')) {
    try {
      const parsed = JSON.parse(raw) as T;
      await encryptedSet(key, parsed); // re-save encrypted
      return parsed;
    } catch {
      return fallback;
    }
  }

  // ── Case 3: encrypted ciphertext (base64iv.base64cipher) ─────────────────
  if (raw.includes('.')) {
    try {
      return await decryptData<T>(raw);
    } catch {
      return fallback;
    }
  }

  return fallback;
}

// getValueByPath is imported from '../utils/pathUtils' — see top of file.
export { getValueByPath };

// ─── Active profile ID ────────────────────────────────────────────────────────

export async function getActiveProfileId(): Promise<string> {
  // Profile ID is not sensitive — store plaintext
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['activeProfileId'], (r) => resolve(r.activeProfileId || 'default'));
    });
  }
  return localStorage.getItem('activeProfileId') || 'default';
}

export async function setActiveProfileId(id: string): Promise<void> {
  if (isExtension) {
    return new Promise((resolve) => chrome.storage.local.set({ activeProfileId: id }, resolve));
  }
  localStorage.setItem('activeProfileId', id);
}

// ─── Profiles map (encrypted) ─────────────────────────────────────────────────

export async function getProfilesMap(): Promise<Record<string, UserProfile>> {
  const defaultProfiles: Record<string, UserProfile> = {
    'default': { ...DEFAULT_PROFILE, profileName: 'Default Profile' }
  };

  const profiles = await encryptedGet<Record<string, UserProfile>>('profiles', {});

  if (profiles && Object.keys(profiles).length > 0) {
    return profiles;
  }

  // Migrate legacy plaintext profile
  const legacy = await encryptedGet<UserProfile>('userProfile', DEFAULT_PROFILE);
  if (legacy && legacy.personal?.email) {
    const migrated: Record<string, UserProfile> = {
      'default': { ...DEFAULT_PROFILE, ...legacy, profileName: 'Default Profile' }
    };
    await encryptedSet('profiles', migrated);
    return migrated;
  }

  await encryptedSet('profiles', defaultProfiles);
  return defaultProfiles;
}

export async function saveProfilesMap(profiles: Record<string, UserProfile>): Promise<void> {
  await encryptedSet('profiles', profiles);
}

export async function getUserProfile(): Promise<UserProfile> {
  const activeId = await getActiveProfileId();
  const map = await getProfilesMap();
  const profile = map[activeId] || map['default'] || { ...DEFAULT_PROFILE, profileName: 'Default Profile' };

  const merged = {
    ...DEFAULT_PROFILE,
    ...profile,
    personal: { ...DEFAULT_PROFILE.personal, ...profile.personal },
    address: { ...DEFAULT_PROFILE.address, ...profile.address },
    custom: { ...DEFAULT_PROFILE.custom, ...profile.custom },
    education: profile.education || [],
    experience: profile.experience || [],
    skills: profile.skills || [],
  };

  // Auto-derive firstName / lastName from fullName if either is blank.
  // This means users only NEED to fill fullName — first/last split automatically.
  const p = merged.personal;
  if (p.fullName && (!p.firstName || !p.lastName)) {
    const parts = p.fullName.trim().split(/\s+/);
    if (!p.firstName) {
      merged.personal = { ...p, firstName: parts[0] || '' };
    }
    if (!p.lastName) {
      merged.personal = { ...merged.personal, lastName: parts.slice(1).join(' ') || '' };
    }
  }

  return merged;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const activeId = await getActiveProfileId();
  const map = await getProfilesMap();
  const originalName = map[activeId]?.profileName || 'Profile';
  map[activeId] = { ...profile, profileName: profile.profileName || originalName };
  await saveProfilesMap(map);
  // Also update legacy key (encrypted) for backward compat
  await encryptedSet('userProfile', profile);
}

export async function createNewProfile(name: string, cloneFromId?: string): Promise<string> {
  const map = await getProfilesMap();
  const newId = `profile_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  let newData: UserProfile;
  if (cloneFromId && map[cloneFromId]) {
    newData = JSON.parse(JSON.stringify(map[cloneFromId]));
  } else {
    newData = JSON.parse(JSON.stringify(DEFAULT_PROFILE));
  }
  newData.profileName = name;
  map[newId] = newData;
  await saveProfilesMap(map);
  await setActiveProfileId(newId);
  return newId;
}

export async function deleteProfile(id: string): Promise<void> {
  const map = await getProfilesMap();
  const keys = Object.keys(map);
  if (keys.length <= 1) throw new Error('Cannot delete the only remaining profile.');
  delete map[id];
  await saveProfilesMap(map);
  const activeId = await getActiveProfileId();
  if (activeId === id) {
    await setActiveProfileId(Object.keys(map)[0]);
  }
}

export async function renameProfile(id: string, name: string): Promise<void> {
  const map = await getProfilesMap();
  if (map[id]) {
    map[id].profileName = name;
    await saveProfilesMap(map);
  }
}

// ─── Field definitions (encrypted) ───────────────────────────────────────────

export async function getFieldDefinitions(): Promise<FieldDefinitions> {
  const stored = await encryptedGet<FieldDefinitions>('fieldDefinitions', {} as FieldDefinitions);

  if (stored && Object.keys(stored).length > 0) {
    // ── Schema version check ─────────────────────────────────────────────────
    // If stored definitions are missing fields added in recent updates
    // (firstName, lastName, or excludeIf on fullName), they are stale.
    // Reset built-in definitions to defaults but PRESERVE any custom_ fields
    // the user added so they don't lose their custom work.
    const isStale =
      !stored.firstName ||
      !stored.lastName ||
      !stored.fullName?.excludeIf ||
      !stored.fatherName?.aliases?.some((a: string) => a.includes('spouse'));

    if (!isStale) return stored;

    // Preserve user-created custom fields (keys starting with 'custom_')
    const customFields: FieldDefinitions = {};
    for (const [key, val] of Object.entries(stored)) {
      if (key.startsWith('custom_')) customFields[key] = val;
    }

    const fresh = { ...DEFAULT_FIELD_DEFINITIONS, ...customFields };
    await encryptedSet('fieldDefinitions', fresh);
    return fresh;
  }

  await encryptedSet('fieldDefinitions', DEFAULT_FIELD_DEFINITIONS);
  return DEFAULT_FIELD_DEFINITIONS;
}

export async function saveFieldDefinitions(definitions: FieldDefinitions): Promise<void> {
  await encryptedSet('fieldDefinitions', definitions);
}
