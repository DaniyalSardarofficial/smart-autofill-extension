import React from 'react';

interface SkillsTabProps {
  skills: string[];
  newSkill: string;
  setNewSkill: (val: string) => void;
  onAdd: (e: React.FormEvent) => void;
  onRemove: (skill: string) => void;
}

export default function SkillsTab({ skills, newSkill, setNewSkill, onAdd, onRemove }: SkillsTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-100">Skills & Tech Stack</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">Press Enter or click Add to add skills. These will be outputted joined as a comma-separated list when filled in text boxes.</p>
      </div>

      <form onSubmit={onAdd} className="flex gap-2">
        <input
          type="text"
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
          placeholder="e.g. React, TypeScript, Python, Git..."
        />
        <button
          type="submit"
          className="px-4 py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-brand-400 hover:text-brand-300 rounded-lg text-xs font-semibold transition"
        >
          Add Skill
        </button>
      </form>

      <div className="p-4 bg-slate-900/25 border border-slate-900 rounded-xl">
        {skills.length === 0 ? (
          <p className="text-xs text-slate-500 italic text-center py-4">No skills added yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map(skill => (
              <span 
                key={skill}
                className="pl-3 pr-2 py-1.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs rounded-full flex items-center gap-1.5"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => onRemove(skill)}
                  className="p-0.5 hover:bg-indigo-500/20 rounded-full text-indigo-400 hover:text-indigo-200 transition"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
