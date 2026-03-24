import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ShieldAlert, User, Lock, EyeOff, Eye, Loader2 } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const Login = () => {
    const [loginMode, setLoginMode] = useState('standard');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    const navigate = useNavigate();
    const { login } = useContext(AuthContext);

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            setError('');
            const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/auth/login', { email, password });
            login(res.data.token, res.data.role);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.error || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const handleAnonymous = async (e) => {
        if (e) e.preventDefault();
        try {
            setLoading(true);
            setError('');
            const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/auth/anonymous');
            login(res.data.token, 'Anonymous');
            navigate('/student');
        } catch (err) {
            setError('Could not create anonymous session');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#020817] flex">
            {/* Left Side Backdrop Graphic */}
            <div className="hidden lg:flex flex-1 relative overflow-hidden bg-slate-950 items-center justify-center border-r border-white/5">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/20 blur-[120px] rounded-full pointer-events-none"></div>
                <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] bg-blue-500/10 blur-[100px] rounded-full pointer-events-none"></div>
                <div className="absolute bottom-1/4 left-1/4 w-[500px] h-[500px] bg-indigo-900/40 blur-[130px] rounded-full pointer-events-none"></div>
                
                <div className="shimmer absolute inset-0 opacity-10 mix-blend-overlay"></div>
                
                <div className="relative z-10 p-12 max-w-2xl">
                    <div className="flex items-center gap-3 mb-8">
                        <ShieldAlert className="w-12 h-12 text-indigo-500" />
                        <h1 className="text-5xl font-bold tracking-tight text-white">Raise<span className="text-indigo-500">It</span></h1>
                    </div>
                    <p className="text-2xl font-light text-slate-300 leading-relaxed max-w-lg mb-8">
                        The definitive standard for institutional transparency. 
                        A secure, verifiable framework for student voices.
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
                
                <div className="w-full max-w-md">
                    <div className="lg:hidden flex items-center justify-center gap-2 mb-10 mt-8">
                        <ShieldAlert className="w-8 h-8 text-indigo-500" />
                        <h1 className="text-3xl font-bold tracking-tight text-white">Raise<span className="text-indigo-500">It</span></h1>
                    </div>

                    <div className="glass rounded-[2rem] p-8 shadow-2xl relative overflow-hidden card-hover mix-blend-lighten">
                        <div className="text-center mb-8 relative z-10">
                            <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
                            <p className="text-sm text-slate-400">Sign in to access your dashboard</p>
                        </div>

                        <div className="flex bg-white/5 border border-white/5 rounded-xl p-1 mb-8 relative z-10">
                            {['Standard', 'Anonymous'].map(mode => (
                                <button
                                    key={mode}
                                    onClick={() => setLoginMode(mode.toLowerCase())}
                                    className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                                        loginMode === mode.toLowerCase()
                                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
                                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                                    }`}
                                >{mode}</button>
                            ))}
                        </div>

                        {error && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl mb-6 text-sm font-medium flex items-center justify-center gap-2 relative z-10">
                                <ShieldAlert size={16} /> {error}
                            </motion.div>
                        )}

                        <AnimatePresence mode="wait">
                            {loginMode === 'standard' ? (
                                <motion.form key="standard" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} onSubmit={handleLogin} className="space-y-5 relative z-10">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Institutional Email</label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                <User className="h-5 w-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                                            </div>
                                            <input
                                                type="email"
                                                className="block w-full pl-11 pr-4 py-3.5 border border-white/10 rounded-xl bg-slate-900/50 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                                placeholder="user@college.edu"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Password</label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                <Lock className="h-5 w-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                                            </div>
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                className="block w-full pl-11 pr-11 py-3.5 border border-white/10 rounded-xl bg-slate-900/50 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                                placeholder="••••••••"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                required
                                            />
                                            <button 
                                                type="button"
                                                className="absolute inset-y-0 right-0 pr-4 flex items-center"
                                                onClick={() => setShowPassword(!showPassword)}
                                            >
                                                {showPassword ? <EyeOff className="h-5 w-5 text-slate-500 hover:text-white transition-colors" /> : <Eye className="h-5 w-5 text-slate-500 hover:text-white transition-colors" />}
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full flex justify-center py-4 px-4 rounded-xl shadow-lg shadow-indigo-500/20 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500 transition-all active:scale-[0.98] disabled:opacity-70 mt-4 relative overflow-hidden"
                                    >
                                        {loading ? <Loader2 className="w-5 h-5 animate-spin"/> : 'Authenticate Access'}
                                    </button>
                                </motion.form>
                            ) : (
                                <motion.form key="anonymous" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} onSubmit={handleAnonymous} className="space-y-6 relative z-10 flex flex-col items-center py-6">
                                    <div className="w-16 h-16 bg-slate-800 border border-white/10 rounded-full flex items-center justify-center mb-2">
                                        <ShieldAlert className="w-8 h-8 text-slate-400" />
                                    </div>
                                    <div className="text-center px-4">
                                        <h3 className="text-white font-bold mb-2">Untraceable Session</h3>
                                        <p className="text-slate-400 text-sm leading-relaxed mb-6">
                                            A temporary cryptographic token will be generated. You can submit complaints without exposing institutional identity.
                                        </p>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full flex justify-center py-4 px-4 rounded-xl shadow-lg shadow-slate-900/50 text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500 transition-all active:scale-[0.98] disabled:opacity-70"
                                    >
                                        {loading ? <Loader2 className="w-5 h-5 animate-spin"/> : 'Generate Secure Token'}
                                    </button>
                                </motion.form>
                            )}
                        </AnimatePresence>
                    </div>

                    <div className="mt-8 text-center">
                        <p className="text-sm font-medium text-slate-500">
                            New institutional account? <Link to="/register" className="text-indigo-400 hover:text-indigo-300 transition-colors ml-1">Register Entity</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
