import React from 'react';
import { prettyMonth, sum, fmtMoney } from '../utils';

export default function TableTab({ agg, activeMonths, grpData }) {
    return (
        <section>
            <div className="card overflow-x-auto">
                <table className="table">
                    <thead>
                        <tr>
                            <th>{agg === 'monthly' ? 'Month' : 'Quarter'}</th>
                            <th>Net Sales</th>
                            <th>COE Count</th>
                            <th>Avg / COE</th>
                            <th># Records</th>
                        </tr>
                    </thead>
                    <tbody>
                        {activeMonths.map(m => {
                            const arr = grpData[m] || [];
                            const s = sum(arr, "sales");
                            const coe = arr.length; // Assuming 1 record = 1 COE as per original logic

                            return (
                                <tr key={m}>
                                    <td>{agg === 'monthly' ? prettyMonth(m) : m}</td>
                                    <td>{fmtMoney(s)}</td>
                                    <td>{coe}</td>
                                    <td>{fmtMoney(coe ? (s / coe) : 0)}</td>
                                    <td>{arr.length}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
