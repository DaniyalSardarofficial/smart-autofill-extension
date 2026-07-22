import { Plus, Trash2, GraduationCap } from 'lucide-react';
import { EducationEntry } from '../../types';

interface EducationHistoryTabProps {
  education: EducationEntry[];
  onAdd: () => void;
  onRemove: (id: string, index: number) => void;
  onChange: (id: string, field: keyof EducationEntry, value: string) => void;
}

export default function EducationHistoryTab({ education, onAdd, onRemove, onChange }: EducationHistoryTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Education History</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">List your schools, colleges, and degrees. Order from highest to lowest.</p>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-brand-400 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-semibold transition"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Degree
        </button>
      </div>

      {education.length === 0 ? (
        <div className="p-10 border border-dashed border-slate-800 rounded-xl text-center">
          <GraduationCap className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400 font-medium">No education entries added yet.</p>
          <button
            onClick={onAdd}
            className="mt-3 px-4 py-1.5 bg-brand-600/10 hover:bg-brand-600/20 text-brand-400 border border-brand-500/20 rounded-lg text-xs font-semibold transition"
          >
            Add Highest Degree
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {education.map((edu, idx) => (
            <div key={edu.id} className="p-4 bg-slate-900/40 border border-slate-900 rounded-xl relative space-y-4">
              <div className="flex justify-between items-center border-b border-slate-900/60 pb-2">
                <span className="text-xs font-bold text-indigo-400"># {idx + 1} Degree Entry</span>
                <button
                  onClick={() => onRemove(edu.id, idx)}
                  className="p-1 text-slate-500 hover:text-rose-400 rounded transition"
                  title="Remove entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Institution / University</label>
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) => onChange(edu.id, 'institution', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                    placeholder="e.g. State University"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Degree / Qualification</label>
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => onChange(edu.id, 'degree', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                    placeholder="e.g. BS Computer Science"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Field of Study / Major</label>
                  <input
                    type="text"
                    value={edu.fieldOfStudy}
                    onChange={(e) => onChange(edu.id, 'fieldOfStudy', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                    placeholder="e.g. Software Engineering"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider font-semibold">Start Year</label>
                    <input
                      type="text"
                      value={edu.startYear}
                      onChange={(e) => onChange(edu.id, 'startYear', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                      placeholder="e.g. 2022"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider font-semibold">End Year</label>
                    <input
                      type="text"
                      value={edu.endYear}
                      onChange={(e) => onChange(edu.id, 'endYear', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                      placeholder="e.g. 2026"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider font-semibold">GPA / CGPA</label>
                    <input
                      type="text"
                      value={edu.gpa}
                      onChange={(e) => onChange(edu.id, 'gpa', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
                      placeholder="e.g. 3.75"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
