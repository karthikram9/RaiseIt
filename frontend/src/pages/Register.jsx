import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ShieldAlert, User, Mail, Grid, MapPin, Lock, Loader2, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Register = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        branch: '',
        section: '',
        password: ''
    });
    const [touched, setTouched] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const validate = () => {
        const errs = {};
        if (!formData.name.trim()) errs.name = "Name required";
        if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) errs.email = "Valid email required";
        if (!formData.branch.trim()) errs.branch = "Branch required";
        if (!formData.section.trim()) errs.section = "Section required";
        if (!formData.password || formData.password.length < 6) errs.password = "Min 6 chars";
        return errs;
    };

    const errors = validate();
    const isValid = Object.keys(errors).length === 0;

    const handleBlur = (field) => {
        setTouched({ ...touched, [field]: true });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (!isValid) return;
        try {
            setLoading(true);
            setError('');
            await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/auth/register', { 
                ...formData, 
                role: 'Student' 
            });
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    const FieldInput = ({ icon: Icon, type, field, placeholder }) => {
        const hasError = touched[field] && errors[field];
        const isSuccess = touched[field] && !errors[field] && formData[field];
        
        return (
            <div>
                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Icon className={`h-5 w-5 transition-colors ${hasError ? 'text-rose-400' : isSuccess ? 'text-emerald-400' : 'text-slate-500 group-focus-within:text-indigo-400'}`} />
                    </div>
                    <input
                        type={type}
                        className={`block w-full pl-11 pr-10 py-3.5 border rounded-xl bg-slate-900/50 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${
                            hasError ? 'border-rose-500/50 focus:border-rose-500/50 focus:ring-rose-500/20' 
                            : isSuccess ? 'border-emerald-500/50 focus:border-emerald-500/50 focus:ring-emerald-500/20' 
                            : 'border-white/10 focus:border-transparent'
                        }`}
                        placeholder={placeholder}
                        value={formData[field]}
                        onChange={(e) => setFormData({...formData, [field]: e.target.value})}
                        onBlur={() => handleBlur(field)}
                        required
                    />
                    {isSuccess && (
                        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                            <CheckCircle className="h-5 w-5 text-emerald-400" />
                        </div>
                    )}
                </div>
                <AnimatePresence>
                    {hasError && (
                        <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-rose-400 text-xs font-medium mt-1.5 ml-1">
                            {errors[field]}
                        </motion.p>
                    )}
                </AnimatePresence>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-[#020817] flex">
            {/* Left Side Backdrop Graphic */}
            <div className="hidden lg:flex flex-1 relative overflow-hidden bg-slate-950 items-center justify-center border-r border-white/5">
                <div className="absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-rose-600/10 blur-[130px] rounded-full pointer-events-none"></div>
                <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-indigo-500/15 blur-[100px] rounded-full pointer-events-none"></div>
                
                <div className="shimmer absolute inset-0 opacity-10 mix-blend-overlay"></div>
                
                <div className="relative z-10 p-12 max-w-2xl">
                    <div className="flex items-center gap-3 mb-8">
                        <ShieldAlert className="w-12 h-12 text-indigo-500 border border-indigo-500/20 rounded-xl p-2 bg-indigo-500/10" />
                        <h1 className="text-5xl font-bold tracking-tight text-white">Join Raise<span className="text-indigo-500">It</span></h1>
                    </div>
                    <p className="text-2xl font-light text-slate-300 leading-relaxed max-w-lg mb-8">
                        Empower your academic environment. Ensure your voice drives actionable reform.
                    </p>
                    <div className="flex gap-4 items-center">
                        <div className="h-1 w-12 bg-indigo-500 rounded-full"></div>
                        <div className="h-1 w-4 bg-indigo-500/30 rounded-full"></div>
                        <div className="h-1 w-4 bg-indigo-500/30 rounded-full"></div>
                    </div>
                </div>
            </div>

            {/* Right Side Form Panel */}
            <div className="flex-1 flex flex-col justify-center items-center p-6 relative">
                
                <div className="w-full max-w-lg">
                    <div className="lg:hidden flex items-center justify-center gap-2 mb-8 mt-4">
                        <ShieldAlert className="w-8 h-8 text-indigo-500" />
                        <h1 className="text-3xl font-bold tracking-tight text-white">Raise<span className="text-indigo-500">It</span></h1>
                    </div>

                    <div className="glass rounded-[2rem] p-8 md:p-10 shadow-2xl relative overflow-hidden card-hover mix-blend-lighten">
                        <div className="text-center mb-8 relative z-10">
                            <h2 className="text-2xl font-bold text-white mb-2">Create Student Profile</h2>
                            <p className="text-sm text-slate-400">Establish your secure institutional entity</p>
                        </div>

                        {error && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl mb-6 text-sm font-medium flex items-center justify-center gap-2 relative z-10">
                                <ShieldAlert size={16} /> {error}
                            </motion.div>
                        )}

                        <form onSubmit={handleRegister} className="space-y-5 relative z-10">
                            
                            <FieldInput icon={User} type="text" field="name" placeholder="Full Registered Name" />
                            <FieldInput icon={Mail} type="email" field="email" placeholder="Institutional Email" />
                            
                            <div className="grid grid-cols-2 gap-4">
                                <FieldInput icon={Grid} type="text" field="branch" placeholder="Branch (e.g. CSE)" />
                                <FieldInput icon={MapPin} type="text" field="section" placeholder="Section (e.g. A)" />
                            </div>

                            <FieldInput icon={Lock} type="password" field="password" placeholder="Secure Password" />

                            <button
                                type="submit"
                                disabled={!isValid || loading}
                                className="w-full flex justify-center items-center gap-2 py-4 px-4 rounded-xl shadow-lg shadow-indigo-500/20 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 flex-1 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500 transition-all active:scale-[0.98] disabled:opacity-50 mt-4 relative overflow-hidden disabled:cursor-not-allowed"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin"/> : 'Initialize Profile Registration'}
                            </button>
                        </form>
                    </div>

                    <div className="mt-8 text-center pb-8 border-b border-white/5">
                        <p className="text-sm font-medium text-slate-500">
                            Existing entity? <Link to="/login" className="text-indigo-400 hover:text-indigo-300 transition-colors ml-1">Access Portal</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
