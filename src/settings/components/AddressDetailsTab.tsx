import { UserProfile } from '../../types';

interface AddressDetailsTabProps {
  address: UserProfile['address'];
  onChange: (key: keyof UserProfile['address'], value: string) => void;
}

export default function AddressDetailsTab({ address, onChange }: AddressDetailsTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-100">Address Details</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">Location details used for correspondence.</p>
      </div>
      
      <div className="space-y-4">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Current Address</label>
          <textarea
            rows={2}
            value={address.currentAddress}
            onChange={(e) => onChange('currentAddress', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition resize-none"
            placeholder="Street address, Apartment/Suite number..."
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Permanent Address</label>
          <textarea
            rows={2}
            value={address.permanentAddress}
            onChange={(e) => onChange('permanentAddress', e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition resize-none"
            placeholder="Leave empty if same as current address..."
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">City</label>
            <input
              type="text"
              value={address.city}
              onChange={(e) => onChange('city', e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
              placeholder="e.g. Lahore"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Postal / Zip Code</label>
            <input
              type="text"
              value={address.postalCode}
              onChange={(e) => onChange('postalCode', e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
              placeholder="e.g. 54000"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Country</label>
            <input
              type="text"
              value={address.country}
              onChange={(e) => onChange('country', e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
              placeholder="e.g. Pakistan"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
