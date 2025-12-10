import React from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { prettyMonth, sum, fmtMoney } from '../utils';

export default function OverviewTab({
    agg,
    activeMonths,
    rowsActive,
    grpData, // { [label]: [rows] }
    providerData, // { labels, data }
    consultantData // { labels, data }
}) {

    // Prepare Monthly/Quarterly Chart Data
    const labels = activeMonths.map(m => agg === 'monthly' ? prettyMonth(m) : m);
    const data = activeMonths.map(m => sum(grpData[m] || [], "sales"));

    const chartData = {
        labels,
        datasets: [{
            label: 'Net Sales',
            data: data,
            backgroundColor: '#3b82f6',
            borderRadius: 4,
        }]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            y: {
                grid: { color: '#334155' },
                ticks: { color: '#94a3b8' }
            },
            x: {
                grid: { display: false },
                ticks: { color: '#94a3b8' }
            }
        }
    };

    // Provider Pie Data
    const provChartData = {
        labels: providerData.labels,
        datasets: [{
            data: providerData.data,
            backgroundColor: [
                '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'
            ],
            borderWidth: 0
        }]
    };

    // Consultant Pie Data (Top 5 + Others?)
    // The original showed all in a pie? No, original had "chartConsultantPie" in Overview.
    // Wait, original HTML: <div class="card"><canvas id="chartConsultantPie"></canvas></div>
    // But logic for `chartConsultantPie` was NOT in `renderConsultant`?
    // Ah, `renderConsultant` had `charts.consultant` (Bar) but `renderAll` had `charts.consultantPie`?
    // Actually, looking at original code:
    // `renderProvider` created `charts.providerPie`.
    // `renderConsultant` created `charts.consultant` (Bar).
    // `renderAll` HTML structure:
    // <div class="grid-cards" ...>
    //   <div class="card"><canvas id="chartProviderPie"></canvas></div>
    //   <div class="card"><canvas id="chartConsultantPie"></canvas></div>
    // </div>
    // BUT `renderConsultant` function NEVER created `chartConsultantPie`. It created `chartConsultant` (Bar) in `#tab-consultant`.
    // So `chartConsultantPie` in Overview was EMPTY in the original code?
    // Let's check `renderConsultant` again.
    // `charts.consultant = new Chart(...)` -> `#chartConsultant` (in tab-consultant).
    // There is NO code creating `#chartConsultantPie`.
    // So the original dashboard had an empty card in Overview?
    // I will implement a Consultant Pie chart there to make it better.

    const consChartData = {
        labels: consultantData.labels.slice(0, 10), // Top 10
        datasets: [{
            data: consultantData.data.slice(0, 10),
            backgroundColor: [
                '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'
            ],
            borderWidth: 0
        }]
    };

    return (
        <section>
            <div className="card mb-4 h-80">
                <Bar data={chartData} options={chartOptions} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card h-80 flex flex-col items-center justify-center">
                    <h3 className="text-sm text-slate-400 mb-2 w-full text-left">Provider Share</h3>
                    <div className="w-full h-full">
                        <Doughnut data={provChartData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }} />
                    </div>
                </div>
                <div className="card h-80 flex flex-col items-center justify-center">
                    <h3 className="text-sm text-slate-400 mb-2 w-full text-left">Consultant Share (Top 10)</h3>
                    <div className="w-full h-full">
                        <Doughnut data={consChartData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }} />
                    </div>
                </div>
            </div>
        </section>
    );
}
