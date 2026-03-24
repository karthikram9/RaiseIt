import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import SkeletonLoader from '../../components/SkeletonLoader';
import toast from 'react-hot-toast';
import { LayoutList, AlertTriangle, CheckCircle, Search, MessageSquare, Inbox } from 'lucide-react';
import axios from 'axios';
import OnboardingModal from '../../components/OnboardingModal';
import Layout from '../../components/Layout';

const STATUS_STYLES = {
    pending:      'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
    'under review': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    resolved:     'bg-green-500/15 text-green-400 border-green-500/30',
    escalated:    'bg-red-500/15 text-red-400 border-red-500/30',
    rejected:     'bg-gray-500/15 text-gray-400 border-gray-500/30',
};

const StatusBadge = ({ status }) => {
    const s = (status || 'pending').toLowerCase();
    const styleClass = STATUS_STYLES[s] || STATUS_STYLES.pending;
    return (
        <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${styleClass}`}>
            {status?.replace('_', ' ')}
        </span>
    );
};

const ImageGallery = ({ urls }) => {
  const [current, setCurrent] = React.useState(0);
  if (!urls || urls.length === 0) return (
    <p className="text-sm text-gray-400 italic">No proof uploaded.</p>
  );
  return (
    <div className="mt-4 rounded-xl overflow-hidden border border-white/10 mb-2 bg-black/50">
      <div className="relative aspect-video flex items-center justify-center group">
        <img
          src={urls[current]}
          alt={`Proof ${current + 1}`}
          className="max-h-full max-w-full object-contain"
          onError={(e) => { e.target.src = '/placeholder.png'; }}
        />
        {urls.length > 1 && (
          <>
            <button
              onClick={() => setCurrent(p => (p - 1 + urls.length) % urls.length)}
              className="absolute left-2 bg-black/60 hover:bg-black/90 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg transition opacity-0 group-hover:opacity-100"
            >‹</button>
            <button
              onClick={() => setCurrent(p => (p + 1) % urls.length)}
              className="absolute right-2 bg-black/60 hover:bg-black/90 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg transition opacity-0 group-hover:opacity-100"
            >›</button>
          </>
        )}
      </div>
      {urls.length > 1 && (
          <div className="flex gap-2 p-2 bg-white/5 overflow-x-auto">
            {urls.map((url, i) => (
              <img
                key={i}
                src={url}
                onClick={() => setCurrent(i)}
                className={`h-12 w-16 object-cover rounded cursor-pointer border-2 transition ${
                  i === current ? 'border-indigo-400' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              />
            ))}
          </div>
      )}
    </div>
  );
};

