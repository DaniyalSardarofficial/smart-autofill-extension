import { Plus, Trash2, Briefcase } from 'lucide-react';
import { ExperienceEntry } from '../../types';

interface WorkExperienceTabProps {
  experience: ExperienceEntry[];
  onAdd: () => void;
  onRemove: (id: string, index: number) => void;
  onChange: (id: string, field: keyof ExperienceEntry, value: string) => void;
}

export default function WorkExperienceTab({ experience, onAdd, onRemove, onChange }: WorkExperienceTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Work Experience</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">Add internships, full-time positions, or projects. Order from latest to earliest.</p>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-850 text-brand-400 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-semibold transition"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Job
        </button>
      </div>

      {experience.length === 0 ? (
        <div className="p-10 border border-dashed border-slate-800 rounded-xl text-center">
          <Briefcase className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400 font-medium">No experience entries added yet.</p>
          <button
            onClick={onAdd}
            className="mt-3 px-4 py-1.5 bg-brand-600/10 hover:bg-brand-600/20 text-brand-400 border border-brand-500/20 rounded-lg text-xs font-semibold transition"
          >
            Add Current Position
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {experience.map((exp, idx) => (
            <div key={exp.id} className="p-4 bg-slate-900/40 border border-slate-900 rounded-xl relative space-y-4">
              <div className="flex justify-between items-center border-b border-slate-900/60 pb-2">
                <span className="text-xs font-bold text-indigo-400"># {idx + 1} Job Entry</span>
                <button
                  onClick={() => onRemove(exp.id, idx)}
                  className="p-1 text-slate-500 hover:text-rose-400 rounded transition"
                  title="Remove entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Company / Employer</label>
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => onChange(exp.id, 'company', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                    placeholder="e.g. Google Inc."
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Job Title</label>
                  <input
                    type="text"
                    value={exp.title}
                    onChange={(e) => onChange(exp.id, 'title', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                    placeholder="e.g. Software Engineer Intern"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 col-span-1 md:col-span-2">
                  <div className="col-span-1">
                    <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Location</label>
                    <input
                      type="text"
                      value={exp.location}
                      onChange={(e) => onChange(exp.id, 'location', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                      placeholder="e.g. Remote / London"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider font-semibold">Start Date</label>
                    <input
                      type="text"
                      value={exp.startDate}
                      onChange={(e) => onChange(exp.id, 'startDate', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                      placeholder="e.g. Jan 2025"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider font-semibold">End Date</label>
                    <input
                      type="text"
                      value={exp.endDate}
                      onChange={(e) => onChange(exp.id, 'endDate', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                      placeholder="e.g. Present / Dec 2025"
                    />
                  </div>
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Job Description / Responsibilities</label>
                  <textarea
                    rows={3}
                    value={exp.description}
                    onChange={(e) => onChange(exp.id, 'description', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition resize-none"
                    placeholder="Brief description of project stack, achievements, metrics..."
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
