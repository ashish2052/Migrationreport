
const { useState, useEffect, useMemo } = React;
const { BarChart, Bar, XAxis, YAxis, Tooltip: RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } = Recharts;
const { Upload, FileText, Loader2, DollarSign, Users, TrendingUp, Save, Trash2, LayoutDashboard, Sheet } = lucide;

// --- UTILS & PARSING ---

const KNOWN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const parseReference = (refString) => {
    if (!refString) return { sales: 'Unknown', rma: 'N/A', migration: 'N/A', support: 'N/A', type: 'Normal' };

    // Clean string
    const ref = refString.toString().trim();

    // Exceptions
    if (ref.toLowerCase().includes('transfer from') || ref.toLowerCase().includes('global select')) {
        return { sales: 'Other Income', rma: 'N/A', migration: 'N/A', support: 'N/A', type: 'Other' };
    }

    const parts = ref.split('/').map(s => s.trim());

    return {
        sales: parts[0] ? parts[0] : 'Unknown',
        rma: parts[1] ? parts[1] : 'N/A',
        migration: parts[2] ? parts[2] : 'N/A',
        support: parts[3] ? parts[3] : 'N/A',
        type: 'Normal'
    };
};

// Excel Date to JS Date
const excelDateToJSDate = (serial) => {
    if (!serial) return new Date();
    // Excel base date is Dec 30 1899
    const utc_days = Math.floor(serial - 25569);
    const utc_value = utc_days * 86400;
    const date_info = new Date(utc_value * 1000);
    return date_info;
}

const formatDate = (dateObj) => {
    if (!dateObj) return '';
    if (typeof dateObj === 'string') return dateObj; // Already string
    return dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// --- IDB PERSISTENCE ---
const DB_NAME = 'SalesDashboardDB';
const STORE_NAME = 'datasets';

const saveToDB = (data) => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = (event) => {
            const db = event.target.result;
            const tx = db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            store.put(data, 'currentData');
            resolve('Saved');
        };
        request.onerror = (e) => reject(e);
    });
};

const loadFromDB = () => {
    return new Promise((resolve) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = (e) => e.target.result.createObjectStore(STORE_NAME);
        request.onsuccess = (event) => {
            const db = event.target.result;
            const tx = db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const req = store.get('currentData');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        };
        request.onerror = () => resolve(null);
    });
};

const clearDB = () => {
    return new Promise((resolve) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onsuccess = (event) => {
            const db = event.target.result;
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).clear();
            resolve();
        }
    })
};


// --- COMPONENTS ---

const Card = ({ title, value, sub, icon: Icon, color = "text-white" }) => (
    <div className="glass-card p-6 rounded-xl flex items-start justify-between">
        <div>
            <p className="text-gray-400 text-sm font-medium mb-1">{title}</p>
            <h3 className="text-2xl font-bold text-white mb-1">{value}</h3>
            {sub && <p className="text-xs text-gray-500">{sub}</p>}
        </div>
        <div className={`p-3 rounded-lg bg-opacity-10 ${color.replace('text', 'bg')}`}>
            <Icon className={`w-6 h-6 ${color}`} />
        </div>
    </div>
);

// --- MAIN APP ---

