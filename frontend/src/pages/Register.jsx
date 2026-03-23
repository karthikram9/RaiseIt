import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ShieldAlert } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    branch: '',
    section: '',
    password: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/auth/register', { 
        ...formData, 
        role: 'Student' 
      });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-800 rounded-2xl shadow-xl overflow-hidden border border-slate-700">
        <div className="p-8">
          <div className="flex items-center justify-center mb-8">
            <ShieldAlert className="w-10 h-10 text-indigo-500 mr-3" />
            <h1 className="text-3xl font-bold text-white tracking-tight">Register</h1>
          </div>
          
          {error && <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-2 rounded-lg mb-6 text-sm">{error}</div>}

          <form onSubmit={handleRegister} className="space-y-4">
            <input
              type="text"
              className="block w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-900/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors placeholder:text-slate-500"
              placeholder="Full Name (e.g., John Doe)"
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
            <input
              type="email"
              className="block w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-900/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors placeholder:text-slate-500"
              placeholder="College Email"
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
            />
            <div className="flex gap-4">
                <input
                type="text"
                className="block w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-900/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors placeholder:text-slate-500"
                placeholder="Branch (e.g., CSE)"
                onChange={(e) => setFormData({...formData, branch: e.target.value})}
                required
                />
                <input
                type="text"
                className="block w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-900/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors placeholder:text-slate-500"
                placeholder="Section"
                onChange={(e) => setFormData({...formData, section: e.target.value})}
                required
                />
            </div>
            <input
              type="password"
              className="block w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-900/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors placeholder:text-slate-500"
              placeholder="Password"
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              required
            />
            <button
              type="submit"
              className="mt-6 w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all active:scale-[0.98]"
            >
              Sign Up
            </button>
          </form>
        </div>
        
        <div className="px-8 py-5 bg-slate-900/50 border-t border-slate-700 text-center">
            <p className="text-sm text-slate-400">
                Already have an account? <Link to="/login" className="font-medium text-indigo-400 hover:text-indigo-300">Sign in</Link>
            </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
