import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Globe, AlertTriangle, CheckCircle, Search, ShieldAlert, BarChart3, Users, Filter, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import SkeletonLoader from '../../components/SkeletonLoader';
import toast from 'react-hot-toast';
import OnboardingModal from '../../components/OnboardingModal';
import Layout from '../../components/Layout';

const PrincipalDashboard = () => {
    const { user } = useContext(AuthContext);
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
        const minLoadingTime = new Promise(resolve => setTimeout(resolve, 2000));
        try {
            setLoading(true);
            let url = `/principal/complaints?`;
            if (filterBranch) url += `branch=${filterBranch}&`;
            if (filterEscalated === 'true') url += `escalated=true&`;

            const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + url, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            
            await minLoadingTime;
            setComplaints(res.data.complaints || []);
            if (res.data.stats) setStats(res.data.stats);
        } catch (err) {
            console.error(err);
            toast.error('Something went wrong. Please try again.');
            setError('Could not fetch global complaints.');
        } finally {
            setLoading(false);
        }
    };

    const handleActionSubmit = async (e) => {
        e.preventDefault();
        
        if (action === 'Reassigned' && !resolutionNote.trim()) {
            toast.error('Directive Note is required to reassign back to HOD.');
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
            toast.success('Action taken successfully');
            fetchComplaints();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to submit action.');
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
            const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + `/principal/complaints/${selectedComplaint.complaint_id}/unlock`, {
                unlock_reason: unlockReason
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            
            setUnlockedStudent(res.data.student);
            toast.success('Identity decrypted for audit.');
        } catch (err) {
            toast.error('Something went wrong. Please try again.');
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

    const navItems = [
        { label: 'Oversight Console', path: '/principal', icon: <Globe className="w-5 h-5" /> },
        { label: 'Deep Analytics', path: '/analytics', icon: <BarChart3 className="w-5 h-5" /> }
    ];

    const STATUS_STYLES = {
        Pending:      'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
        'Under Review': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
        Resolved:     'bg-green-500/15 text-green-400 border-green-500/30',
        Escalated:    'bg-rose-500/15 text-rose-400 border-rose-500/30',
        Rejected:     'bg-gray-500/15 text-gray-400 border-gray-500/30',
    };

    const StatusBadge = ({ status }) => (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${STATUS_STYLES[status] || STATUS_STYLES.Pending}`}>
            {status}
        </span>
    );

    return (
        <Layout title="Principal Oversight Console" navItems={navItems}>
            <OnboardingModal role="Principal" />
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="glass card-hover rounded-2xl p-5">
                    <p className="text-xs text-slate-400 uppercase tracking-wider mb-1 font-bold">Total Filings</p>
                    <p className="text-3xl font-bold text-white">{stats.total || 0}</p>
                    <p className="text-xs text-slate-500 mt-1">Global institution volume</p>
                </div>
                <div className="glass card-hover rounded-2xl p-5 border-rose-500/20">
                    <p className="text-xs text-rose-400 uppercase tracking-wider mb-1 font-bold flex items-center gap-1"><AlertTriangle size={12}/> Escalated Events</p>
                    <p className="text-3xl font-bold text-white">{stats.escalated_count || 0}</p>
                    <p className="text-xs text-slate-500 mt-1">Require immediate directive</p>
                </div>
                <div className="glass card-hover rounded-2xl p-5 border-amber-500/20">
                    <p className="text-xs text-amber-500 uppercase tracking-wider mb-1 font-bold flex items-center gap-1">Pending Review</p>
                    <p className="text-3xl font-bold text-white">{stats.pending || 0}</p>
                    <p className="text-xs text-slate-500 mt-1">In HOD queues</p>
                </div>
                <div className="glass card-hover rounded-2xl p-5 border-emerald-500/20">
                    <p className="text-xs text-emerald-400 uppercase tracking-wider mb-1 font-bold flex items-center gap-1">Resolved Items</p>
                    <p className="text-3xl font-bold text-white">{stats.resolved || 0}</p>
                    <p className="text-xs text-slate-500 mt-1">Historically completed</p>
                </div>
            </div>

            <div className="glass p-4 rounded-2xl mb-8 flex flex-wrap gap-4 items-center">
                <div className="text-sm font-bold text-slate-300 flex items-center gap-2 pr-4 border-r border-white/10">
                    <Filter className="w-4 h-4 text-indigo-400" />
                    Global Filtering
                </div>
                <div className="flex gap-4 flex-1">
                    <select 
                        value={filterBranch} 
                        onChange={(e) => setFilterBranch(e.target.value)}
                        className="bg-black/40 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500/50 transition-all flex-1"
                    >
                        <option value="" className="bg-slate-900">All Institutional Branches</option>
                        <option value="CSE" className="bg-slate-900">CSE</option>
                        <option value="ECE" className="bg-slate-900">ECE</option>
                        <option value="IT" className="bg-slate-900">IT</option>
                        <option value="MECH" className="bg-slate-900">MECH</option>
                        <option value="CIVIL" className="bg-slate-900">CIVIL</option>
                    </select>
                    <select 
                        value={filterEscalated} 
                        onChange={(e) => setFilterEscalated(e.target.value)}
                        className="bg-black/40 border border-white/10 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500/50 transition-all flex-1"
                    >
                        <option value="" className="bg-slate-900">All Status Groups</option>
                        <option value="true" className="bg-slate-900">Escalated Only (SLA Timed Out)</option>
                    </select>
                </div>
            </div>

            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-xl font-bold text-white">Central Oversight Ledger</h2>
                    <p className="text-sm text-slate-400 mt-0.5">Global aggregated complaints across all departments</p>
                </div>
            </div>

            {loading ? (
                <SkeletonLoader rows={4} />
            ) : error ? (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-center font-medium text-sm">{error}</div>
            ) : complaints.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center glass rounded-3xl">
                    <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4 border border-white/10 shadow-inner">
                        <Inbox className="w-8 h-8 text-slate-500" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">No intelligence matched</h3>
                    <p className="text-sm text-slate-400">Try modifying the branch or severity filters.</p>
                </div>
            ) : (
                <div className="grid gap-6">
                    {complaints.map(c => (
                        <div key={c.complaint_id} className={`glass card-hover rounded-2xl p-6 transition-all ${c.escalated ? 'border-rose-500/30 bg-rose-950/20 shadow-rose-900/10' : ''}`}>
                            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 gap-4 relative z-10">
                                <div className="flex items-center flex-wrap gap-2">
                                    <span className="bg-black/50 text-slate-300 px-2 py-0.5 rounded text-[10px] font-mono border border-white/10 tracking-widest">{c.complaint_id.split('-')[0]}</span>
                                    <span className="bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-indigo-500/20">{c.category}</span>
                                    <span className="bg-white/10 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-white/20">{c.branch} - Sec {c.section}</span>
                                    <StatusBadge status={c.status} />
                                    {c.escalated && <span className="bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border border-rose-500/30 animate-pulse"><AlertTriangle size={10}/> ESCALATED (SLA BREACH)</span>}
                                    {c.final_result === 'Verified True' && <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1 uppercase"><CheckCircle size={10}/> Verified</span>}
                                </div>
                                <div className="text-xs font-mono text-slate-400 text-right">
                                    {new Date(c.filed_at).toLocaleString()}
                                </div>
                            </div>
                            
                            <div className="bg-black/20 border border-white/5 rounded-xl p-5 mb-5 text-slate-300 text-sm leading-relaxed relative z-10 shadow-inner">
                                "{c.description}"
                            </div>
                            
                            <div className="flex flex-col sm:flex-row justify-between items-center pt-5 border-t border-white/5 gap-4 relative z-10">
                                <div className="flex items-center text-xs text-slate-400">
                                    <Users className="w-4 h-4 mr-2" />
                                    Origin Identity: 
                                    <span className="text-white ml-2 font-mono bg-black/40 px-2 py-1 rounded border border-white/10 flex items-center gap-1.5 shadow-sm">
                                        {c.is_anonymous ? <><Search className="w-3 h-3 text-amber-400"/> AES-256 Encrypted</> : 'Public Student Entity'}
                                    </span>
                                </div>
                                
                                <div className="flex gap-3 w-full sm:w-auto">
                                    {c.is_anonymous && (
                                        <button 
                                            onClick={() => setSelectedComplaint({ ...c, modalType: 'unlock' })}
                                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 px-4 py-2 rounded-xl font-bold text-xs transition-all border border-amber-500/30 active:scale-95 shadow-lg shadow-amber-500/10"
                                        >
                                            <ShieldAlert size={14} /> Decrypt Identity
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => setSelectedComplaint({ ...c, modalType: 'action' })}
                                        className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-600/20 active:scale-95 flex items-center justify-center"
                                    >
                                        Initiate Directive
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selectedComplaint?.modalType === 'action' && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="glass bg-slate-900/90 border border-indigo-500/30 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden shadow-indigo-900/20">
                        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                            <h2 className="text-lg font-bold flex items-center gap-2 text-white"><Globe className="w-5 h-5 text-indigo-400"/> Execute Principal Directive</h2>
                        </div>
                        
                        <form onSubmit={handleActionSubmit} className="p-6 space-y-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Override Command</label>
                                <select 
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                                    value={action}
                                    onChange={(e) => setAction(e.target.value)}
                                >
                                    <option value="Resolved" className="bg-slate-900">Force Resolve Incident</option>
                                    <option value="Rejected" className="bg-slate-900">Force Reject Incident</option>
                                    <option value="Reassigned" className="bg-slate-900">Reassign to Department Head (Reset SLA Timer)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Internal Directive Note <span className="text-rose-400">*</span></label>
                                <textarea 
                                    required
                                    rows="4"
                                    placeholder="Execute final verdict or assign strict task forces..."
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600 text-sm"
                                    value={resolutionNote}
                                    onChange={(e) => setResolutionNote(e.target.value)}
                                ></textarea>
                            </div>

                            <div className="flex gap-3 pt-6 border-t border-white/10 mt-6">
                                <button type="button" onClick={closeModal} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-slate-300 bg-white/5 hover:bg-white/10 transition-all border border-white/5">Cancel Execution</button>
                                <button type="submit" disabled={actionLoading} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50 flex items-center justify-center gap-2">
                                    {actionLoading ? 'Executing Protocol...' : 'Confirm Override'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {selectedComplaint?.modalType === 'unlock' && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="glass bg-slate-900/90 border border-amber-500/30 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden shadow-amber-900/10">
                        <div className="p-6 border-b border-amber-500/20 flex justify-between items-center bg-amber-500/5">
                            <h2 className="text-lg font-bold flex items-center gap-2 text-amber-500"><ShieldAlert className="w-5 h-5"/> Decrypt Identity Protocol</h2>
                        </div>
                        
                        <div className="p-6 space-y-5">
                            {!unlockedStudent ? (
                                <form onSubmit={handleUnlockSubmit} className="space-y-6">
                                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-xs text-amber-200/80 leading-relaxed shadow-inner">
                                        <p className="font-bold mb-2 flex items-center gap-2 text-amber-400 uppercase tracking-widest"><AlertTriangle size={14}/> Severe Audit Warning</p>
                                        You are invoking root decryption of an AES-256 payload protecting an anonymous reporting entity. This transaction is permanently logged onto `principal_actions` for compliance auditing. Provide a compulsory structural discrepancy reason.
                                    </div>
                                    
                                    {unlockError && <div className="text-rose-400 text-sm font-bold flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-rose-400"></div> {unlockError}</div>}

                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Official Decryption Justification</label>
                                        <textarea 
                                            required
                                            rows="3"
                                            placeholder="Provide legal or institutional ground for decryption..."
                                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all placeholder:text-slate-600 text-sm"
                                            value={unlockReason}
                                            onChange={(e) => setUnlockReason(e.target.value)}
                                        ></textarea>
                                    </div>

                                    <div className="flex gap-3 pt-6 border-t border-white/10 mt-6">
                                        <button type="button" onClick={closeModal} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-slate-300 bg-white/5 hover:bg-white/10 transition-all border border-white/5">Abort Request</button>
                                        <button type="submit" disabled={unlockLoading} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-amber-950 bg-amber-500 hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 flex items-center justify-center gap-2">
                                            {unlockLoading ? 'Decrypting Hash...' : 'Init Decrypt Protocol'}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="space-y-6 animate-in fade-in duration-300">
                                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-6 text-center shadow-inner">
                                        <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                                        <p className="text-emerald-400 font-bold uppercase tracking-widest text-sm">Decryption Matrix Succeeded</p>
                                        <p className="text-emerald-400/60 text-xs mt-1">Audit log securely sealed.</p>
                                    </div>
                                    
                                    <div className="bg-black/30 p-6 rounded-xl border border-white/5 space-y-4 shadow-inner">
                                        <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1 shadow-sm">Reporting Entity</p><p className="text-lg font-bold text-white">{unlockedStudent.name}</p></div>
                                        <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Assigned Email</p><p className="text-sm text-slate-300 font-mono">{unlockedStudent.email}</p></div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Branch</p><p className="text-sm font-bold text-white">{unlockedStudent.branch}</p></div>
                                            <div><p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Section Status</p><p className="text-sm font-bold text-white">{unlockedStudent.section}</p></div>
                                        </div>
                                    </div>

                                    <button onClick={closeModal} className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm font-bold transition-all">
                                        Close Safe Interface
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    );
};

export default PrincipalDashboard;
