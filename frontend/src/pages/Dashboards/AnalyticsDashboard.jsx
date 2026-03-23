import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { LogOut, ChevronLeft, Download, BarChart3, CheckCircle, ShieldAlert, AlertTriangle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import axios from 'axios';

const AnalyticsDashboard = () => {
    const { user, logout } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [overview, setOverview] = useState({});
    const [monthly, setMonthly] = useState([]);
    const [categoryData, setCategoryData] = useState([]);
    const [hodData, setHodData] = useState([]);
    const [escalationData, setEscalationData] = useState([]);
    const [error, setError] = useState('');

    const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4', '#eab308'];

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                setLoading(true);
                const headers = { Authorization: `Bearer ${user.token}` };
                const apiURL = import.meta.env.VITE_API_URL || (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '';
                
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
            const apiURL = import.meta.env.VITE_API_URL || (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '';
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
        } catch (err) {
            alert('Export failed.');
        }
    };

    if (loading) return <div className="min-h-screen bg-slate-900 flex items-center justify-center"><div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div></div>;
    if (error) return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-rose-500 font-bold px-8 text-center">{error}</div>;

    const StatCard = ({ title, value, icon, color }) => (
        <div className={`bg-slate-800 border-l-4 ${color} rounded-xl p-6 shadow-lg flex justify-between items-center`}>
            <div>
                <p className="text-slate-400 text-sm font-medium mb-1 uppercase tracking-wider">{title}</p>
                <p className="text-3xl font-bold text-white">{value || 0}</p>
            </div>
            <div className={`p-4 rounded-full bg-slate-900 border border-slate-700 ${color.replace('border-', 'text-')}`}>
                {icon}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl mb-8 gap-4 relative z-10">
                <div className="flex items-center gap-4">
                    <Link to={user?.role === 'Admin' ? '/admin' : '/principal'} className="bg-slate-700 hover:bg-slate-600 p-2 rounded-lg transition-colors">
                        <ChevronLeft size={20} />
                    </Link>
                    <h1 className="text-2xl font-bold flex items-center gap-3">
                        <span className="bg-indigo-500/20 text-indigo-400 p-2 rounded-lg"><BarChart3 size={24} /></span> 
                        Global Analytics
                    </h1>
                </div>
                
                <div className="flex items-center gap-4">
                    <button onClick={handleExport} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center gap-2">
                        <Download size={18}/> Export CSV
                    </button>
                    <button onClick={logout} className="flex items-center gap-2 bg-slate-700 hover:bg-red-600 px-4 py-2 rounded-lg transition-all font-semibold text-sm">
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
                <StatCard title="Total Filed" value={overview.total} icon={<BarChart3 size={24}/>} color="border-indigo-500" />
                <StatCard title="Resolved" value={overview.total_resolved} icon={<CheckCircle size={24}/>} color="border-emerald-500" />
                <StatCard title="Rejected" value={overview.total_rejected} icon={<ShieldAlert size={24}/>} color="border-rose-500" />
                <StatCard title="Escalated" value={overview.total_escalated} icon={<AlertTriangle size={24}/>} color="border-amber-500" />
                <StatCard title="Pending" value={overview.total_pending} icon={<Clock size={24}/>} color="border-slate-400" />
            </div>

            <div className="max-w-7xl mx-auto bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl mb-8">
                <h3 className="text-lg font-bold mb-6 text-slate-300">Complaints Filed (Last 12 Months)</h3>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthly}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                            <XAxis dataKey="month" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                            <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} allowDecimals={false} />
                            <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl">
                    <h3 className="text-lg font-bold mb-6 text-slate-300">Complaints by Category</h3>
                    <div className="h-[300px] w-full">
                        {categoryData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={categoryData} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={100} label={({category, percent}) => `${category} ${(percent * 100).toFixed(0)}%`}>
                                        {categoryData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-slate-500">No category data available</div>
                        )}
                    </div>
                </div>

                <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl flex flex-col h-full">
                    <h3 className="text-lg font-bold mb-6 text-slate-300">HOD Performance Metrics</h3>
                    <div className="flex-1 overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-300">
                            <thead className="bg-slate-900/50 text-xs uppercase text-slate-500 font-bold border-b border-slate-700">
                                <tr>
                                    <th className="px-4 py-3">HOD Name</th>
                                    <th className="px-4 py-3">Received</th>
                                    <th className="px-4 py-3">Resolved</th>
                                    <th className="px-4 py-3 text-center">Avg Res Time</th>
                                    <th className="px-4 py-3 text-right">Escalation Rate</th>
                                </tr>
                            </thead>
                            <tbody>
                                {hodData.map((h, i) => (
                                    <tr key={i} className="border-b border-slate-700/50 hover:bg-slate-800/50">
                                        <td className="px-4 py-3 text-white font-medium">{h.name}</td>
                                        <td className="px-4 py-3">{h.total_received}</td>
                                        <td className="px-4 py-3 text-emerald-400">{h.total_resolved}</td>
                                        <td className="px-4 py-3 text-center">{parseFloat(h.avg_resolution_hours).toFixed(1)}h</td>
                                        <td className={`px-4 py-3 text-right font-bold ${parseFloat(h.escalation_rate) > 20 ? 'text-rose-500' : 'text-indigo-400'}`}>
                                            {h.escalation_rate}%
                                        </td>
                                    </tr>
                                ))}
                                {hodData.length === 0 && <tr><td colSpan="5" className="text-center py-6 text-slate-500">No HOD performance data available.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl mb-8">
                <h3 className="text-lg font-bold mb-6 text-slate-300">Escalation Rate by Branch</h3>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={escalationData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                            <XAxis dataKey="branch" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                            <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} tickFormatter={(val) => `${val}%`} />
                            <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} formatter={(val) => `${val}%`} />
                            <Bar dataKey="rate" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsDashboard;
