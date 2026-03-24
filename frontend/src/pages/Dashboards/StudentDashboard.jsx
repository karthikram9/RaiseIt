import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { FileText, Activity, UserCheck, ThumbsUp, ThumbsDown, Search, Inbox, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import SkeletonLoader from '../../components/SkeletonLoader';
import toast from 'react-hot-toast';
import OnboardingModal from '../../components/OnboardingModal';
import Layout from '../../components/Layout';

const STATUS_STYLES = {
    pending:      'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
    under_review: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    resolved:     'bg-green-500/15 text-green-400 border-green-500/30',
    escalated:    'bg-red-500/15 text-red-400 border-red-500/30',
    rejected:     'bg-gray-500/15 text-gray-400 border-gray-500/30',
};

const StatusBadge = ({ status }) => (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
        {status?.replace('_', ' ')}
    </span>
);

const StudentDashboard = () => {
    const { user } = useContext(AuthContext);
    const [pendingVotes, setPendingVotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');

    useEffect(() => {
        if(user && user.role === 'Student') {
             fetchPendingVotes();
        } else {
             setLoading(false);
        }
    }, [user]);

    const fetchPendingVotes = async () => {
        try {
            setLoading(true);
            const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/votes/pending', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setPendingVotes(res.data.pendingVotes || []);
        } catch (err) {
            console.error(err);
            toast.error('Something went wrong. Please try again.');
            setError('Could not fetch pending votes.');
        } finally {
            setLoading(false);
        }
    };

    const handleVote = async (complaintId, voteValue) => {
        try {
            await axios.post(`/votes/${complaintId}`, { vote: voteValue }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setPendingVotes(pendingVotes.filter(v => v.complaint_id !== complaintId));
            toast.success('Vote submitted successfully');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to submit vote');
        }
    };

    const filtered = pendingVotes.filter(c => {
        const matchSearch =
            (c.message || '').toLowerCase().includes(search.toLowerCase()) ||
            (c.complaint_id || '').toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all';
        const matchDate = (() => {
            if (dateFilter === 'all') return true;
            const days = dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : 90;
            return new Date(c.expires_at) >= new Date(Date.now() - days * 86400000); 
        })();
        return matchSearch && matchStatus && matchDate;
    });

    const navItems = [
        { label: 'Dashboard Overview', path: '/student', icon: <UserCheck className="w-5 h-5" /> },
        { label: 'File Complaint', path: '/student/file-complaint', icon: <FileText className="w-5 h-5" /> },
        { label: 'Track Status', path: '/student/track', icon: <Activity className="w-5 h-5" /> }
    ];

    return (
        <Layout title="Student Dashboard" navItems={navItems}>
            <OnboardingModal role="student" />
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="glass card-hover rounded-2xl p-5">
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Pending Votes</p>
                    <p className="text-3xl font-bold text-white">{pendingVotes.length}</p>
                    <p className="text-xs text-gray-500 mt-1">Require section validation</p>
                </div>
                <div className="glass card-hover rounded-2xl p-5">
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Your Branch</p>
                    <p className="text-3xl font-bold text-white max-w-full truncate" title={user?.branch}>{user?.branch || 'N/A'}</p>
                    <p className="text-xs text-gray-500 mt-1">Section {user?.section || 'N/A'}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between mb-2">
                        <div>
                            <h2 className="text-xl font-bold text-white">Section Actions</h2>
                            <p className="text-sm text-gray-400 mt-0.5">Quick functions for issue management</p>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Link to="/student/file-complaint" className="glass card-hover rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-colors h-full group">
                            <div className="w-16 h-16 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-4 group-hover:bg-indigo-600/30 transition-colors">
                                <FileText className="w-8 h-8 text-indigo-400" />
                            </div>
                            <h2 className="text-lg font-bold mb-2 text-white">File a Complaint</h2>
                            <p className="text-gray-400 mb-6 text-sm px-4">Raise an issue anonymously or natively. We ensure your identity remains protected.</p>
                            <button className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-all w-full mt-auto">
                                Start New Complaint
                            </button>
                        </Link>
                        
                        <Link to="/student/track" className="glass card-hover rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-colors h-full group">
                            <div className="w-16 h-16 rounded-full bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center mb-4 group-hover:bg-emerald-600/30 transition-colors">
                                <Activity className="w-8 h-8 text-emerald-400" />
                            </div>
                            <h2 className="text-lg font-bold mb-2 text-white">Track Status</h2>
                            <p className="text-gray-400 mb-6 text-sm px-4">Check the status of an existing complaint using your tracking token securely.</p>
                            <button className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-all w-full mt-auto">
                                Track Application
                            </button>
                        </Link>
                    </div>
                </div>

                <div className="glass rounded-2xl flex flex-col h-[600px] overflow-hidden">
                    <div className="p-6 border-b border-white/5 bg-slate-900/50 flex-shrink-0">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            {pendingVotes.length > 0 && (
                                <span className="relative flex h-3 w-3">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                                </span>
                            )}
                            Pending Section Votes
                        </h2>
                        <p className="text-xs text-gray-400 mt-2">Validate anonymous complaints from your class. 50% majority required.</p>
                    </div>
                    
                    <div className="p-4 flex-1 overflow-y-auto">
                        {loading ? (
                            <SkeletonLoader rows={4} />
                        ) : error ? (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-sm text-center">{error}</div>
                        ) : (
                            <>
                                <div className="space-y-3 mb-6">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                        <input
                                            value={search}
                                            onChange={e => setSearch(e.target.value)}
                                            placeholder="Search pending complaints..."
                                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/20 border border-white/5 text-white placeholder-gray-500 outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all text-sm"
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <select
                                            value={dateFilter}
                                            onChange={e => setDateFilter(e.target.value)}
                                            className="flex-1 px-3 py-2 rounded-xl bg-black/20 border border-white/5 text-white outline-none focus:border-indigo-500/50 transition-all text-sm"
                                        >
                                            <option value="all" className="bg-slate-900 text-white">All Time</option>
                                            <option value="7d" className="bg-slate-900 text-white">Last 7 Days</option>
                                            <option value="30d" className="bg-slate-900 text-white">Last 30 Days</option>
                                        </select>
                                    </div>
                                </div>
                                {filtered.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-10 text-center">
                                        <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4">
                                            <Inbox className="w-8 h-8 text-gray-500" />
                                        </div>
                                        <h3 className="text-lg font-medium text-white mb-2">No pending votes</h3>
                                        <p className="text-sm text-gray-400">When section votes arise, they'll appear here.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {filtered.map(vote => (
                                            <div key={vote.complaint_id} className="glass card-hover rounded-2xl p-5 space-y-3 border-emerald-500/10 hover:border-emerald-500/30">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <h3 className="font-semibold text-white text-sm">Anonymous Complaint</h3>
                                                        <p className="text-xs text-gray-400 mono mt-1">{vote.complaint_id}</p>
                                                    </div>
                                                    <StatusBadge status="pending" />
                                                </div>
                                                <p className="text-sm text-gray-300 leading-relaxed">
                                                    "{vote.message}"
                                                </p>
                                                <div className="flex gap-2 pt-2">
                                                    <button 
                                                        onClick={() => handleVote(vote.complaint_id, true)}
                                                        className="flex-1 px-4 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/30 text-emerald-400 text-sm font-medium transition-all flex items-center justify-center gap-2 active:scale-95"
                                                    >
                                                        <ThumbsUp className="w-4 h-4" /> Yes
                                                    </button>
                                                    <button 
                                                        onClick={() => handleVote(vote.complaint_id, false)}
                                                        className="flex-1 px-4 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/40 border border-red-500/30 text-red-400 text-sm font-medium transition-all flex items-center justify-center gap-2 active:scale-95"
                                                    >
                                                        <ThumbsDown className="w-4 h-4" /> No
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>

            </div>
        </Layout>
    );
};

export default StudentDashboard;
