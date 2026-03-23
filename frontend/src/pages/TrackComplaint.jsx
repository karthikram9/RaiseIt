import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Search, ChevronLeft, ShieldAlert, CheckCircle, Clock, AlertTriangle, FileText, ArrowRight, Users } from 'lucide-react';

const TrackComplaint = () => {
    const [token, setToken] = useState('');
    const [complaint, setComplaint] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!token.trim()) return;

        try {
            setLoading(true);
            setError(null);
            setComplaint(null);
            
            const res = await axios.get(`/complaints/track/${token.trim()}`);
            setComplaint(res.data.complaint);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to locate complaint.');
        } finally {
            setLoading(false);
        }
    };

    const StatusNode = ({ icon, title, description, active, completed, isAlert = false }) => {
        let bgColor = active ? 'bg-indigo-600' : (completed ? 'bg-emerald-600' : 'bg-slate-700');
        let ringColor = active ? 'ring-indigo-500/50' : (completed ? 'ring-emerald-500/50' : 'ring-transparent');
        let textColor = active ? 'text-white' : (completed ? 'text-slate-200' : 'text-slate-500');

        if (isAlert) {
            bgColor = active ? 'bg-rose-600' : bgColor;
            ringColor = active ? 'ring-rose-500/50' : ringColor;
        }

        return (
            <div className={`relative flex gap-6 pb-12 last:pb-0 group`}>
                <div className="absolute left-[20px] top-[40px] bottom-[-10px] w-0.5 bg-slate-700 group-last:hidden"></div>
                <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${bgColor} ring-4 ${ringColor} text-white shadow-lg transition-all`}>
                    {icon}
                </div>
                <div className="pt-2">
                    <h3 className={`font-bold text-lg mb-1 ${textColor}`}>{title}</h3>
                    <div className={`text-sm ${active || completed ? 'text-slate-300' : 'text-slate-500'}`}>{description}</div>
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center py-12 px-4">
            
            <div className="w-full max-w-3xl mb-12 relative z-10">
                <Link to="/student" className="inline-flex items-center text-slate-400 hover:text-white transition-colors mb-6 font-medium">
                    <ChevronLeft size={20} className="mr-1" /> Back to Dashboard
                </Link>

                <div className="bg-slate-800 border-2 border-slate-700 focus-within:border-indigo-500 p-2 rounded-2xl shadow-2xl transition-all shadow-black/50 overflow-hidden relative group">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-emerald-500/10 opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                    <form onSubmit={handleSearch} className="flex relative z-10">
                        <div className="flex items-center pl-4 pr-2 text-slate-400">
                            <Search size={24} />
                        </div>
                        <input 
                            type="text" 
                            placeholder="Enter your tracking Token (UUID)..." 
                            className="w-full bg-transparent border-none focus:ring-0 text-white px-2 py-4 text-lg font-mono placeholder:text-slate-500 placeholder:font-sans"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                        />
                        <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl ml-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-95 flex items-center gap-2">
                            {loading ? 'Scanning...' : <>Track <ArrowRight size={18}/></>}
                        </button>
                    </form>
                </div>
                
                {error && (
                    <div className="mt-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-center flex items-center justify-center gap-2 animate-in fade-in slide-in-from-top-2">
                        <ShieldAlert size={20} /> {error}
                    </div>
                )}
            </div>

            {complaint && (
                <div className="w-full max-w-3xl bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl p-8 mb-12 animate-in fade-in slide-in-from-bottom-8 duration-500">
                    
                    <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-10 pb-6 border-b border-slate-700">
                        <div>
                            <span className="bg-indigo-900/50 text-indigo-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-block">{complaint.category}</span>
                            <h2 className="text-2xl font-bold flex items-center gap-2 mb-2">
                                <FileText className="text-slate-400"/> Issue Tracker
                            </h2>
                            <p className="text-slate-400 font-mono text-sm max-w-md truncate">ID: {complaint.complaint_id}</p>
                        </div>
                        <div className="text-left md:text-right">
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Status</p>
                            <p className={`text-xl font-bold ${complaint.status === 'Resolved' ? 'text-emerald-400' : (complaint.status === 'Rejected' ? 'text-rose-400' : 'text-amber-400')}`}>
                                {complaint.status}
                            </p>
                        </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-12 text-slate-300 leading-relaxed shadow-inner">
                        "{complaint.description}"
                    </div>

                    <div className="px-4">
                        <StatusNode 
                            icon={<CheckCircle size={20} />}
                            title="Complaint Logged securely"
                            description={`Filed on ${new Date(complaint.filed_at).toLocaleString()}`}
                            completed={true}
                        />
                        
                        <StatusNode 
                            icon={<Users size={20} />}
                            title="Peer Validation Phase"
                            description={complaint.final_result === 'Verified True' 
                                ? "50% majority achieved. Issue flagged as Verified True." 
                                : (new Date(complaint.voting_closed_at) < new Date() && !complaint.final_result 
                                    ? "Voting window expired (Low Credibility)" 
                                    : "Currently gathering section votes to establish credibility.")}
                            completed={complaint.final_result === 'Verified True' || (new Date(complaint.voting_closed_at) < new Date())}
                            active={complaint.final_result !== 'Verified True' && new Date(complaint.voting_closed_at) > new Date()}
                        />

                        {complaint.escalated && (
                            <StatusNode 
                                icon={<AlertTriangle size={20} />}
                                title="System Timeout Escalation"
                                description="SLA missed by HOD. Case officially escalated to Principal level for mandatory override."
                                completed={true}
                                isAlert={true}
                                active={complaint.status === 'Under Review'}
                            />
                        )}

                        <StatusNode 
                            icon={complaint.status === 'Resolved' ? <CheckCircle size={20}/> : (complaint.status === 'Rejected' ? <ShieldAlert size={20}/> : <Clock size={20}/>)}
                            title={complaint.status === 'Resolved' ? 'Resolution Reached' : (complaint.status === 'Rejected' ? 'Complaint Dismissed' : 'Awaiting Final Action')}
                            description={complaint.resolution_note 
                                ? <div className="mt-3 bg-slate-900 border border-slate-700 p-4 rounded-xl shadow-inner text-slate-300 overflow-hidden">
                                    <span className="text-indigo-400 font-bold block mb-1">Official Resolution Note:</span>
                                    {complaint.resolution_note}
                                  </div>
                                : "The administration is currently investigating your case."}
                            active={complaint.status === 'Resolved' || complaint.status === 'Rejected'}
                            completed={complaint.status === 'Resolved' || complaint.status === 'Rejected'}
                        />
                    </div>

                </div>
            )}
        </div>
    );
};

export default TrackComplaint;
