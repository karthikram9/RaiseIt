import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { LogOut, Globe, AlertTriangle, CheckCircle, Search, ShieldAlert, BarChart3, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const PrincipalDashboard = () => {
    const { logout, user } = useContext(AuthContext);
    const [complaints, setComplaints] = useState([]);
    const [stats, setStats] = useState({ total: 0, resolved: 0, pending: 0, escalated_count: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Filters
    const [filterBranch, setFilterBranch] = useState('');
    const [filterEscalated, setFilterEscalated] = useState('');

    // Modals
    const [selectedComplaint, setSelectedComplaint] = useState(null);
    
    // Action State
    const [action, setAction] = useState('Resolved');
    const [resolutionNote, setResolutionNote] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    // Unlock State
    const [unlockReason, setUnlockReason] = useState('');
    const [unlockedStudent, setUnlockedStudent] = useState(null);
    const [unlockLoading, setUnlockLoading] = useState(false);
    const [unlockError, setUnlockError] = useState('');

    useEffect(() => {
        if(user && user.role === 'Principal') {
            fetchComplaints();
        } else {
            setLoading(false);
        }
    }, [filterBranch, filterEscalated, user]);

    const fetchComplaints = async () => {
        try {
            setLoading(true);
            let url = `/principal/complaints?`;
            if (filterBranch) url += `branch=${filterBranch}&`;
            if (filterEscalated === 'true') url += `escalated=true&`;

            const res = await axios.get(url, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setComplaints(res.data.complaints || []);
            if (res.data.stats) setStats(res.data.stats);
        } catch (err) {
            console.error(err);
            setError('Could not fetch global complaints.');
        } finally {
            setLoading(false);
        }
    };

    const handleActionSubmit = async (e) => {
        e.preventDefault();
        
        if (action === 'Reassigned' && !resolutionNote.trim()) {
            alert('Directive Note is required to reassign back to HOD.');
            return;
        }

        try {
            setActionLoading(true);
            await axios.post(`/principal/complaints/${selectedComplaint.complaint_id}/action`, {
                action_taken: action,
                resolution_note: resolutionNote
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            
            closeModal();
            fetchComplaints();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to submit action.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleUnlockSubmit = async (e) => {
        e.preventDefault();
        if (unlockReason.length < 10) {
            setUnlockError('Reason must be at least 10 characters.');
            return;
        }
        
        try {
            setUnlockLoading(true);
            setUnlockError('');
            const res = await axios.post(`/principal/complaints/${selectedComplaint.complaint_id}/unlock`, {
                unlock_reason: unlockReason
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            
            setUnlockedStudent(res.data.student);
        } catch (err) {
            setUnlockError(err.response?.data?.error || 'Failed to decrypt AES payload.');
        } finally {
            setUnlockLoading(false);
        }
    };

    const closeModal = () => {
        setSelectedComplaint(null);
        setAction('Resolved');
        setResolutionNote('');
        setUnlockReason('');
        setUnlockedStudent(null);
        setUnlockError('');
    };

    const StatCard = ({ title, value, icon, color }) => (
        <div className={`bg-slate-800 border-l-4 ${color} rounded-xl p-6 shadow-lg flex items-center justify-between`}>
            <div>
                <p className="text-slate-400 text-sm font-medium mb-1 uppercase tracking-wider">{title}</p>
                <p className="text-3xl font-bold text-white">{value}</p>
            </div>
            <div className={`p-4 rounded-full bg-slate-900 border border-slate-700 ${color.replace('border-', 'text-')}`}>
                {icon}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl mb-8 gap-4">
                <h1 className="text-2xl font-bold flex items-center gap-3 w-full md:w-auto">
                    <span className="bg-indigo-500/20 text-indigo-400 p-2 rounded-lg"><Globe size={24} /></span> 
                    Principal Oversight <span className="text-sm font-normal text-slate-400 block md:inline ml-0 md:ml-4">Branch: {user?.branch}</span>
                </h1>
                <div className="flex items-center gap-4">
                    <Link to="/analytics" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-bold transition-colors shadow-lg shadow-indigo-600/20 flex items-center gap-2">
                        <BarChart3 size={18} /> Deep Analytics
                    </Link>
                    <button onClick={logout} className="flex items-center gap-2 bg-slate-700 hover:bg-red-600 px-4 py-2 rounded-lg transition-all font-semibold shadow-sm text-sm active:scale-95 text-white">
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard title="Total Filings" value={stats.total || 0} icon={<BarChart3 size={24}/>} color="border-indigo-500" />
                <StatCard title="Escalated" value={stats.escalated_count || 0} icon={<AlertTriangle size={24}/>} color="border-rose-500" />
                <StatCard title="Pending Review" value={stats.pending || 0} icon={<Clock size={24}/>} color="border-amber-500" />
                <StatCard title="Resolved" value={stats.resolved || 0} icon={<CheckCircle size={24}/>} color="border-emerald-500" />
            </div>

            <div className="max-w-7xl mx-auto mb-6 flex flex-wrap gap-4 bg-slate-800 p-4 rounded-xl border border-slate-700">
                <div className="flex flex-col">
                    <label className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1 ml-1">Branch</label>
                    <select 
                        value={filterBranch} 
                        onChange={(e) => setFilterBranch(e.target.value)}
                        className="bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
                    >
                        <option value="">All Branches</option>
                        <option value="CSE">CSE</option>
                        <option value="ECE">ECE</option>
                        <option value="IT">IT</option>
                        <option value="MECH">MECH</option>
                        <option value="CIVIL">CIVIL</option>
                    </select>
                </div>
                <div className="flex flex-col">
                    <label className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1 ml-1">Status Filter</label>
                    <select 
                        value={filterEscalated} 
                        onChange={(e) => setFilterEscalated(e.target.value)}
                        className="bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
                    >
                        <option value="">All Complaints</option>
                        <option value="true">Escalated Only (Timeout)</option>
                    </select>
                </div>
            </div>

            <div className="max-w-7xl mx-auto">
                {loading ? (
                    <div className="text-center py-20 text-slate-400">Syncing global cases...</div>
                ) : error ? (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-center">{error}</div>
                ) : complaints.length === 0 ? (
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center text-slate-400">
                        No complaints match the current filters.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6">
                        {complaints.map(c => (
                            <div key={c.complaint_id} className={`bg-slate-800 border ${c.escalated ? 'border-rose-500/50 shadow-rose-900/20 shadow-lg' : 'border-slate-700'} rounded-2xl p-6 transition-colors`}>
                                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 gap-4">
                                    <div className="flex items-center flex-wrap gap-3">
                                        <span className="bg-slate-900 text-slate-300 px-3 py-1 rounded-full text-xs font-mono border border-slate-700">ID: {c.complaint_id.split('-')[0]}</span>
                                        <span className="bg-indigo-900/50 text-indigo-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{c.category}</span>
                                        <span className="bg-slate-700 text-white px-3 py-1 rounded-full text-xs font-bold">{c.branch} - {c.section}</span>
                                        {c.escalated && <span className="bg-rose-500 hover:bg-rose-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider animate-pulse flex items-center gap-1"><AlertTriangle size={14}/> ESCALATED TIMEOUT</span>}
                                        {c.final_result === 'Verified True' && <span className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold border border-emerald-500/30 flex items-center gap-1"><CheckCircle size={14}/> Verified Issue</span>}
                                    </div>
                                    <div className="text-sm font-medium text-slate-400 text-right">
                                        Status: <span className="text-white bg-slate-900 px-2 py-1 rounded border border-slate-700">{c.status}</span>
                                    </div>
                                </div>
                                
                                <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-5 mb-6 text-slate-300 text-sm leading-relaxed">
                                    {c.description}
                                </div>
                                
                                <div className="flex flex-col sm:flex-row justify-between items-center pt-4 border-t border-slate-700 gap-4">
                                    <div className="flex items-center text-sm text-slate-400">
                                        <Users className="w-5 h-5 mr-2" />
                                        Filed by: 
                                        <span className="text-white ml-2 font-mono bg-slate-900 px-3 py-1 rounded border border-slate-700 flex items-center gap-2">
                                            {c.is_anonymous ? <><Search className="w-3 h-3 text-emerald-400"/> Encrypted Anonymous</> : 'Public Student'}
                                        </span>
                                    </div>
                                    
                                    <div className="flex gap-3 w-full sm:w-auto">
                                        {c.is_anonymous && (
                                            <button 
                                                onClick={() => setSelectedComplaint({ ...c, modalType: 'unlock' })}
                                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 px-4 py-2 rounded-lg font-bold text-sm transition-colors border border-amber-500/20"
                                            >
                                                <ShieldAlert size={16} /> Decrypt Identity
                                            </button>
                                        )}
                                        <button 
                                            onClick={() => setSelectedComplaint({ ...c, modalType: 'action' })}
                                            className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-bold text-sm transition-colors shadow-lg shadow-indigo-600/20"
                                        >
                                            Take Action
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {selectedComplaint?.modalType === 'action' && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
                        <div className="bg-slate-900/50 p-6 border-b border-slate-700 flex justify-between items-center">
                            <h2 className="text-xl font-bold flex items-center gap-2"><Globe className="w-5 h-5 text-indigo-400"/> Global Action Override</h2>
                            <button onClick={closeModal} className="text-slate-400 hover:text-white transition-colors">Close</button>
                        </div>
                        
                        <form onSubmit={handleActionSubmit} className="p-6 space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Principal Directive</label>
                                <select 
                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500"
                                    value={action}
                                    onChange={(e) => setAction(e.target.value)}
                                >
                                    <option value="Resolved">Force Resolve Case</option>
                                    <option value="Rejected">Force Reject Case</option>
                                    <option value="Reassigned">Reassign back to HOD (Reset Timers)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Resolution / Directive Note (Required)</label>
                                <textarea 
                                    required
                                    rows="4"
                                    placeholder="Enter the final verdict or the directive for the HOD..."
                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-600"
                                    value={resolutionNote}
                                    onChange={(e) => setResolutionNote(e.target.value)}
                                ></textarea>
                            </div>

                            <div className="flex gap-4 pt-4 border-t border-slate-700">
                                <button type="button" onClick={closeModal} className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-bold transition-colors">Cancel</button>
                                <button type="submit" disabled={actionLoading} className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-indigo-600/20 disabled:opacity-50">
                                    {actionLoading ? 'Executing...' : 'Enforce Action'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {selectedComplaint?.modalType === 'unlock' && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-800 border-rose-500/50 border rounded-2xl w-full max-w-xl shadow-2xl shadow-rose-900/20 overflow-hidden">
                        <div className="bg-rose-900/30 p-6 border-b border-rose-500/20 flex justify-between items-center">
                            <h2 className="text-xl font-bold flex items-center gap-2 text-rose-400"><ShieldAlert className="w-5 h-5"/> Decrypt Identity Protocol</h2>
                            <button onClick={closeModal} className="text-slate-400 hover:text-white transition-colors">Abort</button>
                        </div>
                        
                        <div className="p-6 space-y-6">
                            {!unlockedStudent ? (
                                <form onSubmit={handleUnlockSubmit} className="space-y-6">
                                    <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-sm text-rose-300">
                                        <p className="font-bold mb-2 flex items-center gap-2"><AlertTriangle size={16}/> WARNING: AUDITED ACTION</p>
                                        <p className="opacity-90 leading-relaxed">You are about to decrypt the AES-256 payload protecting an anonymous student's identity. This action is permanently logged in the <code>principal_actions</code> database table for compliance. You MUST provide a valid disciplinary or structural reason.</p>
                                    </div>
                                    
                                    {unlockError && <div className="text-red-400 text-sm font-bold">{unlockError}</div>}

                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">Audit Justification (Min 10 chars)</label>
                                        <textarea 
                                            required
                                            rows="3"
                                            placeholder="State the official reason for breaking anonymity..."
                                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-rose-500 placeholder:text-slate-600"
                                            value={unlockReason}
                                            onChange={(e) => setUnlockReason(e.target.value)}
                                        ></textarea>
                                    </div>

                                    <div className="flex gap-4 pt-4 border-t border-slate-700">
                                        <button type="button" onClick={closeModal} className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-bold transition-colors">Abort Protocol</button>
                                        <button type="submit" disabled={unlockLoading} className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-rose-600/20 disabled:opacity-50">
                                            {unlockLoading ? 'Decrypting...' : 'Perform Decryption'}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="space-y-6 animate-in fade-in duration-300">
                                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-center">
                                        <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
                                        <p className="text-emerald-400 font-bold">Decryption Successful</p>
                                        <p className="text-emerald-300/80 text-sm mt-1">Audit log created securely.</p>
                                    </div>
                                    
                                    <div className="bg-slate-900 p-6 rounded-xl border border-slate-700 space-y-4">
                                        <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Student Name</p><p className="text-lg font-bold text-white">{unlockedStudent.name}</p></div>
                                        <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Email</p><p className="text-md text-slate-300">{unlockedStudent.email}</p></div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Branch</p><p className="text-md text-slate-300">{unlockedStudent.branch}</p></div>
                                            <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Section</p><p className="text-md text-slate-300">{unlockedStudent.section}</p></div>
                                        </div>
                                    </div>

                                    <button onClick={closeModal} className="w-full py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-bold transition-colors">
                                        Close Window
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

function Clock(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export default PrincipalDashboard;
