import React from 'react';
import { fmtMoney } from '../utils';

export default function ARTab({ arData }) {
    const { admission, migration } = arData;

    const buckets = [
        { key: "not_due", label: "Not Due" },
        { key: "upto_30", label: "Up to 30 Days" },
        { key: "more_30", label: "31–60 Days" },
        { key: "more_60", label: "61–90 Days" },
        { key: "more_90", label: "90+ Days" },
        { key: "total", label: "Total Receivable" }
    ];

    const renderTable = (data, title) => {
        if (!data) return <div className="card mb-6 p-4 text-slate-400">Loading {title}...</div>;

        const total = data.total || 0;

        return (
            <>
                <h2 className="text-xl font-semibold mb-3">{title}</h2>
                <div className="card mb-6 overflow-x-auto">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Aging Bucket</th>
                                <th>Amount (NPR)</th>
                                <th>% of Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {buckets.map(b => {
                                const val = data[b.key] || 0;
                                const pct = total ? ((val / total) * 100).toFixed(1) : "0.0";
                                return (
                                    <tr key={b.key}>
                                        <td>{b.label}</td>
                                        <td>{fmtMoney(val)}</td>
                                        <td>{pct}%</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </>
        );
    };

    return (
        <section>
            {renderTable(admission, "Admission Receivable")}
            {renderTable(migration, "Migration Receivable")}
        </section>
    );
}