const HodDashboard = () => {
    const { user } = useContext(AuthContext);
    const [activeTab, setActiveTab] = useState('active');
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');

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
            toast.error('Something went wrong. Please try again.');
            setError('Could not fetch complaints.');
        } finally {
            setLoading(false);
        }
    };

    const handleActionSubmit = async (e) => {
        e.preventDefault();
        
        if ((action === 'Resolved' || action === 'Rejected') && !resolutionNote.trim()) {
            toast.error('Resolution Note is required to send to the student.');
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
            toast.success('Action taken successfully');
            fetchComplaints(activeTab);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to submit action.');
        } finally {
            setActionLoading(false);
        }
    };

    const filtered = complaints.filter(c => {
        const matchSearch =
            (c.category || '').toLowerCase().includes(search.toLowerCase()) ||
            (c.description || '').toLowerCase().includes(search.toLowerCase()) ||
            (c.complaint_id || '').toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all' || c.status === statusFilter;
        const matchDate = (() => {
            if (dateFilter === 'all') return true;
            const days = dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : 90;
            return new Date(c.filed_at) >= new Date(Date.now() - days * 86400000);
        })();
        const matchPriority = priorityFilter === 'all' || 
            (priorityFilter === 'high' && (c.verifiedTrue || c.hoursRemaining < 24)) ||
            (priorityFilter === 'medium' && (!c.verifiedTrue && c.hoursRemaining >= 24 && c.hoursRemaining <= 48)) ||
            (priorityFilter === 'low' && (!c.verifiedTrue && c.hoursRemaining > 48));
        return matchSearch && matchStatus && matchDate && matchPriority;
    });

    const activeCount = complaints.filter(c => c.status !== 'Resolved' && c.status !== 'Rejected').length;
    const criticalCount = complaints.filter(c => c.hoursRemaining < 24).length;

    const navItems = [
        { label: 'Queue Management', path: '/hod', icon: <LayoutList className="w-5 h-5" /> }
    ];

    return (
        <Layout title="Head of Department Dashboard" navItems={navItems}>
            <OnboardingModal role="HOD" />
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="glass card-hover rounded-2xl p-5">
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Queue Count</p>
                    <p className="text-3xl font-bold text-white">{activeCount}</p>
                    <p className="text-xs text-gray-500 mt-1">Total active items</p>
                </div>
                <div className="glass card-hover rounded-2xl p-5 border-rose-500/20">
                    <p className="text-xs text-rose-400 uppercase tracking-wider mb-1">Critical Priority</p>
                    <p className="text-3xl font-bold text-white">{criticalCount}</p>
                    <p className="text-xs text-gray-500 mt-1">{"<"} 24h SLA remaining</p>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <div className="flex bg-white/5 rounded-xl p-1 relative z-10">
                    <button 
                        onClick={() => setActiveTab('active')}
                        className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${
                            activeTab === 'active' 
                                ? 'bg-indigo-600 text-white shadow-lg' 
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        Active Queue
                    </button>
                    <button 
                        onClick={() => setActiveTab('escalated')}
                        className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${
                            activeTab === 'escalated' 
                                ? 'bg-rose-600 text-white shadow-lg' 
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        Escalated
                    </button>
                </div>
                
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search..."
                            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-indigo-500/50 transition-all text-sm"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-indigo-500/50 transition-all text-sm"
                    >
                        <option value="all" className="bg-slate-900">All Status</option>
                        <option value="Pending" className="bg-slate-900">Pending</option>
                        <option value="Under Review" className="bg-slate-900">Under Review</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <SkeletonLoader rows={4} />
            ) : error ? (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-center">{error}</div>
            ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4">
                        <Inbox className="w-8 h-8 text-gray-500" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">Queue empty</h3>
                    <p className="text-sm text-gray-400">No {activeTab} complaints matching criteria.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
                    {filtered.map(c => (
                        <div key={c.complaint_id} className="glass card-hover rounded-2xl p-6 flex flex-col relative overflow-hidden">
                            {c.hoursRemaining < 24 && activeTab === 'active' && (
                                <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500/20 rounded-bl-full -mr-8 -mt-8 pointer-events-none"></div>
                            )}
                            
                            <div className="flex items-start justify-between gap-3 mb-4 relative z-10">
                                <div>
                                    <div className="flex flex-wrap gap-2 items-center mb-2">
                                        <span className="bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-indigo-500/20">{c.category}</span>
                                        <StatusBadge status={c.status} />
                                        {c.verifiedTrue && <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20 flex items-center gap-1"><CheckCircle size={10}/>Verified</span>}
                                        {c.escalated && <span className="bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-rose-500/20 flex items-center gap-1"><AlertTriangle size={10}/>Escalated</span>}
                                    </div>
                                    <h3 className="font-semibold text-white mono text-xs mb-1 truncate max-w-[200px]" title={c.complaint_id}>{c.complaint_id}</h3>
                                    <p className="text-xs text-gray-400">Section: {c.section} • Filed: {new Date(c.filed_at).toLocaleDateString()}</p>
                                </div>
                                {activeTab === 'active' && (
                                    <div className={`text-right ${c.hoursRemaining < 24 ? 'text-rose-400' : 'text-slate-400'}`}>
                                        <div className="font-mono text-2xl font-bold leading-none">{c.hoursRemaining}h</div>
                                        <div className="text-[10px] uppercase font-bold tracking-wider opacity-80 mt-1">SLA Limit</div>
                                    </div>
                                )}
                            </div>
                            
                            <div className="bg-black/20 rounded-xl p-4 mb-4 flex-1 text-slate-300 text-sm leading-relaxed border border-white/5 relative z-10">
                                "{c.description}"
                            </div>
                            
                            <div className="relative z-10">
                                <ImageGallery urls={Array.isArray(c.proof_urls) ? c.proof_urls : c.proof_url ? [c.proof_url] : []} />
                            </div>
                            
                            <div className="flex justify-between items-center mt-auto pt-4 border-t border-white/5 relative z-10">
                                <div className="text-xs text-slate-500 flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-slate-600"></div> Anonymous Identity
                                </div>
                                
                                {activeTab === 'active' && (
                                    <button 
                                        onClick={() => { setSelectedComplaint(c); setAction('Resolved'); }}
                                        className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-all active:scale-95 shadow-lg shadow-indigo-500/20"
                                    >
                                        Case Action
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selectedComplaint && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="glass bg-slate-900/90 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden border border-white/10">
                        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                            <h2 className="text-lg font-bold flex items-center gap-2 text-white"><MessageSquare className="w-5 h-5 text-indigo-400"/> Administrative Resolution</h2>
                        </div>
                        
                        <form onSubmit={handleActionSubmit} className="p-6 space-y-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Record Action Type</label>
                                <select 
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                                    value={action}
                                    onChange={(e) => setAction(e.target.value)}
                                >
                                    <option value="Resolved" className="bg-slate-900">Mark as Resolved (Close Case)</option>
                                    <option value="Rejected" className="bg-slate-900">Mark as Rejected (Dismiss Case)</option>
                                    <option value="Under Review - Note Added" className="bg-slate-900">Under Review (Add Student Note)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Private Institutional Notes</label>
                                <textarea 
                                    rows="2"
                                    placeholder="Hidden from student..."
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600 text-sm"
                                    value={internalNote}
                                    onChange={(e) => setInternalNote(e.target.value)}
                                ></textarea>
                            </div>

                            {(action === 'Resolved' || action === 'Rejected') && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Public Resolution Abstract <span className="text-rose-400">*</span></label>
                                    <textarea 
                                        required
                                        rows="3"
                                        placeholder="Visible to tracking token holder..."
                                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600 text-sm"
                                        value={resolutionNote}
                                        onChange={(e) => setResolutionNote(e.target.value)}
                                    ></textarea>
                                </div>
                            )}

                            <div className="flex gap-3 pt-6 border-t border-white/10 mt-6">
                                <button type="button" onClick={() => setSelectedComplaint(null)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-slate-300 bg-white/5 hover:bg-white/10 transition-all border border-white/5">Cancel</button>
                                <button type="submit" disabled={actionLoading} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 flex items-center justify-center gap-2">
                                    {actionLoading ? 'Committing...' : 'Commit Decision'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </Layout>
    );
};

export default HodDashboard;
