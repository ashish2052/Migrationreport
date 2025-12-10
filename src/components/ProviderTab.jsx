import React from 'react';
import { Bar } from 'react-chartjs-2';
import { fmtMoney } from '../utils';

export default function ProviderTab({ providerData }) {
    const { labels, data, counts } = providerData;
    const total = data.reduce((a, b) => a + b, 0) || 1;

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
                    <thead>
                        <tr>
                            <th>Provider Type</th>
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
        </section>
    );
}
