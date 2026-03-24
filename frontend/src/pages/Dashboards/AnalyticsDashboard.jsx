import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Download, BarChart3, TrendingUp, TrendingDown, LayoutDashboard, Search, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import axios from 'axios';
import SkeletonLoader from '../../components/SkeletonLoader';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';

const CHART_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 border border-white/10 rounded-xl p-4 text-sm text-white shadow-2xl glass">
      <p className="font-bold mb-2 tracking-wider uppercase text-xs text-slate-400">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 justify-between min-w-[120px]" style={{ color: p.color || p.fill }}>
          <span>{p.name}:</span>
          <span className="font-bold text-white ml-3">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

const AnalyticsDashboard = () => {
    const { user } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [overview, setOverview] = useState({});
    const [monthly, setMonthly] = useState([]);
    const [categoryData, setCategoryData] = useState([]);
    const [hodData, setHodData] = useState([]);
    const [escalationData, setEscalationData] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                setLoading(true);
                const headers = { Authorization: `Bearer ${user.token}` };
                const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                
                const [ovRes, moRes, catRes, hodRes, escRes] = await Promise.all([
                    axios.get(`${apiURL}/analytics/overview`, { headers }),
                    axios.get(`${apiURL}/analytics/monthly`, { headers }),
                    axios.get(`${apiURL}/analytics/by-category`, { headers }),
                    axios.get(`${apiURL}/analytics/by-hod`, { headers }),
                    axios.get(`${apiURL}/analytics/escalation-rate`, { headers })
                ]);

                setOverview(ovRes.data);
                setMonthly(moRes.data);
                setCategoryData(catRes.data);
                setHodData(hodRes.data);
                setEscalationData(escRes.data);
            } catch (err) {
                toast.error('Something went wrong. Please try again.');
                setError('Failed to fetch analytics data.');
            } finally {
                setLoading(false);
            }
        };

        if (user && (user.role === 'Principal' || user.role === 'Admin')) {
            fetchAnalytics();
        }
    }, [user]);

    const handleExport = async () => {
        try {
            const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            const res = await axios.get(`${apiURL}/analytics/export`, {
                headers: { Authorization: `Bearer ${user.token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'raiseit_export.csv');
            document.body.appendChild(link);
            link.click();
            toast.success('Export downloaded');
        } catch (err) {
            toast.error('Export failed.');
        }
    };

    if (loading) return (
        <Layout title="Executive Analytics" navItems={[]}>
            <div className="p-8 max-w-7xl mx-auto"><SkeletonLoader rows={4} /></div>
        </Layout>
    );
    
    if (error) return (
        <Layout title="Executive Analytics" navItems={[]}>
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-6 rounded-2xl text-center font-bold text-sm max-w-xl mx-auto mt-20">
                {error}
            </div>
        </Layout>
    );

    const total = parseInt(overview.total || 0);
    const resolvedPct = total > 0 ? ((parseInt(overview.total_resolved || 0) / total) * 100).toFixed(1) : 0;
    const escalatedPct = total > 0 ? ((parseInt(overview.total_escalated || 0) / total) * 100).toFixed(1) : 0;
    const avgResolutionTime = hodData.length > 0 ? (hodData.reduce((acc, h) => acc + parseFloat(h.avg_resolution_hours || 0), 0) / hodData.length).toFixed(1) : 0;

    const navItems = user?.role === 'Admin' ? [
        { label: 'System Hierarchy', path: '/admin', icon: <LayoutDashboard className="w-5 h-5" /> },
        { label: 'Platform Analytics', path: '/analytics', icon: <BarChart3 className="w-5 h-5" /> }
    ] : [
        { label: 'Oversight Console', path: '/principal', icon: <LayoutDashboard className="w-5 h-5" /> },
        { label: 'Deep Analytics', path: '/analytics', icon: <BarChart3 className="w-5 h-5" /> }
    ];

    const KpiCard = ({ label, value, unit, trendValue, trendUp, good }) => (
        <div className={`glass card-hover rounded-2xl p-6 relative overflow-hidden group ${!good ? 'border-rose-500/20 hover:border-rose-500/40' : good === true ? 'border-emerald-500/20 hover:border-emerald-500/40' : 'border-indigo-500/20 hover:border-indigo-500/40'}`}>
            <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-110 pointer-events-none opacity-20 ${!good ? 'bg-rose-500' : good === true ? 'bg-emerald-500' : 'bg-indigo-500'}`}></div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2 relative z-10">{label}</p>
            <div className="flex items-end gap-1 relative z-10 mb-4">
                <span className="text-4xl font-black text-white">{value}</span>
                {unit && <span className="text-slate-500 mb-1.5 font-bold uppercase">{unit}</span>}
            </div>
            <div className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded relative z-10 ${trendUp && good ? 'bg-emerald-500/20 text-emerald-400' : !trendUp && good ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                {trendUp ? <TrendingUp size={12} className="mr-1"/> : <TrendingDown size={12} className="mr-1"/>}
                {trendValue}% vs last cycle
            </div>
        </div>
    );

    return (
        <Layout title="Global Performance Analytics" navItems={navItems}>
            <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
                <div>
                    <h2 className="text-xl font-bold text-white">Institutional Data Lake</h2>
                    <p className="text-sm text-slate-400 mt-0.5">Aggregated metrics and intelligence</p>
                </div>
                <button 
                    onClick={handleExport} 
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2 text-sm active:scale-95"
                >
                    <Download size={16}/> Extract CSV Report
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <KpiCard label="Volume Trajectory" value={total} trendValue="12.5" trendUp={true} good={null} />
                <KpiCard label="Completion Rate" value={resolvedPct} unit="%" trendValue="5.2" trendUp={true} good={true} />
                <KpiCard label="SLA Processing Speed" value={avgResolutionTime} unit="hrs" trendValue="8.1" trendUp={false} good={true} />
                <KpiCard label="Escalation Velocity" value={escalatedPct} unit="%" trendValue="2.4" trendUp={true} good={false} />
            </div>

            <div className="glass rounded-2xl p-6 shadow-2xl mb-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-bl-full pointer-events-none"></div>
                <h3 className="text-sm uppercase tracking-widest font-bold mb-8 text-white flex items-center gap-2">
                    <BarChart3 className="text-indigo-400" size={16}/> Seasonal Trajectory (12 Months)
                </h3>
                <div className="relative z-10 w-full">
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={monthly}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                            <XAxis 
                                dataKey="month" 
                                stroke="#64748b" 
                                tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} 
                                axisLine={false} 
                                tickLine={false} 
                                dy={10}
                            />
                            <YAxis 
                                stroke="#64748b" 
                                tick={{ fill: '#64748b', fontSize: 12 }} 
                                allowDecimals={false} 
                                axisLine={false} 
                                tickLine={false}
                                dx={-10}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(255,255,255,0.02)'}} />
                            <Bar 
                                dataKey="count" 
                                name="Incident Count" 
                                fill={CHART_COLORS[0]} 
                                radius={[6, 6, 0, 0]} 
                                barSize={40}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
                <div className="glass rounded-2xl p-6 shadow-2xl flex flex-col items-center">
                    <h3 className="text-sm uppercase tracking-widest font-bold mb-8 text-white w-full text-left flex items-center gap-2">
                        <Search className="text-indigo-400" size={16}/> Category Distribution
                    </h3>
                    {categoryData.length > 0 ? (
                        <div className="w-full flex-1 min-h-[300px] flex items-center justify-center relative">
                            <ResponsiveContainer width="100%" height={320}>
                                <PieChart>
                                    <Pie 
                                        data={categoryData} 
                                        dataKey="count" 
                                        nameKey="category" 
                                        cx="50%" 
                                        cy="50%" 
                                        innerRadius={80}
                                        outerRadius={120} 
                                        stroke="rgba(0,0,0,0.5)"
                                        strokeWidth={4}
                                        paddingAngle={5}
                                    >
                                        {categoryData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<CustomTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 pointer-events-none flex items-center justify-center flex-col">
                                <span className="text-2xl font-black text-white">{total}</span>
                                <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Total Events</span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center text-slate-500 h-[300px] text-sm font-medium">Insufficient intelligence aggregated</div>
                    )}
                </div>

                <div className="glass rounded-2xl p-0 shadow-2xl flex flex-col h-full overflow-hidden border border-white/10">
                    <div className="p-6 border-b border-white/5 bg-white/5">
                        <h3 className="text-sm uppercase tracking-widest font-bold text-white flex items-center gap-2">
                            <FileText className="text-indigo-400" size={16}/> Sub-Department SLA Matrices
                        </h3>
                    </div>
                    <div className="flex-1 overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-300">
                            <thead className="bg-black/40 text-[10px] uppercase text-slate-500 font-bold tracking-widest border-b border-white/10">
                                <tr>
                                    <th className="px-6 py-4">Assigned Personnel</th>
                                    <th className="px-6 py-4">Total Load</th>
                                    <th className="px-6 py-4">Resolved</th>
                                    <th className="px-6 py-4 text-center">Avg Processing</th>
                                    <th className="px-6 py-4 text-right">Escalation Failure</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 bg-slate-900/50">
                                {hodData.map((h, i) => (
                                    <tr key={i} className="hover:bg-white/5 transition-colors">
                                        <td className="px-6 py-4 text-white font-bold">{h.name}</td>
                                        <td className="px-6 py-4 text-slate-400 font-mono">{h.total_received}</td>
                                        <td className="px-6 py-4 font-mono font-bold text-emerald-400">{h.total_resolved}</td>
                                        <td className="px-6 py-4 text-center font-mono text-indigo-300">{parseFloat(h.avg_resolution_hours).toFixed(1)}h</td>
                                        <td className={`px-6 py-4 text-right font-mono font-bold ${parseFloat(h.escalation_rate) > 20 ? 'text-rose-400' : 'text-slate-400'}`}>
                                            {h.escalation_rate}%
                                        </td>
                                    </tr>
                                ))}
                                {hodData.length === 0 && <tr><td colSpan="5" className="text-center py-10 text-slate-500 text-sm font-medium">No performance data aggregated.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="glass rounded-2xl p-6 shadow-2xl mb-8 border-rose-500/10 hover:border-rose-500/20 transition-colors relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 rounded-bl-full pointer-events-none"></div>
                <h3 className="text-sm uppercase tracking-widest font-bold mb-8 text-rose-400 flex items-center gap-2">
                    <TrendingUp size={16}/> Escalation Vulnerability by Sector
                </h3>
                <div className="relative z-10 w-full">
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={escalationData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                            <XAxis 
                                dataKey="branch" 
                                stroke="#64748b" 
                                tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} 
                                axisLine={false} 
                                tickLine={false} 
                                dy={10}
                            />
                            <YAxis 
                                stroke="#64748b" 
                                tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600, fontFamily: 'monospace' }} 
                                tickFormatter={(val) => `${val}%`} 
                                axisLine={false} 
                                tickLine={false}
                                dx={-10}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(255,255,255,0.02)'}} />
                            <Bar 
                                dataKey="rate" 
                                name="Failure Rate" 
                                fill={CHART_COLORS[3]} 
                                radius={[6, 6, 0, 0]} 
                                barSize={40}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </Layout>
    );
};

export default AnalyticsDashboard;
