import React from 'react';
import { Bar } from 'react-chartjs-2';
import { fmtMoney } from '../utils';

export default function ConsultantTab({ consultantData, detailedConsultantData, underperformers }) {
    const { labels, data, counts } = consultantData;
    const total = data.reduce((a, b) => a + b, 0) || 1;
    const avg = total / (labels.length || 1);

    const chartData = {
        labels,
        datasets: [{
            label: 'Net Sales',
            data,
            backgroundColor: '#3b82f6',
            borderRadius: 4,
        }]
    };

    const chartOptions = {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
            y: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        }
    };

    return (
        <section>
            <div className="card mb-4 h-[600px]">
                <Bar data={chartData} options={chartOptions} />
            </div>

            {/* DETAILED CONSULTANT SALES */}
            <div className="card mt-4 overflow-x-auto">
                <h3 className="font-semibold mb-2">Detailed Consultant Sales (HE / VET / PY)</h3>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Sales Team</th>
                            <th colSpan="2" className="text-center border-l border-slate-700">Total</th>
                            <th colSpan="2" className="text-center border-l border-slate-700">HE</th>
                            <th colSpan="2" className="text-center border-l border-slate-700">VET</th>
                            <th colSpan="2" className="text-center border-l border-slate-700">PY</th>
                        </tr>
                        <tr>
                            <th></th>
                            <th className="border-l border-slate-700">No of CoE</th><th>Gross Sales</th>
                            <th className="border-l border-slate-700">No of CoE</th><th>Gross Sales</th>
                            <th className="border-l border-slate-700">No of CoE</th><th>Gross Sales</th>
                            <th className="border-l border-slate-700">No of CoE</th><th>Gross Sales</th>
                        </tr>
                    </thead>
                    <tbody>
                        {detailedConsultantData.rows.map((row) => (
                            <tr key={row.name}>
                                <td>{row.name}</td>
                                <td className="border-l border-slate-700">{row.t_coe}</td>
                                <td>{fmtMoney(row.t_sales)}</td>
                                <td className="border-l border-slate-700">{row.he_coe}</td>
                                <td>{fmtMoney(row.he_sales)}</td>
                                <td className="border-l border-slate-700">{row.vet_coe}</td>
                                <td>{fmtMoney(row.vet_sales)}</td>
                                <td className="border-l border-slate-700">{row.py_coe}</td>
                                <td>{fmtMoney(row.py_sales)}</td>
                            </tr>
                        ))}
                        <tr className="font-bold border-t-2 border-slate-600">
                            <td>Total</td>
                            <td className="border-l border-slate-700">{detailedConsultantData.totals.t_coe}</td>
                            <td>{fmtMoney(detailedConsultantData.totals.t_sales)}</td>
                            <td className="border-l border-slate-700">{detailedConsultantData.totals.he_coe}</td>
                            <td>{fmtMoney(detailedConsultantData.totals.he_sales)}</td>
                            <td className="border-l border-slate-700">{detailedConsultantData.totals.vet_coe}</td>
                            <td>{fmtMoney(detailedConsultantData.totals.vet_sales)}</td>
                            <td className="border-l border-slate-700">{detailedConsultantData.totals.py_coe}</td>
                            <td>{fmtMoney(detailedConsultantData.totals.py_sales)}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* CONSULTANT TOTAL TABLE */}
            <div className="card mt-4 overflow-x-auto">
                <h3 className="font-semibold mb-2">Consultant Summary</h3>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Consultant</th>
                            <th>Net Sales</th>
                            <th>COE Count</th>
                            <th>Share %</th>
                        </tr>
                    </thead>
                    <tbody>
                        {labels.map((l, i) => (
                            <tr key={l}>
                                <td>{l}</td>
                                <td>{fmtMoney(data[i])}</td>
                                <td>{counts[i]}</td>
                                <td>{((data[i] / total) * 100).toFixed(1)}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* UNDERPERFORMERS */}
            <div className="card mt-4 overflow-x-auto">
                <h3 className="font-semibold mb-2">Underperformers</h3>
                <table className="table">
                    <thead><tr><th>Consultant</th><th>Sales</th><th>vs Avg</th></tr></thead>
                    <tbody>
                        {underperformers.map(u => (
                            <tr key={u.name}>
                                <td>{u.name}</td>
                                <td>{fmtMoney(u.sales)}</td>
                                <td>{((u.sales / (avg || 1)) * 100).toFixed(0)}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

        </section>
    );
}