const App = () => {
    const [data, setData] = useState(null); // { accrual: [], cash: [] }
    const [loading, setLoading] = useState(false);
    const [view, setView] = useState('dashboard'); // dashboard, table
    const [basis, setBasis] = useState('Accrual'); // Accrual, Cash
    const [filterPersonType, setFilterPersonType] = useState('Sales'); // Sales, RMA, Migration, Support
    const [isDrillDown, setIsDrillDown] = useState(false);

    // Load data on mount
    useEffect(() => {
        loadFromDB().then(saved => {
            if (saved) setData(saved);
        });

        // Lucide icons
        lucide.createIcons();
    }, []);

    const processExcel = async (file) => {
        setLoading(true);
        const reader = new FileReader();
        reader.onload = async (e) => {
            const ab = e.target.result;
            const wb = XLSX.read(ab, { type: 'array' });

            let accrualData = [];
            let cashData = [];

            // Loop sheets to find Accrual vs Cash
            // If explicit names not found, assume Sheet 1 = Accrual, Sheet 2 = Cash (or ask user? defaulting to simple heuristic first)

            wb.SheetNames.forEach(sheetName => {
                const ws = wb.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(ws, { header: 1 }); // Array of arrays

                // Find Header Row (look for 'Date', 'Reference', 'Gross' or 'Debit'/'Credit')
                let headerRowIdx = -1;
                let isAccrual = sheetName.toLowerCase().includes('accrual');
                let isCash = sheetName.toLowerCase().includes('cash');

                // Scan first 20 rows for "Accrual Basis" or "Cash Basis" text in cell A1/description
                // And find the header row
                for (let i = 0; i < Math.min(20, jsonData.length); i++) {
                    const rowStr = (jsonData[i] || []).join(' ').toLowerCase();
                    if (rowStr.includes('accrual basis')) isAccrual = true;
                    if (rowStr.includes('cash basis')) isCash = true;

                    if (jsonData[i] && jsonData[i].includes('Date') && jsonData[i].includes('Reference')) {
                        headerRowIdx = i;
                    }
                }

                if (headerRowIdx === -1) return; // Skip invalid sheets

                const headers = jsonData[headerRowIdx];
                const rows = jsonData.slice(headerRowIdx + 1);

                const colMap = {};
                headers.forEach((h, idx) => {
                    if (typeof h === 'string') colMap[h.toLowerCase()] = idx;
                });

                const sheetRows = rows.map(r => {
                    const dateVal = r[colMap['date']];
                    // Skip empty rows
                    if (!dateVal) return null;

                    const ref = r[colMap['reference']];
                    const credit = r[colMap['credit']] || 0;
                    const debit = r[colMap['debit']] || 0;
                    const gross = r[colMap['gross']] || (credit - debit); // Simple fallback

                    // Parse Amount (handle strings like "1,200.00")
                    let amount = typeof gross === 'number' ? gross : parseFloat(String(gross).replace(/,/g, ''));
                    if (isNaN(amount)) amount = 0;

                    // Parse Ref
                    const people = parseReference(ref);

                    // Parse Date
                    let jsDate;
                    if (typeof dateVal === 'number') jsDate = excelDateToJSDate(dateVal);
                    else jsDate = new Date(dateVal); // Try parsing string

                    const month = jsDate.toLocaleString('default', { month: 'short' });
                    const year = jsDate.getFullYear();

                    return {
                        id: Math.random().toString(36).substr(2, 9),
                        date: jsDate,
                        dateStr: formatDate(jsDate),
                        month,
                        year,
                        monthYear: `${month} ${year}`,
                        reference: ref,
                        amount,
                        people,
                        description: r[colMap['description']] || ''
                    };
                }).filter(Boolean);

                if (isCash) cashData = [...cashData, ...sheetRows];
                else accrualData = [...accrualData, ...sheetRows];
                // Default to Accrual if unknown? Or maybe split logic? 
                // If the user's file has generic names, the text-scanning above hopefully caught it.
                // If both empty, maybe assign based on Sheet Index ? 0=Acc, 1=Cash
            });

            // Fallback if autodetection failed (e.g. sheet names are "Sheet1")
            if (accrualData.length === 0 && cashData.length === 0 && wb.SheetNames.length > 0) {
                // Try read first sheet as Accrual
                // This is risky but better than nothing.
                // Ideally we'd add a "Select Sheet" UI. For now, let's assume standard Xero export structure.
            }

            const processed = { accrual: accrualData, cash: cashData };
            setData(processed);
            saveToDB(processed);
            setLoading(false);
        };
        reader.readAsArrayBuffer(file);
    };

    const handleMockData = () => {
        setLoading(true);
        setTimeout(() => {
            // Generate some consistent mock data
            const generate = (count, type) => {
                return Array.from({ length: count }).map((_, i) => {
                    const refs = ["Santosh", "Santosh/Beya", "Sabina/Sabina/Swostika", "Transfer from Global Select", "Rabeea/Beya/Sushant"];
                    const ref = refs[Math.floor(Math.random() * refs.length)];
                    const amt = Math.floor(Math.random() * 5000) + 500;
                    const m = KNOWN_MONTHS[Math.floor(Math.random() * 12)];

                    // Mock Date
                    const d = new Date(`2025 ${m} 15`);

                    return {
                        id: i,
                        date: d,
                        dateStr: formatDate(d),
                        month: m,
                        year: 2025,
                        monthYear: `${m} 2025`,
                        reference: ref,
                        amount: amt,
                        people: parseReference(ref),
                        description: `Mock Item ${i}`
                    };
                });
            };

            const mock = { accrual: generate(150, 'Accrual'), cash: generate(120, 'Cash') };
            setData(mock);
            saveToDB(mock);
            setLoading(false);
        }, 800);
    };

    const handleClear = () => {
        clearDB().then(() => setData(null));
    };

    // --- AGGREGATION ---
    const activeData = basis === 'Accrual' ? (data?.accrual || []) : (data?.cash || []);

    const stats = useMemo(() => {
        if (!activeData.length) return null;

        const total = activeData.reduce((sum, item) => sum + item.amount, 0);

        // Monthly Trend
        const monthly = {};
        activeData.forEach(item => {
            const k = item.monthYear; // or just month if single year
            if (!monthly[k]) monthly[k] = 0;
            monthly[k] += item.amount;
        });
        const chartData = Object.entries(monthly).map(([name, val]) => ({ name, value: val })).sort((a, b) => {
            // Rough sort by month? 
            // Better: use date obj logic if needed. keeping it simple.
            return 0;
        });

        // Personnel Breakdown (based on filter)
        // filterPersonType (Sales, RMA, Migration, Support)
        const personnel = {};
        activeData.forEach(item => {
            let name = item.people[filterPersonType.toLowerCase()];
            if (!name) name = "N/A";
            if (!personnel[name]) personnel[name] = 0;
            personnel[name] += item.amount;
        });
        const personnelData = Object.entries(personnel).map(([name, val]) => ({ name, value: val })).sort((a, b) => b.value - a.value);

        return { total, chartData, personnelData };
    }, [activeData, filterPersonType]);


    // --- RENDER ---

    if (!data) {
        return (
            <div className="flex flex-col items-center justify-center h-screen w-full bg-darkBg relative overflow-hidden">
                <div className="absolute inset-0 bg-primary opacity-5 blur-[100px]"></div>
                <div className="z-10 text-center space-y-8 max-w-lg w-full px-6">
                    <div className="space-y-2">
                        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
                            Sales Dashboard
                        </h1>
                        <p className="text-gray-400">Accrual & Cash Basis Intelligence</p>
                    </div>

                    <div className="glass-panel p-10 rounded-2xl border-dashed border-2 border-gray-700 hover:border-primary transition-colors cursor-pointer relative group"
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => {
                            e.preventDefault();
                            if (e.dataTransfer.files[0]) processExcel(e.dataTransfer.files[0]);
                        }}>
                        <input type="file" onChange={e => e.target.files[0] && processExcel(e.target.files[0])}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />

                        <div className="flex flex-col items-center space-y-4">
                            <div className="p-4 bg-primary bg-opacity-10 rounded-full text-primary group-hover:scale-110 transition-transform">
                                {loading ? <Loader2 className="animate-spin w-8 h-8" /> : <Upload className="w-8 h-8" />}
                            </div>
                            <div>
                                <p className="text-lg font-medium text-white">Drop your Xero Excel file here</p>
                                <p className="text-sm text-gray-500 mt-2">Supports .xlsx and .xls</p>
                            </div>
                        </div>
                    </div>

                    <button onClick={handleMockData} className="text-sm text-gray-500 underline hover:text-white">
                        Use Mock Data (Demo)
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen w-full bg-darkBg text-white">
            {/* Sidebar */}
            <div className="w-64 glass-panel border-r border-gray-800 flex flex-col p-4 space-y-8 z-20">
                <div className="flex items-center space-x-2 px-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center font-bold">SD</div>
                    <span className="font-bold text-lg tracking-tight">SalesDash</span>
                </div>

                <div className="space-y-1">
                    <button onClick={() => setBasis('Accrual')}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${basis === 'Accrual' ? 'bg-primary text-white shadow-lg shadow-blue-900/50' : 'text-gray-400 hover:bg-white/5'}`}>
                        <FileText size={18} />
                        <span>Accrual Basis</span>
                    </button>
                    <button onClick={() => setBasis('Cash')}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${basis === 'Cash' ? 'bg-secondary text-white shadow-lg shadow-green-900/50' : 'text-gray-400 hover:bg-white/5'}`}>
                        <DollarSign size={18} />
                        <span>Cash Basis</span>
                    </button>
                    <div className="h-px bg-white/10 my-4 mx-2"></div>
                    <button onClick={handleClear} className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10">
                        <Trash2 size={18} />
                        <span>Reset Data</span>
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto relative">
                <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />

                <main className="p-8 space-y-8 max-w-7xl mx-auto relative z-10">

                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-3xl font-bold">{basis} Dashboard</h2>
                            <p className="text-gray-400 mt-1">Financial overview and personnel breakdown</p>
                        </div>
                        <div className="flex space-x-4">
                            {/* Filter Chips */}
                            {['Sales', 'RMA', 'Migration', 'Support'].map(type => (
                                <button key={type} onClick={() => setFilterPersonType(type)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${filterPersonType === type ? 'bg-white text-darkBg border-white' : 'bg-transparent text-gray-400 border-gray-700 hover:border-gray-500'}`}>
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card title={`Total ${basis}`} value={`$${stats.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                            sub="Year to Date" icon={DollarSign} color="text-green-400" />
                        <Card title="Top Performer" value={stats.personnelData[0]?.name || 'N/A'}
                            sub={`${filterPersonType} Lead`} icon={Users} color="text-blue-400" />
                        <Card title="Active Months" value={stats.chartData.length}
                            sub="In current view" icon={FileText} color="text-purple-400" />
                    </div>

                    {/* Charts */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Monthly Trend */}
                        <div className="glass-panel p-6 rounded-2xl">
                            <h3 className="text-lg font-semibold mb-6 flex items-center">
                                <TrendingUp className="w-5 h-5 mr-2 text-primary" /> Monthly Trend
                            </h3>
                            <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={stats.chartData}>
                                        <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={val => `$${val / 1000}k`} />
                                        <RechartsTooltip
                                            contentStyle={{ backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
                                            itemStyle={{ color: '#fff' }}
                                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                            formatter={(val) => `$${val.toLocaleString()}`}
                                        />
                                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Personnel Breakdown */}
                        <div className="glass-panel p-6 rounded-2xl">
                            <h3 className="text-lg font-semibold mb-6 flex items-center">
                                <Users className="w-5 h-5 mr-2 text-accent" /> {filterPersonType} Breakdown
                            </h3>
                            <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={stats.personnelData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label={({ name, percent }) => percent > 0.05 ? name : ''}>
                                            {stats.personnelData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Transaction List */}
                    <div className="glass-panel rounded-2xl overflow-hidden p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-semibold">Recent Transactions</h3>
                            <span className="text-xs text-gray-500 uppercase tracking-widest">Showing top 50</span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-400">
                                <thead className="text-xs uppercase bg-white/5 text-gray-300">
                                    <tr>
                                        <th className="px-6 py-3 rounded-l-lg">Date</th>
                                        <th className="px-6 py-3">Reference</th>
                                        <th className="px-6 py-3">{filterPersonType}</th>
                                        <th className="px-6 py-3 text-right rounded-r-lg">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeData.slice(0, 50).map((row, i) => (
                                        <tr key={i} className="hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                                            <td className="px-6 py-4 font-medium text-white">{row.dateStr}</td>
                                            <td className="px-6 py-4 truncate max-w-xs">{row.reference}</td>
                                            <td className="px-6 py-4 text-white">{row.people[filterPersonType.toLowerCase()]}</td>
                                            <td className="px-6 py-4 text-right font-bold text-emerald-400">${row.amount.toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </main>
            </div>
        </div>
    );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);

