import React from 'react';

export default function Tabs({ activeTab, setActiveTab }) {
    const tabs = [
        { id: 'overview', label: 'Overview' },
        { id: 'fytable', label: 'Table' },
        { id: 'provider', label: 'Provider Breakdown' },
        { id: 'consultant', label: 'Consultant Breakdown' },
        { id: 'projection', label: 'Monthly Projections' },
        { id: 'fycompare', label: 'FY Compare' },
        { id: 'ar', label: 'AR' },
        { id: 'oldmis', label: 'OLD MIS' },
    ];

    return (
        <nav className="border-b border-slate-700 mb-4 flex gap-4 flex-wrap">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-3 transition-colors ${activeTab === tab.id
                            ? 'opacity-100 border-b-2 border-[#00f7b4] text-[#00f7b4]'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                >
                    {tab.label}
                </button>
            ))}
        </nav>
    );
}
