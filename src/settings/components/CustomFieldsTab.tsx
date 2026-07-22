import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { FieldDefinitions } from '../../types';

interface CustomFieldsTabProps {
  custom: Record<string, string>;
  definitions: FieldDefinitions;
  customFieldName: string;
  setCustomFieldName: (val: string) => void;
  customFieldKey: string;
  setCustomFieldKey: (val: string) => void;
  customFieldValue: string;
  setCustomFieldValue: (val: string) => void;
  customFieldAliases: string;
  setCustomFieldAliases: (val: string) => void;
  onAdd: (e: React.FormEvent) => void;
  onRemove: (key: string) => void;
}

export default function CustomFieldsTab({
  custom,
  definitions,
  customFieldName,
  setCustomFieldName,
  customFieldKey,
  setCustomFieldKey,
  customFieldValue,
  setCustomFieldValue,
  customFieldAliases,
  setCustomFieldAliases,
  onAdd,
  onRemove
}: CustomFieldsTabProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-100">Custom Fields</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">Extend the autofill engine without editing files. Define custom fields, values, and matching aliases dynamically.</p>
      </div>

      <form onSubmit={onAdd} className="p-4 bg-slate-900/40 border border-slate-900 rounded-xl space-y-4">
        <h3 className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Add Dynamic Custom Field
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Field Label</label>
            <input
              type="text"
              value={customFieldName}
              onChange={(e) => setCustomFieldName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
              placeholder="e.g. LinkedIn Profile"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">System Key (Unique)</label>
            <input
              type="text"
              value={customFieldKey}
              onChange={(e) => setCustomFieldKey(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
              placeholder="e.g. linkedin"
            />
          </div>

          <div className="col-span-1 md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Value to Fill</label>
            <input
              type="text"
              value={customFieldValue}
              onChange={(e) => setCustomFieldValue(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
              placeholder="e.g. https://linkedin.com/in/username"
            />
          </div>

          <div className="col-span-1 md:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Aliases (Comma Separated)</label>
            <input
              type="text"
              value={customFieldAliases}
              onChange={(e) => setCustomFieldAliases(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-655 focus:outline-none focus:border-brand-500 transition"
              placeholder="e.g. linkedin, linkedin profile, linkedin url, social url"
            />
            <p className="text-[9px] text-slate-600 mt-1">These strings match element IDs, names, labels, or placeholders on page forms.</p>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow glow-indigo transition duration-150"
          >
            Add Custom Field
          </button>
        </div>
      </form>

      {/* List of custom fields */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-300">Active Custom Fields</h3>
        
        {Object.keys(custom).length === 0 ? (
          <div className="p-6 border border-slate-900 rounded-xl text-center text-xs text-slate-500 italic">
            No custom fields added yet. Add items above to dynamically extend your profile!
          </div>
        ) : (
          <div className="border border-slate-900 rounded-xl overflow-hidden divide-y divide-slate-900">
            {Object.entries(custom).map(([key, val]) => {
              const defKey = `custom_${key}`;
              const def = definitions[defKey];
              
              return (
                <div key={key} className="p-4 bg-slate-900/10 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-indigo-300">
                        {key.charAt(0).toUpperCase() + key.slice(1)}
                      </span>
                      <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-500 font-mono px-1.5 py-0.5 rounded">
                        custom.{key}
                      </span>
                    </div>
                    
                    <p className="text-xs text-slate-300 mt-1 truncate font-mono">{val}</p>
                    
                    {def && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {def.aliases.map(a => (
                          <span key={a} className="text-[9px] bg-slate-950 text-slate-500 px-2 py-0.5 rounded border border-slate-900">
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => onRemove(key)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-900 rounded transition"
                    title="Delete custom field"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
