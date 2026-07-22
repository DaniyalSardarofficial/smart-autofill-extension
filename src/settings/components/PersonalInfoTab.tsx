import { Sparkles } from 'lucide-react';
import { UserProfile } from '../../types';

interface PersonalInfoTabProps {
  personal: UserProfile['personal'];
  onChange: (key: keyof UserProfile['personal'], value: string) => void;
}

export default function PersonalInfoTab({ personal, onChange }: PersonalInfoTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-100">Personal Information</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">Basic contact and identification fields.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Full Name</label>
          <input
            type="text"
            value={personal.fullName}
            onChange={(e) => onChange('fullName', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
            placeholder="e.g. John Smith"
          />
        </div>

        {/* First + Last Name row */}
        <div className="col-span-1 md:col-span-2">
          <div className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-lg mb-3 flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
            <p className="text-[10px] text-indigo-300/80 leading-relaxed">
              <span className="font-bold">Smart split:</span> If you leave First/Last Name blank, the extension will automatically split your Full Name — "John Smith" → First: <em>John</em>, Last: <em>Smith</em>. Only fill these if your name splits differently.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">First Name <span className="normal-case text-slate-600 font-normal">(optional)</span></label>
              <input
                type="text"
                value={personal.firstName ?? ''}
                onChange={(e) => onChange('firstName', e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                placeholder="e.g. John"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Last Name <span className="normal-case text-slate-600 font-normal">(optional)</span></label>
              <input
                type="text"
                value={personal.lastName ?? ''}
                onChange={(e) => onChange('lastName', e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                placeholder="e.g. Smith"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Father's Name</label>
          <input
            type="text"
            value={personal.fatherName}
            onChange={(e) => onChange('fatherName', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
            placeholder="e.g. Robert Smith"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Date of Birth</label>
          <input
            type="date"
            value={personal.dob}
            onChange={(e) => onChange('dob', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 focus:outline-none focus:border-brand-500 transition"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Gender</label>
          <select
            value={personal.gender}
            onChange={(e) => onChange('gender', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 focus:outline-none focus:border-brand-500 transition"
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other / Prefer not to say</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
          <input
            type="email"
            value={personal.email}
            onChange={(e) => onChange('email', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
            placeholder="e.g. name@example.com"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Phone Number</label>
          <input
            type="tel"
            value={personal.phone}
            onChange={(e) => onChange('phone', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
            placeholder="e.g. +1-555-000-1234"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">CNIC / ID Number</label>
          <input
            type="text"
            value={personal.cnic}
            onChange={(e) => onChange('cnic', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
            placeholder="e.g. 12345-6789012-3"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Nationality</label>
          <input
            type="text"
            value={personal.nationality}
            onChange={(e) => onChange('nationality', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
            placeholder="e.g. Pakistani"
          />
        </div>
      </div>
    </div>
  );
}
