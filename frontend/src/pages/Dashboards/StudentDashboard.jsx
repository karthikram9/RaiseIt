import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { LogOut, FileText, Activity, UserCheck, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

function ShieldCheck(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

const StudentDashboard = () => {
    const { logout, user } = useContext(AuthContext);
    const [pendingVotes, setPendingVotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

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
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to submit vote');
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl mb-8 gap-4">
                <h1 className="text-2xl font-bold flex items-center gap-3">
                    <span className="bg-indigo-500/20 text-indigo-400 p-2 rounded-lg"><UserCheck size={24} /></span> 
                    Student Dashboard
                </h1>
                <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-slate-400">Mode: <span className="text-indigo-400">{user?.role}</span></span>
                    <button onClick={logout} className="flex items-center gap-2 bg-slate-700 hover:bg-red-600 px-4 py-2 rounded-lg transition-all font-semibold shadow-sm text-sm active:scale-95 text-white">
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </div>

            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                <div className="lg:col-span-2 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 flex flex-col items-center justify-center text-center shadow-lg hover:border-indigo-500/50 transition-colors h-full">
                            <FileText className="w-16 h-16 text-indigo-500 mb-4" />
                            <h2 className="text-xl font-bold mb-2">File a Complaint</h2>
                            <p className="text-slate-400 mb-6 text-sm px-4">Raise an issue anonymously or natively. We ensure your identity remains protected.</p>
                            <Link to="/student/file-complaint" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-xl transition-colors shadow-lg shadow-indigo-600/20 mt-auto">
                                Start New Complaint
                            </Link>
                        </div>
                        
                        <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 flex flex-col items-center justify-center text-center shadow-lg hover:border-emerald-500/50 transition-colors h-full">
                            <Activity className="w-16 h-16 text-emerald-500 mb-4" />
                            <h2 className="text-xl font-bold mb-2">Track Status</h2>
                            <p className="text-slate-400 mb-6 text-sm px-4">Check the status of an existing complaint using your tracking token securely.</p>
                            <Link to="/student/track" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-xl transition-colors shadow-lg shadow-emerald-600/20 mt-auto">
                                Track Application
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-800 rounded-2xl border border-slate-700 shadow-xl overflow-hidden flex flex-col h-[500px]">
                    <div className="bg-slate-900/50 border-b border-slate-700 p-6 flex-shrink-0">
                        <h2 className="text-lg font-bold flex items-center gap-2">
                            {pendingVotes.length > 0 && (
                                <span className="relative flex h-3 w-3">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                                </span>
                            )}
                            Pending Section Votes
                        </h2>
                        <p className="text-xs text-slate-400 mt-2">Validate anonymous complaints from your class. 50% majority required.</p>
                    </div>
                    
                    <div className="p-6 flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="h-full flex items-center justify-center text-slate-500 text-sm">Loading votes...</div>
                        ) : error ? (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-sm text-center">{error}</div>
                        ) : pendingVotes.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-3">
                                <ShieldCheck className="w-12 h-12 opacity-20" />
                                <p className="text-sm">No pending votes in your section.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {pendingVotes.map(vote => (
                                    <div key={vote.complaint_id} className="bg-slate-900 border border-slate-700 p-5 rounded-xl shadow-inner">
                                        <p className="text-sm text-slate-300 font-medium leading-relaxed mb-4">
                                            "{vote.message}"
                                        </p>
                                        <div className="flex gap-3">
                                            <button 
                                                onClick={() => handleVote(vote.complaint_id, true)}
                                                className="flex-1 flex items-center justify-center gap-2 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white py-2 rounded-lg text-sm font-semibold transition-colors border border-emerald-600/30 hover:border-emerald-600"
                                            >
                                                <ThumbsUp size={16} /> Yes
                                            </button>
                                            <button 
                                                onClick={() => handleVote(vote.complaint_id, false)}
                                                className="flex-1 flex items-center justify-center gap-2 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white py-2 rounded-lg text-sm font-semibold transition-colors border border-rose-600/30 hover:border-rose-600"
                                            >
                                                <ThumbsDown size={16} /> No
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default StudentDashboard;
