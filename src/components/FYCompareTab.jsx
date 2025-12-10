import React from 'react';
import { Bar } from 'react-chartjs-2';
import { fmtMoney } from '../utils';

export default function FYCompareTab({ fyCompareData }) {
    const { labels, data } = fyCompareData;

    const chartData = {
        labels,
        datasets: [{
            label: 'FY Total Sales',
            data,
            backgroundColor: '#3b82f6',
            borderRadius: 4,
        }]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            y: { grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
            x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        }
    };

    return (
        <section>
            <div className="card mb-4 h-80">
                <Bar data={chartData} options={chartOptions} />
            </div>
            <div className="card overflow-x-auto">
                <table className="table">
                    <thead><tr><th>FY</th><th>Total Sales</th></tr></thead>
                    <tbody>
                        {labels.map((l, i) => (
                            <tr key={l}>
                                <td>{l}</td>
                                <td>{fmtMoney(data[i])}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
