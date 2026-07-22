export interface PersonalProfile {
  fullName: string;
  firstName: string;
  lastName: string;
  fatherName: string;
  dob: string;
  gender: string;
  email: string;
  phone: string;
  cnic: string;
  nationality: string;
}

export interface AddressProfile {
  currentAddress: string;
  permanentAddress: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  gpa: string;
}

export interface ExperienceEntry {
  id: string;
  company: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface UserProfile {
  profileName?: string;
  personal: PersonalProfile;
  address: AddressProfile;
  education: EducationEntry[];
  experience: ExperienceEntry[];
  skills: string[];
  custom: Record<string, string>;
}

export interface FieldDefinition {
  valuePath: string; // JSON path, e.g., "personal.fullName", "education[0].degree", "custom.linkedin"
  aliases: string[];  // Substrings to match against id, name, placeholder, label, etc.
  /**
   * Optional exclusion guard. If any token from this list appears in the
   * field's combined label/id/name/placeholder text, this definition is
   * skipped entirely — even if an alias would otherwise match.
   *
   * Example: fullName excludes ['father','spouse','guardian'] so that
   * "Father/Spouse Name" labels never get filled with the applicant's own name.
   */
  excludeIf?: string[];
}

export type FieldDefinitions = Record<string, FieldDefinition>;

/**
 * Metadata extracted from a single form element by the content script DOM scanner.
 * This is sent to the trusted popup/background context for matching — the content
 * script never touches decrypted profile data or the session encryption key.
 */
export interface ScannedField {
  autofillId: string;   // Unique id assigned to the element: "af-N"
  tagName: string;      // INPUT | TEXTAREA | SELECT
  inputType: string;    // text | email | date | checkbox | radio | select | textarea …
  id: string;
  name: string;
  placeholder: string;
  ariaLabel: string;
  labelText: string;
  nearbyText: string;
}

export interface AutofillMatch {
  fieldKey: string;       // e.g. "email", "fullName"
  valuePath: string;      // e.g. "personal.email"
  value: string;          // Extracted value from UserProfile
  elementSelector: string;// Unique identifier to find element in DOM
  elementName: string;    // Display name (e.g. "Email Address Input")
  foundByFeature: string; // Feature that matched (e.g. "label", "placeholder")
  score: number;          // Confidence score (0 to 100)
}
