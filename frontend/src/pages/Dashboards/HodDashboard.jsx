import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { LogOut, LayoutList, AlertTriangle, CheckCircle, Search, MessageSquare } from 'lucide-react';
import axios from 'axios';

const HodDashboard = () => {
    const { logout, user } = useContext(AuthContext);
    const [activeTab, setActiveTab] = useState('active');
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [selectedComplaint, setSelectedComplaint] = useState(null);
    const [action, setAction] = useState('Resolved');
    const [internalNote, setInternalNote] = useState('');
    const [resolutionNote, setResolutionNote] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        if(user && user.role === 'HOD') {
            fetchComplaints(activeTab);
        } else {
            setLoading(false);
        }
    }, [activeTab, user]);

    const fetchComplaints = async (tab) => {
        try {
            setLoading(true);
            const endpoint = tab === 'active' 
                ? (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/hod/complaints'
                : (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/hod/complaints/escalated';
            
            const res = await axios.get(endpoint, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setComplaints(res.data.complaints || []);
        } catch (err) {
            console.error(err);
            setError('Could not fetch complaints.');
        } finally {
            setLoading(false);
        }
    };

    const handleActionSubmit = async (e) => {
        e.preventDefault();
        
        if ((action === 'Resolved' || action === 'Rejected') && !resolutionNote.trim()) {
            alert('Resolution Note is required to send to the student.');
            return;
        }

        try {
            setActionLoading(true);
            await axios.post(`/hod/complaints/${selectedComplaint.complaint_id}/action`, {
                action_taken: action,
                internal_note: internalNote,
                resolution_note: resolutionNote
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            
            setSelectedComplaint(null);
            setInternalNote('');
            setResolutionNote('');
            fetchComplaints(activeTab);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to submit action.');
        } finally {
            setActionLoading(false);
        }
    };

    const StatusBadge = ({ verifiedTrue, hoursRemaining }) => {
        if (verifiedTrue) {
            return <span className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold border border-emerald-500/30 flex items-center gap-1"><CheckCircle size={12}/> Verified True</span>;
        }
        if (hoursRemaining < 24) {
            return <span className="bg-rose-500/20 text-rose-400 px-3 py-1 rounded-full text-xs font-bold border border-rose-500/30 flex items-center gap-1"><AlertTriangle size={12}/> Critical Priority</span>;
        }
        return <span className="bg-slate-700 text-slate-300 px-3 py-1 rounded-full text-xs font-bold">Standard Priority</span>;
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl mb-8 gap-4">
                <h1 className="text-2xl font-bold flex items-center gap-3 w-full md:w-auto">
                    <span className="bg-indigo-500/20 text-indigo-400 p-2 rounded-lg"><LayoutList size={24} /></span> 
                    HOD Dashboard <span className="text-sm font-normal text-slate-400 block md:inline ml-0 md:ml-4">Branch: {user?.branch}</span>
                </h1>
                <div className="flex items-center gap-4">
                    <button onClick={logout} className="flex items-center gap-2 bg-slate-700 hover:bg-red-600 px-4 py-2 rounded-lg transition-all font-semibold shadow-sm text-sm active:scale-95 text-white">
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto mb-8 flex gap-4 border-b border-slate-700 pb-4">
                <button 
                    onClick={() => setActiveTab('active')}
                    className={`px-6 py-2 rounded-lg font-bold transition-all ${activeTab === 'active' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                >
                    Active Queue
                </button>
                <button 
                    onClick={() => setActiveTab('escalated')}
                    className={`px-6 py-2 rounded-lg font-bold transition-all ${activeTab === 'escalated' ? 'bg-rose-600 text-white shadow-lg shadow-rose-500/20' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                >
                    Escalated
                </button>
            </div>

            <div className="max-w-7xl mx-auto">
                {loading ? (
                    <div className="text-center py-20 text-slate-400">Loading complaints...</div>
                ) : error ? (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-center">{error}</div>
                ) : complaints.length === 0 ? (
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center flex flex-col items-center justify-center">
                        <CheckCircle className="w-16 h-16 text-emerald-500/50 mb-4" />
                        <h2 className="text-xl font-bold text-white mb-2">You're all caught up!</h2>
                        <p className="text-slate-400">No {activeTab} complaints in your branch.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {complaints.map(c => (
                            <div key={c.complaint_id} className="bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl hover:border-indigo-500/30 transition-colors flex flex-col">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <div className="flex gap-2 mb-2 items-center flex-wrap">
                                            <span className="bg-indigo-900/50 text-indigo-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{c.category}</span>
                                            {activeTab === 'active' && <StatusBadge verifiedTrue={c.verifiedTrue} hoursRemaining={c.hoursRemaining} />}
                                            {c.escalated && <span className="bg-rose-500/20 text-rose-400 px-3 py-1 rounded-full text-xs font-bold border border-rose-500/30"><AlertTriangle size={12} className="inline mr-1"/> Escalated</span>}
                                        </div>
                                        <p className="text-sm font-medium text-slate-400 mt-2">Section: <span className="text-white">{c.section}</span> | Filed: {new Date(c.filed_at).toLocaleDateString()}</p>
                                    </div>
                                    {activeTab === 'active' && (
                                        <div className={`text-right ${c.hoursRemaining < 24 ? 'text-rose-400' : 'text-slate-400'}`}>
                                            <div className="font-mono text-2xl font-bold">{c.hoursRemaining}h</div>
                                            <div className="text-xs uppercase font-bold tracking-wider opacity-80">Remaining</div>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-4 mb-6 flex-1 text-slate-300 text-sm leading-relaxed">
                                    "{c.description}"
                                </div>
                                
                                <div className="flex justify-between items-center mt-auto pt-4 border-t border-slate-700">
                                    <div className="flex items-center text-sm text-slate-400">
                                        <Search className="w-4 h-4 mr-2" />
                                        Identity: <span className="text-white ml-1 font-mono bg-slate-900 px-2 py-0.5 rounded">Anonymous</span>
                                    </div>
                                    
                                    {activeTab === 'active' && (
                                        <button 
                                            onClick={() => { setSelectedComplaint(c); setAction('Resolved'); }}
                                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-bold text-sm transition-colors shadow-lg shadow-indigo-600/20"
                                        >
                                            Take Action
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {selectedComplaint && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
                        <div className="bg-slate-900/50 p-6 border-b border-slate-700 flex justify-between items-center">
                            <h2 className="text-xl font-bold flex items-center gap-2"><MessageSquare className="w-5 h-5 text-indigo-400"/> Case Action</h2>
                            <button onClick={() => setSelectedComplaint(null)} className="text-slate-400 hover:text-white transition-colors">Close</button>
                        </div>
                        
                        <form onSubmit={handleActionSubmit} className="p-6 space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Action Type</label>
                                <select 
                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500"
                                    value={action}
                                    onChange={(e) => setAction(e.target.value)}
                                >
                                    <option value="Resolved">Mark as Resolved</option>
                                    <option value="Rejected">Mark as Rejected</option>
                                    <option value="Under Review - Note Added">Keep Under Review & Add Note</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Internal Notes (Hidden from Student)</label>
                                <textarea 
                                    rows="3"
                                    placeholder="Private details for college records..."
                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-600"
                                    value={internalNote}
                                    onChange={(e) => setInternalNote(e.target.value)}
                                ></textarea>
                            </div>

                            {(action === 'Resolved' || action === 'Rejected') && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-2">Message to Student (Required)</label>
                                    <textarea 
                                        required
                                        rows="3"
                                        placeholder={`Reason for ${action.toLowerCase()}...`}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-600"
                                        value={resolutionNote}
                                        onChange={(e) => setResolutionNote(e.target.value)}
                                    ></textarea>
                                </div>
                            )}

                            <div className="flex gap-4 pt-4 border-t border-slate-700">
                                <button type="button" onClick={() => setSelectedComplaint(null)} className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-bold transition-colors">Cancel</button>
                                <button type="submit" disabled={actionLoading} className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-bold flex justify-center items-center gap-2 shadow-lg shadow-indigo-600/20 disabled:opacity-50">
                                    {actionLoading ? 'Saving...' : 'Confirm Action'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HodDashboard;
