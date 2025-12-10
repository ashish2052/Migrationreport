import React from 'react';

export default function Header({ onReset, onExport }) {
    return (
        <header className="mb-6 flex items-start justify-between gap-4">
            <div>
                <h1 className="text-2xl font-bold">Global Select — FY Sales Dashboard</h1>
                <p className="text-slate-400 text-sm">
                    Cloudflare-powered Sales Dashboard (Sales-Only Version)
                </p>
            </div>
            <div className="flex gap-2">
                <button onClick={onReset} className="btn-ghost">Reset Filters</button>
                <button onClick={onExport} className="btn-ghost">Export Current Table (CSV)</button>
            </div>
        </header>
    );
}
