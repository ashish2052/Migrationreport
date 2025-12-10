import React from 'react';
import { fmtMoney } from '../utils';

export default function KPICards({ kpiData }) {
    const {
        totalAll,
        selPeriod,
        lastFY,
        ytdThis,
        ytdLast,
        ytdDelta,
        ytdMonths,
        projection,
        popVal,
        popDelta,
        popLabel
    } = kpiData;

    const renderBadge = (val, suffix = '') => {
        if (val == null) return <span className="badge bg-slate-800 text-slate-400">n/a</span>;
        const isPos = val >= 0;
        const color = isPos ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400';
        return (
            <span className={`badge ${color} ml-2`}>
                {isPos ? '+' : ''}{val.toFixed(1)}% {suffix}
            </span>
        );
    };

    return (
        <section className="grid-cards mb-6">

            <div className="card">
                <div className="text-2xl font-semibold">{fmtMoney(totalAll)}</div>
                <div className="text-sm text-slate-400">Total Sales (till date)</div>
            </div>

            <div className="card">
                <div className="text-2xl font-semibold">{fmtMoney(selPeriod)}</div>
                <div className="text-sm text-slate-400">Selected Period</div>
            </div>

            <div className="card">
                <div className="text-2xl font-semibold">{fmtMoney(lastFY)}</div>
                <div className="text-sm text-slate-400">Last FY</div>
            </div>

            <div className="card">
                <div className="text-2xl font-semibold">
                    {fmtMoney(ytdThis)}
                    {renderBadge(ytdDelta)}
                </div>
                <div className="text-sm text-slate-400">
                    <span>YTD ({ytdMonths} mo)</span> vs Last FY YTD
                </div>
                <div className="text-xs text-slate-500 mt-1">
                    Last FY YTD: {fmtMoney(ytdLast)}
                </div>
            </div>

            <div className="card">
                <div className="text-2xl font-semibold">{fmtMoney(projection)}</div>
                <div className="text-sm text-slate-400">Projected FY</div>
            </div>

            <div className="card">
                <div className="text-2xl font-semibold">
                    {fmtMoney(popVal)}
                    {renderBadge(popDelta, popLabel)}
                </div>
                <div className="text-sm text-slate-400">Period-over-Period</div>
            </div>

        </section>
    );
}
