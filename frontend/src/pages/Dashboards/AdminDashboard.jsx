import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Shield, Plus, Trash2, BarChart3, Users, Mail, Phone, Layout as LayoutIcon, UserPlus } from 'lucide-react';
import axios from 'axios';
import SkeletonLoader from '../../components/SkeletonLoader';
import toast from 'react-hot-toast';
import OnboardingModal from '../../components/OnboardingModal';
import Layout from '../../components/Layout';

const AdminDashboard = () => {
    const { user } = useContext(AuthContext);
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Modal
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', email: '', role: 'HOD', branch: '', phone: '' });
    const [actionLoading, setActionLoading] = useState(false);
    const [modalError, setModalError] = useState('');

    useEffect(() => {
        if(user && user.role === 'Admin') fetchStaff();
        else setLoading(false);
    }, [user]);

    const fetchStaff = async () => {
        try {
            setLoading(true);
            const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/admin/users', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setStaff(res.data.users || []);
            setError(null);
        } catch (err) {
            toast.error('Something went wrong. Please try again.');
            setError(err.response?.data?.error || 'Failed to sync internal directory.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setModalError('');
        
        try {
            setActionLoading(true);
            const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/admin/users', formData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            
            const dp = res.data.defaultPassword;
            if (dp) {
                toast.success(`SUCCESS! Passwords are automatically hashed and are unrecoverable.\n\nPlease provide ${formData.name} with this temporary login password: \n\n${dp}`, { duration: 10000 });
            }
            
            setShowModal(false);
            setFormData({ name: '', email: '', role: 'HOD', branch: '', phone: '' });
            fetchStaff();
        } catch (err) {
            toast.error('Something went wrong. Please try again.');
            setModalError(err.response?.data?.error || 'Creation failed.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Are you certain you want to systematically purge ${name} from the college infrastructure?`)) return;

        try {
            await axios.delete((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + `/admin/users/${id}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Account purged');
            fetchStaff();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Wipe failed. System constraint likely enabled.');
        }
    };

    const navItems = [
        { label: 'System Hierarchy', path: '/admin', icon: <Shield className="w-5 h-5" /> },
        { label: 'Platform Analytics', path: '/analytics', icon: <BarChart3 className="w-5 h-5" /> }
    ];

    const hodCount = staff.filter(s => s.role === 'HOD').length;
    const principalCount = staff.filter(s => s.role === 'Principal').length;

    return (
        <Layout title="Root Administrator Console" navItems={navItems}>
            <OnboardingModal role="Admin" />
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="glass card-hover rounded-2xl p-5 border-fuchsia-500/20">
                    <p className="text-xs text-fuchsia-400 uppercase tracking-wider mb-1 font-bold">Network Capacity</p>
                    <p className="text-3xl font-bold text-white">{staff.length}</p>
                    <p className="text-xs text-slate-500 mt-1">Total operational staff</p>
                </div>
                <div className="glass card-hover rounded-2xl p-5 border-blue-500/20">
                    <p className="text-xs text-blue-400 uppercase tracking-wider mb-1 font-bold">Heads of Dept</p>
                    <p className="text-3xl font-bold text-white">{hodCount}</p>
                    <p className="text-xs text-slate-500 mt-1">Branch administrators</p>
                </div>
                <div className="glass card-hover rounded-2xl p-5 border-emerald-500/20">
                    <p className="text-xs text-emerald-400 uppercase tracking-wider mb-1 font-bold">Principals</p>
                    <p className="text-3xl font-bold text-white">{principalCount}</p>
                    <p className="text-xs text-slate-500 mt-1">Oversight authorities</p>
                </div>
            </div>

            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-xl font-bold text-white">Institution Registry</h2>
                    <p className="text-sm text-slate-400 mt-0.5">Manage deployed institutional operatives</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="bg-fuchsia-600 hover:bg-fuchsia-500 text-white px-5 py-2 rounded-xl text-sm font-bold transition-all shadow-lg shadow-fuchsia-600/20 active:scale-95 flex items-center justify-center gap-2"
                >
                    <UserPlus size={16} /> Deploy Operative
                </button>
            </div>

            {loading ? (
                <SkeletonLoader rows={4} />
            ) : error ? (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-center text-sm font-medium">{error}</div>
            ) : staff.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center glass rounded-3xl">
                    <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4 border border-white/10 shadow-inner">
                        <Users className="w-8 h-8 text-slate-500" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">No personnel deployed</h3>
                    <p className="text-sm text-slate-400">Deploy your first institutional administrative account.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {staff.map((s) => (
                        <div key={s.user_id} className="glass card-hover rounded-2xl p-6 flex flex-col relative overflow-hidden group">
                            <div className={`absolute top-0 right-0 w-24 h-24 rounded-bl-full -mr-12 -mt-12 pointer-events-none opacity-20 transition-opacity group-hover:opacity-40 ${s.role === 'Principal' ? 'bg-indigo-500' : 'bg-fuchsia-500'}`}></div>
                            
                            <div className="flex items-start justify-between gap-3 mb-6 relative z-10">
                                <div className="flex items-center gap-3">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg shadow-inner ${s.role === 'Principal' ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-fuchsia-500/20 text-fuchsia-400 border border-fuchsia-500/30'}`}>
                                        {s.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-md tracking-wide">{s.name}</h3>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider mt-1 inline-block border ${s.role === 'Principal' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20'}`}>
                                            {s.role}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="space-y-3 mb-6 flex-1 relative z-10">
                                <div className="flex items-center text-sm text-slate-300">
                                    <Mail className="w-4 h-4 mr-3 text-slate-500" />
                                    <span className="truncate">{s.email}</span>
                                </div>
                                <div className="flex items-center text-sm text-slate-300">
                                    <Phone className="w-4 h-4 mr-3 text-slate-500" />
                                    <span>{s.phone || 'No direct terminal'}</span>
                                </div>
                                {s.role === 'HOD' && (
                                    <div className="flex items-center text-sm text-slate-300">
                                        <LayoutIcon className="w-4 h-4 mr-3 text-slate-500" />
                                        <span className="font-bold">{s.branch} Assignment</span>
                                    </div>
                                )}
                            </div>
                            
                            <div className="pt-4 border-t border-white/5 relative z-10 flex justify-end">
                                <button 
                                    onClick={() => handleDelete(s.user_id, s.name)} 
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold transition-all border border-rose-500/20 hover:border-rose-500/50 shadow-sm"
                                >
                                    <Trash2 className="w-4 h-4" /> Purge Sector
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="glass bg-slate-900/90 border border-fuchsia-500/30 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden shadow-fuchsia-900/20">
                        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                            <h2 className="text-lg font-bold flex items-center gap-2 text-white"><UserPlus className="w-5 h-5 text-fuchsia-400"/> Network Provisioning</h2>
                        </div>
                        
                        <form onSubmit={handleCreateSubmit} className="p-6 space-y-5">
                            {modalError && <div className="text-rose-400 text-xs font-bold bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 flex items-center gap-2 shadow-inner"><div className="w-1.5 h-1.5 rounded-full bg-rose-400"></div> {modalError}</div>}
                            
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Operative Designation</label>
                                <input required type="text" placeholder="Full Name" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all text-sm placeholder:text-slate-600" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">System Comm Link</label>
                                <input required type="email" placeholder="Institutional Email" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all text-sm placeholder:text-slate-600" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Authority Level</label>
                                    <select className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all text-sm" value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}>
                                        <option value="HOD" className="bg-slate-900">Head of Dept</option>
                                        <option value="Principal" className="bg-slate-900">Principal</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Sector Target</label>
                                    <select disabled={formData.role !== 'HOD'} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all text-sm disabled:opacity-30 disabled:cursor-not-allowed" value={formData.branch} onChange={(e) => setFormData({...formData, branch: e.target.value})}>
                                        <option value="" className="bg-slate-900">- Global -</option>
                                        <option value="CSE" className="bg-slate-900">CSE</option>
                                        <option value="ECE" className="bg-slate-900">ECE</option>
                                        <option value="IT" className="bg-slate-900">IT</option>
                                        <option value="MECH" className="bg-slate-900">MECH</option>
                                        <option value="CIVIL" className="bg-slate-900">CIVIL</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">External Terminal / Phone</label>
                                <input type="text" placeholder="+1234567890 (Optional)" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all text-sm font-mono placeholder:text-slate-600 font-medium tracking-wide" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                            </div>

                            <p className="text-[10px] uppercase font-bold text-slate-500 mt-2 tracking-widest leading-relaxed">System randomly generates & encrypts password hashes natively. Initial plaintext vector shown upon success.</p>

                            <div className="flex gap-3 pt-6 border-t border-white/10 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-slate-300 bg-white/5 hover:bg-white/10 transition-all border border-white/5">Cancel Matrix</button>
                                <button type="submit" disabled={actionLoading} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-fuchsia-600 hover:bg-fuchsia-500 transition-all shadow-lg shadow-fuchsia-600/20 disabled:opacity-50 flex items-center justify-center gap-2">
                                    {actionLoading ? 'Compiling...' : 'Commit Protocol'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </Layout>
    );
};

export default AdminDashboard;
