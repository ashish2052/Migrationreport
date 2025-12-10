import React, { useEffect, useState, useMemo } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import Header from './components/Header';
import Tabs from './components/Tabs';
import FilterBar from './components/FilterBar';
import KPICards from './components/KPICards';
import OverviewTab from './components/OverviewTab';
import TableTab from './components/TableTab';
import ProviderTab from './components/ProviderTab';
import ConsultantTab from './components/ConsultantTab';
import ProjectionTab from './components/ProjectionTab';
import FYCompareTab from './components/FYCompareTab';
import ARTab from './components/ARTab';

import {
    CLOUDFLARE_URL,
    AR_URL,
    fetchFresh,
    parseLooseDate,
    monthKey,
    fyLabelFromDate,
    monthsInFY,
    fyDateRange,
    groupBy,
    inRangeYM,
    sum,
    prevFY,
    qLabelFromYM
} from './utils';

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

function App() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [raw, setRaw] = useState([]);
    const [arData, setArData] = useState({ admission: null, migration: null });

    // Derived domains
    const [allMonths, setAllMonths] = useState([]);
    const [allFYs, setAllFYs] = useState([]);
    const [consultants, setConsultants] = useState([]);
    const [providers, setProviders] = useState([]);

    // Filters
    const [filters, setFilters] = useState({
        agg: 'monthly',
        fy: '',
        range: false,
        from: '',
        to: '',
        cons: 'All',
        prov: 'All'
    });

    const [activeTab, setActiveTab] = useState('overview');

    // Load Data
    useEffect(() => {
        async function loadData() {
            try {
                // Parallel fetch
                const [salesResp, arResp] = await Promise.all([
                    fetchFresh(CLOUDFLARE_URL),
                    fetchFresh(AR_URL)
                ]);

                const salesJson = await salesResp.json();
                const arJson = await arResp.json();

                // Process Sales Data
                const processed = salesJson.rows.map(r => {
                    const date = parseLooseDate(r[6]);
                    const sales = parseFloat(String(r[7]).replace(/[$,]/g, "")) || 0;
                    return {
                        date,
                        ym: date ? monthKey(date) : null,
                        sales,
                        consultant: r[8] || "All",
                        provider: r[5] || "All"
                    };
                }).filter(r => r.date);

                setRaw(processed);

                // Build Domains
                const months = new Set();
                const fys = new Set();
                const cons = new Set(["All"]);
                const prov = new Set(["All"]);

                processed.forEach(r => {
                    months.add(r.ym);
                    fys.add(fyLabelFromDate(r.date));
                    cons.add(r.consultant);
                    prov.add(r.provider);
                });

                const sortedMonths = Array.from(months).sort();
                const sortedFYs = Array.from(fys).sort();

                setAllMonths(sortedMonths);
                setAllFYs(sortedFYs);
                setConsultants(Array.from(cons).sort());
                setProviders(Array.from(prov).sort());

                // Initial Filters
                const saved = JSON.parse(localStorage.getItem("gs_filters") || "null");
                const latest = sortedMonths[sortedMonths.length - 1];
                const defaultFY = fyLabelFromDate(new Date(latest + "-01"));

                if (saved && localStorage.getItem("gs_remember")) {
                    setFilters(saved);
                } else {
                    const fyMonths = monthsInFY(defaultFY);
                    setFilters({
                        agg: 'monthly',
                        fy: defaultFY,
                        range: false,
                        from: fyMonths[0] || sortedMonths[0],
                        to: latest,
                        cons: 'All',
                        prov: 'All'
                    });
                }

                // AR Data
                setArData({
                    admission: arJson.admission_receivable,
                    migration: arJson.migration_receivable
                });

                setLoading(false);

            } catch (err) {
                console.error(err);
                setError("Error loading data. Please check your connection.");
                setLoading(false);
            }
        }

        loadData();
    }, []);

    // Persist Filters
    useEffect(() => {
        if (localStorage.getItem("gs_remember")) {
            localStorage.setItem("gs_filters", JSON.stringify(filters));
        }
    }, [filters]);

    // --- CALCULATION LOGIC ---

    const dashboardData = useMemo(() => {
        if (loading || raw.length === 0) return null;

        const { agg, fy, range, from, to, cons, prov } = filters;

        const fyR = fyDateRange(fy);
        const fyMonths = monthsInFY(fy);

        // Filter Predicate
        const passes = r =>
            (cons === "All" || r.consultant === cons) &&
            (prov === "All" || r.provider === prov);

        // Active Months / Range
        let activeMonths = [];
        if (range) {
            activeMonths = allMonths.filter(m => inRangeYM(m, from, to, allMonths));
        } else {
            activeMonths = fyMonths.slice(); // Copy
        }

        // Active Rows (for Charts/Tables)
        let rowsActive = [];
        if (range) {
            rowsActive = raw.filter(r => passes(r) && inRangeYM(r.ym, from, to, allMonths));
        } else {
            if (fyR) {
                rowsActive = raw.filter(r => passes(r) && r.date >= fyR.start && r.date <= fyR.end);
            }
        }

        // Group Data for Charts
        let grpData = {};
        if (agg === 'monthly') {
            // Ensure all active months exist in grpData even if empty
            grpData = groupBy(rowsActive, r => r.ym);
        } else {
            // Quarterly
            // We need to map activeMonths to Quarters
            const quarters = Array.from(new Set(activeMonths.map(qLabelFromYM)));
            // Re-map activeMonths to be the quarters for the chart labels
            activeMonths = quarters;
            grpData = groupBy(rowsActive, r => qLabelFromYM(r.ym));
        }

        // --- KPI CALCULATIONS ---
        const totalAll = sum(raw.filter(passes), "sales");
        const selPeriod = sum(rowsActive, "sales");

        // Last FY
        const lastFY = prevFY(fy);
        const lastR = fyDateRange(lastFY);
        let lastFYTotal = 0;
        if (lastR) {
            lastFYTotal = sum(
                raw.filter(r => passes(r) && r.date >= lastR.start && r.date <= lastR.end),
                "sales"
            );
        }

        // YTD Logic
        // "YTD" is based on the selected FY, up to the last "complete" month of data available in the dataset?
        // Or just up to current month? Original logic:
        // "lastComplete = m if sum > 0".
        // "k = index of lastComplete + 1"

        // We need to look at the WHOLE dataset to find the "latest available month" to define YTD boundary?
        // Or just within the selected FY?
        // Original code: `fyMonths.forEach(m => { if (sum(byMonth[m]) > 0) lastComplete = m; })`
        // This implies YTD is calculated based on months that HAVE data in the selected FY.

        const fyRows = raw.filter(r => passes(r) && r.date >= fyR?.start && r.date <= fyR?.end);
        const byMonth = groupBy(fyRows, r => r.ym);

        let lastComplete = null;
        fyMonths.forEach(m => {
            if (sum(byMonth[m] || [], "sales") > 0) lastComplete = m;
        });

        const k = lastComplete ? fyMonths.indexOf(lastComplete) + 1 : 0;

        const ytdThis = fyMonths.slice(0, k)
            .reduce((a, m) => a + (sum(byMonth[m] || [], "sales") || 0), 0);

        let ytdLast = 0;
        if (lastR) {
            const lastFYrows = raw.filter(r => passes(r) && r.date >= lastR.start && r.date <= lastR.end);
            const lastByMonth = groupBy(lastFYrows, r => r.ym);
            const lastFYMonths = monthsInFY(lastFY);
            ytdLast = lastFYMonths.slice(0, k)
                .reduce((a, m) => a + (sum(lastByMonth[m] || [], "sales") || 0), 0);
        }

        const ytdDelta = ytdLast > 0 ? ((ytdThis - ytdLast) / ytdLast) * 100 : null;

        // Projection
        // Avg of completed months * remaining months + YTD
        const nonzero = fyMonths.slice(0, k)
            .map(m => sum(byMonth[m] || [], "sales"))
            .filter(v => v > 0);

        const avg = (nonzero.length ? nonzero.reduce((a, b) => a + b, 0) : 0) / (nonzero.length || 1);
        const projection = ytdThis + (12 - k) * avg;

        // PoP (Period over Period)
        // Based on "activeMonths" (which might be quarters or months)
        // Last item vs 2nd to last item in the current view
        let popVal = 0;
        let popPrev = 0;

        if (activeMonths.length >= 1) {
            const last = activeMonths[activeMonths.length - 1];
            popVal = sum(grpData[last] || [], "sales");

            if (activeMonths.length >= 2) {
                const prev = activeMonths[activeMonths.length - 2];
                popPrev = sum(grpData[prev] || [], "sales");
            }
        }

        const popDelta = popPrev > 0 ? ((popVal - popPrev) / popPrev) * 100 : null;

        // --- PROVIDER DATA ---
        const provSumMap = {};
        const provCntMap = {};
        rowsActive.forEach(r => {
            provSumMap[r.provider] = (provSumMap[r.provider] || 0) + r.sales;
            provCntMap[r.provider] = (provCntMap[r.provider] || 0) + 1;
        });
        const provLabels = Object.keys(provSumMap).sort();
        const provData = provLabels.map(k => provSumMap[k]);
        const provCounts = provLabels.map(k => provCntMap[k]);

        // --- CONSULTANT DATA ---
        const consSumMap = {};
        const consCntMap = {};
        rowsActive.forEach(r => {
            consSumMap[r.consultant] = (consSumMap[r.consultant] || 0) + r.sales;
            consCntMap[r.consultant] = (consCntMap[r.consultant] || 0) + 1;
        });
        const consLabels = Object.keys(consSumMap).sort((a, b) => (consSumMap[b] - consSumMap[a]) || a.localeCompare(b));
        const consData = consLabels.map(k => consSumMap[k]);
        const consCounts = consLabels.map(k => consCntMap[k]);

        // Detailed Consultant Data
        const detail = {};
        rowsActive.forEach(r => {
            const c = r.consultant;
            const p = r.provider;
            let cat = "OTHER";
            if (p.toUpperCase().includes("HE")) cat = "HE";
            else if (p.toUpperCase().includes("VET")) cat = "VET";
            else if (p.toUpperCase().includes("PY")) cat = "PY";

            if (!detail[c]) {
                detail[c] = { t_coe: 0, t_sales: 0, he_coe: 0, he_sales: 0, vet_coe: 0, vet_sales: 0, py_coe: 0, py_sales: 0 };
            }
            detail[c].t_coe++;
            detail[c].t_sales += r.sales;

            if (cat === "HE") { detail[c].he_coe++; detail[c].he_sales += r.sales; }
            else if (cat === "VET") { detail[c].vet_coe++; detail[c].vet_sales += r.sales; }
            else if (cat === "PY") { detail[c].py_coe++; detail[c].py_sales += r.sales; }
        });

        const detailRows = Object.keys(detail).map(c => ({ name: c, ...detail[c] }));
        // Calculate totals for detail table
        const detailTotals = { t_coe: 0, t_sales: 0, he_coe: 0, he_sales: 0, vet_coe: 0, vet_sales: 0, py_coe: 0, py_sales: 0 };
        detailRows.forEach(d => {
            detailTotals.t_coe += d.t_coe;
            detailTotals.t_sales += d.t_sales;
            detailTotals.he_coe += d.he_coe;
            detailTotals.he_sales += d.he_sales;
            detailTotals.vet_coe += d.vet_coe;
            detailTotals.vet_sales += d.vet_sales;
            detailTotals.py_coe += d.py_coe;
            detailTotals.py_sales += d.py_sales;
        });

        // Underperformers
        const consTotal = consData.reduce((a, b) => a + b, 0) || 1;
        const consAvg = consTotal / (consLabels.length || 1);
        const underperformers = consLabels
            .filter(l => consSumMap[l] < 0.5 * consAvg)
            .map(l => ({ name: l, sales: consSumMap[l] }));

        // --- PROJECTION DATA (Tab) ---
        // The projection tab shows the selected FY months, with actuals where available, and projected avg for the rest.
        const projLabels = fyMonths;
        const projActual = fyMonths.map(m => sum(byMonth[m] || [], "sales"));
        // If month is "completed" (part of k), use 0 for projection (or null?). Original used 0.
        // If month is future, use avg.
        const projValues = fyMonths.map((m, i) => i < k ? 0 : avg);

        // --- FY COMPARE DATA ---
        const fyTotals = {};
        raw.forEach(r => {
            const f = fyLabelFromDate(r.date);
            fyTotals[f] = (fyTotals[f] || 0) + r.sales;
        });
        const fyCompLabels = Object.keys(fyTotals).sort();
        const fyCompData = fyCompLabels.map(l => fyTotals[l]);

        return {
            kpi: {
                totalAll,
                selPeriod,
                lastFY: lastFYTotal,
                ytdThis,
                ytdLast,
                ytdDelta,
                ytdMonths: k,
                projection,
                popVal,
                popDelta,
                popLabel: agg === 'quarterly' ? 'QoQ' : 'MoM'
            },
            activeMonths,
            rowsActive,
            grpData,
            providerData: { labels: provLabels, data: provData, counts: provCounts },
            consultantData: { labels: consLabels, data: consData, counts: consCounts },
            detailedConsultantData: { rows: detailRows, totals: detailTotals },
            underperformers,
            projectionData: { labels: projLabels, actual: projActual, projected: projValues, avg },
            fyCompareData: { labels: fyCompLabels, data: fyCompData }
        };

    }, [loading, raw, filters, allMonths]);

    if (loading) return <div className="p-10 text-center">Loading Dashboard...</div>;
    if (error) return <div className="p-10 text-center text-red-500">{error}</div>;
    if (!dashboardData) return null;

    const handleExport = () => {
        // Simple CSV export of current "rowsActive" or the table view?
        // Original exported "Current Table".
        // We can just export the raw rows active for now, or build a specific CSV based on active tab.
        // Let's export rowsActive as a base.
        const header = ["Date", "Month", "Consultant", "Provider", "Sales"];
        const csvRows = [
            header.join(","),
            ...dashboardData.rowsActive.map(r =>
                `"${r.date.toISOString().split('T')[0]}","${r.ym}","${r.consultant}","${r.provider}",${r.sales}`
            )
        ];
        const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "sales_data.csv";
        a.click();
    };

    const handleReset = () => {
        localStorage.removeItem("gs_filters");
        window.location.reload();
    };

    return (
        <div className="max-w-7xl mx-auto px-4 py-6">
            <Header onReset={handleReset} onExport={handleExport} />

            <FilterBar
                filters={filters}
                setFilters={setFilters}
                allFYs={allFYs}
                allMonths={allMonths}
                consultants={consultants}
                providers={providers}
            />

            <KPICards kpiData={dashboardData.kpi} />

            <Tabs activeTab={activeTab} setActiveTab={setActiveTab} />

            {activeTab === 'overview' && (
                <OverviewTab
                    agg={filters.agg}
                    activeMonths={dashboardData.activeMonths}
                    rowsActive={dashboardData.rowsActive}
                    grpData={dashboardData.grpData}
                    providerData={dashboardData.providerData}
                    consultantData={dashboardData.consultantData}
                />
            )}

            {activeTab === 'fytable' && (
                <TableTab
                    agg={filters.agg}
                    activeMonths={dashboardData.activeMonths}
                    grpData={dashboardData.grpData}
                />
            )}

            {activeTab === 'provider' && (
                <ProviderTab providerData={dashboardData.providerData} />
            )}

            {activeTab === 'consultant' && (
                <ConsultantTab
                    consultantData={dashboardData.consultantData}
                    detailedConsultantData={dashboardData.detailedConsultantData}
                    underperformers={dashboardData.underperformers}
                />
            )}

            {activeTab === 'projection' && (
                <ProjectionTab projectionData={dashboardData.projectionData} />
            )}

            {activeTab === 'fycompare' && (
                <FYCompareTab fyCompareData={dashboardData.fyCompareData} />
            )}

            {activeTab === 'ar' && (
                <ARTab arData={arData} />
            )}

            {activeTab === 'oldmis' && (
                <div className="card p-8 text-center text-slate-400">
                    Old MIS Data (Coming Soon)
                </div>
            )}

        </div>
    );
}

export default App;
