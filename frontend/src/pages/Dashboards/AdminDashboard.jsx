import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { LogOut, Shield, Users, Plus, Trash2, Edit3, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const AdminDashboard = () => {
    const { logout, user } = useContext(AuthContext);
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Modal
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', email: '', role: 'HOD', branch: '', phone: '' });
    const [actionLoading, setActionLoading] = useState(false);
    const [modalError, setModalError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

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
            setError(err.response?.data?.error || 'Failed to sync internal directory.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setModalError('');
        setSuccessMessage('');
        
        try {
            setActionLoading(true);
            const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/admin/users', formData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            
            const dp = res.data.defaultPassword;
            if (dp) {
                alert(`SUCCESS! Passwords are automatically hashed and are unrecoverable.\n\nPlease provide ${formData.name} with this temporary login password: \n\n${dp}`);
            }
            
            setShowModal(false);
            setFormData({ name: '', email: '', role: 'HOD', branch: '', phone: '' });
            fetchStaff();
        } catch (err) {
            setModalError(err.response?.data?.error || 'Creation failed.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Are you certain you want to systematically purge ${name} from the college infrastructure?`)) return;

        try {
            await axios.delete(`/admin/users/${id}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            fetchStaff();
        } catch (err) {
            alert(err.response?.data?.error || 'Wipe failed. System constraint likely enabled.');
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl mb-8 gap-4">
                <h1 className="text-2xl font-bold flex items-center gap-3">
                    <span className="bg-fuchsia-500/20 text-fuchsia-400 p-2 rounded-lg"><Shield size={24} /></span> 
                    Root Administrator Console
                </h1>
                <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-slate-400 hidden sm:inline">Authority: <span className="text-fuchsia-400 font-bold uppercase">{user?.role}</span></span>
                    <button onClick={logout} className="flex items-center gap-2 bg-slate-700 hover:bg-red-600 px-4 py-2 rounded-lg transition-all font-semibold shadow-sm text-sm active:scale-95 text-white">
                        <LogOut size={16} /> <span className="hidden sm:inline">Logout</span>
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto mb-8 flex flex-col md:flex-row justify-between md:items-center bg-slate-800 p-4 rounded-xl border border-slate-700 gap-4">
                <div className="flex items-center gap-3 text-slate-300">
                    <Users size={20} className="text-slate-500"/>
                    <span className="font-bold">{staff.length} Active System Operatives</span>
                </div>
                <div className="flex items-center gap-4">
                    <Link to="/analytics" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center gap-2">
                        <BarChart3 size={18} /> Global Analytics
                    </Link>
                    <button 
                        onClick={() => setShowModal(true)}
                        className="bg-fuchsia-600 hover:bg-fuchsia-700 text-white px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2"
                    >
                        <Plus size={18} /> Provision Account
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto">
                {loading ? (
                    <div className="text-center py-20 text-slate-400">Loading infrastructure data...</div>
                ) : error ? (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-center">{error}</div>
                ) : staff.length === 0 ? (
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center text-slate-400">
                        No HOD or Principal accounts detected. The system is idle.
                    </div>
                ) : (
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-slate-300">
                                <thead className="bg-slate-900/50 text-xs uppercase text-slate-500 font-bold border-b border-slate-700">
                                    <tr>
                                        <th className="px-6 py-4">Operative Name</th>
                                        <th className="px-6 py-4">System Role</th>
                                        <th className="px-6 py-4">Assigned Branch</th>
                                        <th className="px-6 py-4">Contact Gateway</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {staff.map((s) => (
                                        <tr key={s.user_id} className="border-b border-slate-700/50 hover:bg-slate-800/50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-white">{s.name}</td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${s.role === 'Principal' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                                    {s.role}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 font-mono">{s.branch || '-'}</td>
                                            <td className="px-6 py-4">
                                                <div className="truncate max-w-[200px] text-white">{s.email}</div>
                                                <div className="text-xs text-slate-500 mt-1">{s.phone || 'No direct dial'}</div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button onClick={() => handleDelete(s.user_id, s.name)} className="text-rose-500/80 hover:text-white hover:bg-rose-500 p-2 rounded-lg transition-all ml-2 border border-rose-500/30 hover:border-rose-500">
                                                    <Trash2 size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Create Account Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-800 border border-fuchsia-500/30 rounded-2xl w-full max-w-md shadow-2xl shadow-fuchsia-900/20 overflow-hidden">
                        <div className="bg-slate-900/50 p-6 border-b border-slate-700 flex justify-between items-center">
                            <h2 className="text-xl font-bold flex items-center gap-2"><Shield className="w-5 h-5 text-fuchsia-400"/> Network Provisioning</h2>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white transition-colors">Close</button>
                        </div>
                        
                        <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
                            {modalError && <div className="text-rose-400 text-sm font-bold bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">{modalError}</div>}
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">Full Name</label>
                                <input required type="text" className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-fuchsia-500" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">Official Email</label>
                                <input required type="email" className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-fuchsia-500" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-1">Authorization Role</label>
                                    <select className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-fuchsia-500" value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}>
                                        <option value="HOD">HOD</option>
                                        <option value="Principal">Principal</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-1">Branch Target</label>
                                    <select disabled={formData.role !== 'HOD'} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-fuchsia-500 disabled:opacity-50" value={formData.branch} onChange={(e) => setFormData({...formData, branch: e.target.value})}>
                                        <option value="">-</option>
                                        <option value="CSE">CSE</option>
                                        <option value="ECE">ECE</option>
                                        <option value="IT">IT</option>
                                        <option value="MECH">MECH</option>
                                        <option value="CIVIL">CIVIL</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">WhatsApp Mobile (w/ Area Code)</label>
                                <input type="text" placeholder="+1234567890" className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-fuchsia-500 font-mono" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                            </div>

                            <p className="text-xs text-slate-500 mt-2">Accounts are generated with a secure system password hash automatically. You will be provided the temporary plaintext version immediately. Ensure valid formatting to map notifications accurately.</p>

                            <div className="pt-4 border-t border-slate-700 mt-4">
                                <button type="submit" disabled={actionLoading} className="w-full py-3 bg-fuchsia-600 hover:bg-fuchsia-700 text-white rounded-xl font-bold flex justify-center items-center shadow-lg shadow-fuchsia-600/20 disabled:opacity-50 transition-all">
                                    {actionLoading ? 'Provisioning...' : 'Provision Secure Operative'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
