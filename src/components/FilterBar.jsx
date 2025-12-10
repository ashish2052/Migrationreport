import React from 'react';
import { prettyMonth } from '../utils';

export default function FilterBar({
    filters,
    setFilters,
    allFYs,
    allMonths,
    consultants,
    providers
}) {
    const handleChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    return (
        <section className="card mb-4">
            <div className="flex flex-wrap gap-4 items-end">

                <div>
                    <label className="block text-sm mb-1">View</label>
                    <select
                        value={filters.agg}
                        onChange={e => handleChange('agg', e.target.value)}
                        className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 focus:outline-none focus:border-[#00f7b4]"
                    >
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                    </select>
                    <div className="text-xs text-slate-400 mt-1">
                        Fiscal quarters: Q1 Jul–Sep, Q2 Oct–Dec...
                    </div>
                </div>

                <div>
                    <label className="block text-sm mb-1">Fiscal Year</label>
                    <select
                        value={filters.fy}
                        onChange={e => handleChange('fy', e.target.value)}
                        className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 focus:outline-none focus:border-[#00f7b4]"
                    >
                        {allFYs.map(fy => <option key={fy}>{fy}</option>)}
                    </select>
                </div>

                <div>
                    <label className="block text-xs mb-1 flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={filters.range}
                            onChange={e => handleChange('range', e.target.checked)}
                            className="mr-1"
                        />
                        Use custom range
                    </label>
                    <div className="flex gap-2">
                        <div>
                            <label className="block text-sm mb-1">From</label>
                            <select
                                value={filters.from}
                                disabled={!filters.range}
                                onChange={e => handleChange('from', e.target.value)}
                                className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 disabled:opacity-50"
                            >
                                {allMonths.map(m => (
                                    <option key={m} value={m}>{prettyMonth(m)}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm mb-1">To</label>
                            <select
                                value={filters.to}
                                disabled={!filters.range}
                                onChange={e => handleChange('to', e.target.value)}
                                className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 disabled:opacity-50"
                            >
                                {allMonths.map(m => (
                                    <option key={m} value={m}>{prettyMonth(m)}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-sm mb-1">Consultant</label>
                    <select
                        value={filters.cons}
                        onChange={e => handleChange('cons', e.target.value)}
                        className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                    >
                        {consultants.map(c => <option key={c}>{c}</option>)}
                    </select>
                </div>

                <div>
                    <label className="block text-sm mb-1">Provider Type</label>
                    <select
                        value={filters.prov}
                        onChange={e => handleChange('prov', e.target.value)}
                        className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                    >
                        {providers.map(p => <option key={p}>{p}</option>)}
                    </select>
                </div>

                <div className="ml-auto">
                    <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                        <input
                            type="checkbox"
                            className="scale-110"
                            // Logic for "Remember filters" can be handled in App effect
                            onChange={(e) => {
                                if (e.target.checked) localStorage.setItem("gs_remember", "true");
                                else localStorage.removeItem("gs_remember");
                            }}
                            defaultChecked={!!localStorage.getItem("gs_remember")}
                        />
                        Remember filters
                    </label>
                </div>

            </div>
        </section>
    );
}
