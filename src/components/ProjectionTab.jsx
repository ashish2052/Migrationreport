import React from 'react';
import { Bar } from 'react-chartjs-2';
import { prettyMonth, fmtMoney } from '../utils';

export default function ProjectionTab({ projectionData }) {
    const { labels, actual, projected, avg } = projectionData;

    const chartData = {
        labels: labels.map(prettyMonth),
        datasets: [
            {
                label: 'Actual',
                data: actual,
                backgroundColor: '#3b82f6',
                order: 1
            },
            {
                label: 'Projected',
                data: projected,
                backgroundColor: '#64748b', // Slate-500
                order: 2
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: true, labels: { color: '#94a3b8' } } },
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
                        <tr><th>Month</th><th>Actual</th><th>Projected</th></tr>
                    </thead>
                    <tbody>
                        {labels.map((m, i) => (
                            <tr key={m}>
                                <td>{prettyMonth(m)}</td>
                                <td>{actual[i] > 0 ? fmtMoney(actual[i]) : '-'}</td>
                                <td>{projected[i] > 0 ? fmtMoney(projected[i]) : '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-400 mt-2">
                Projection = average of completed months applied to remaining months.
            </p>
        </section>
    );
}
