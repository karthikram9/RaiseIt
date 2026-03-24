import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Shield, UploadCloud, X, Send, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const categories = {
    'Faculty/Staff Behavior': ['Rude Behavior', 'Partiality', 'Other'],
    'Infrastructure/Facilities': ['Classroom', 'Labs', 'Washrooms', 'Wi-Fi/Internet'],
    'Hostel/Canteen': ['Food Quality', 'Cleanliness', 'Curfew Issues'],
    'Academic Issues': ['Syllabus Completion', 'Timetable Issues', 'Clash of Classes'],
    'Ragging/Harassment': ['Verbal', 'Physical', 'Cyber'],
    'Examination/Evaluation Issues': ['Unfair Grading', 'Admit Card Issue'],
    'Discrimination/Mental Health': ['Caste/Religion Discrimination', 'Mental Harassment'],
    'Fee/Financial Issues': ['Late Fee Fine', 'Scholarship Denial']
};

const branches = ['CSE', 'ECE', 'MECH', 'CIVIL', 'IT'];
const sections = ['A', 'B', 'C', 'D'];

const FileComplaint = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();

    const [isAnonymous, setIsAnonymous] = useState(true);
    const [category, setCategory] = useState('');
    const [subCategory, setSubCategory] = useState('');
    const [description, setDescription] = useState('');
    const [branch, setBranch] = useState('');
    const [section, setSection] = useState('');
    const [files, setFiles] = useState([]);
    
    const [touched, setTouched] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [successToken, setSuccessToken] = useState(null);

    const validate = () => {
        const errs = {};
        if (!category) errs.category = "Category is required";
        if (!subCategory) errs.subCategory = "Sub-category is required";
        if (!branch) errs.branch = "Branch is required";
        if (!section) errs.section = "Section is required";
        if (!description || description.length < 50 || description.length > 1000) errs.description = "Description must be between 50 and 1000 characters";
        return errs;
    };
    const errors = validate();
    const isValid = Object.keys(errors).length === 0;

    const handleBlur = (field) => {
        setTouched({ ...touched, [field]: true });
    };

    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files);
        if (selectedFiles.length + files.length > 3) {
            setError('You can only upload a maximum of 3 files.');
            return;
        }
        const validFiles = selectedFiles.filter(f => f.size <= 5 * 1024 * 1024);
        if (validFiles.length < selectedFiles.length) {
            setError('Some files exceeded the 5MB size limit and were rejected.');
        } else {
            setError(null);
        }
        setFiles([...files, ...validFiles]);
    };

    const removeFile = (index) => {
        setFiles(files.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!isValid) return;
        
        setError(null);
        setLoading(true);

        const formData = new FormData();
        formData.append('category', category);
        formData.append('subCategory', subCategory);
        formData.append('description', description);
        formData.append('branch', branch);
        formData.append('section', section);
        formData.append('isAnonymous', isAnonymous);
        files.forEach(f => formData.append('proofs', f));

        try {
            const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/complaints', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setSuccessToken(res.data.tracking_token);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to submit complaint. Check server logs.');
        } finally {
            setLoading(false);
        }
    };

    if (successToken) {
        return (
            <div className="min-h-screen bg-slate-900 p-8 flex items-center justify-center">
                <div className="max-w-xl w-full bg-slate-800 p-8 rounded-2xl border border-slate-700 text-center shadow-2xl">
                    <CheckCircle2 className="w-20 h-20 text-emerald-500 mx-auto mb-6" />
                    <h2 className="text-3xl font-bold text-white mb-4">Complaint Submitted!</h2>
                    <p className="text-slate-300 mb-8">Your complaint has been successfully securely filed. The 72-hour escalation timer has started.</p>
                    
                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-8">
                        <p className="text-sm font-semibold text-slate-400 mb-2 uppercase tracking-wider">Your Secret Tracking Token</p>
                        <p className="text-xl font-mono text-emerald-400 break-all">{successToken}</p>
                        <p className="text-xs text-slate-500 mt-4">Save this token to track your complaint later. This cannot be recovered if lost.</p>
                    </div>

                    <button 
                        onClick={() => navigate('/student')}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl transition-colors"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-900 p-4 md:p-8">
            <div className="max-w-3xl mx-auto">
                <button onClick={() => navigate('/student')} className="flex items-center text-slate-400 hover:text-white transition-colors mb-6 font-medium">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
                </button>

                <div className="bg-slate-800 rounded-2xl border border-slate-700 shadow-xl overflow-hidden">
                    <div className="bg-indigo-600 p-6 flex items-center gap-4">
                        <Shield className="w-8 h-8 text-white/80" />
                        <div>
                            <h1 className="text-2xl font-bold text-white tracking-tight">File a Complaint</h1>
                            <p className="text-indigo-200 text-sm mt-1">Submit your issue securely and confidentially.</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
                        {error && <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-xl text-sm">{error}</div>}

                        <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-700">
                            <div>
                                <h3 className="text-white font-medium">Anonymous Mode</h3>
                                <p className="text-sm text-slate-400">Hide your identity encrypted with AES-256</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" checked={isAnonymous} onChange={() => setIsAnonymous(!isAnonymous)} />
                                <div className="w-14 h-7 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500"></div>
                            </label>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Category</label>
                                <select required value={category} onChange={(e) => { setCategory(e.target.value); setSubCategory(''); }} onBlur={() => handleBlur('category')} className={`w-full px-4 py-3 rounded-xl border-2 transition-colors outline-none bg-white/5 text-white ${errors.category && touched.category ? 'border-red-500' : touched.category && !errors.category ? 'border-green-500' : 'border-white/20'}`}>
                                    <option value="" disabled>Select category...</option>
                                    {Object.keys(categories).map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                                {errors.category && touched.category && <p className="text-red-400 text-xs mt-1">{errors.category}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Sub-category</label>
                                <select required value={subCategory} onChange={(e) => setSubCategory(e.target.value)} onBlur={() => handleBlur('subCategory')} disabled={!category} className={`w-full px-4 py-3 rounded-xl border-2 transition-colors outline-none bg-white/5 text-white ${errors.subCategory && touched.subCategory ? 'border-red-500' : touched.subCategory && !errors.subCategory ? 'border-green-500' : 'border-white/20'} disabled:opacity-50`}>
                                    <option value="" disabled>Select sub-category...</option>
                                    {category && categories[category].map(sc => <option key={sc} value={sc}>{sc}</option>)}
                                </select>
                                {errors.subCategory && touched.subCategory && <p className="text-red-400 text-xs mt-1">{errors.subCategory}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Branch</label>
                                <select required value={branch} onChange={(e) => setBranch(e.target.value)} onBlur={() => handleBlur('branch')} className={`w-full px-4 py-3 rounded-xl border-2 transition-colors outline-none bg-white/5 text-white ${errors.branch && touched.branch ? 'border-red-500' : touched.branch && !errors.branch ? 'border-green-500' : 'border-white/20'}`}>
                                    <option value="" disabled>Select branch...</option>
                                    {branches.map(b => <option key={b} value={b}>{b}</option>)}
                                </select>
                                {errors.branch && touched.branch && <p className="text-red-400 text-xs mt-1">{errors.branch}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Section</label>
                                <select required value={section} onChange={(e) => setSection(e.target.value)} onBlur={() => handleBlur('section')} className={`w-full px-4 py-3 rounded-xl border-2 transition-colors outline-none bg-white/5 text-white ${errors.section && touched.section ? 'border-red-500' : touched.section && !errors.section ? 'border-green-500' : 'border-white/20'}`}>
                                    <option value="" disabled>Select section...</option>
                                    {sections.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                                {errors.section && touched.section && <p className="text-red-400 text-xs mt-1">{errors.section}</p>}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2 flex justify-between">
                                Description
                                <span className={`text-xs ${description.length < 50 || description.length > 1000 ? 'text-red-400' : 'text-slate-400'}`}>
                                    {description.length}/1000 (Min 50)
                                </span>
                            </label>
                            <textarea
                                required
                                rows="5"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                onBlur={() => handleBlur('description')}
                                placeholder="Describe the issue in detail..."
                                className={`w-full px-4 py-3 rounded-xl border-2 transition-colors outline-none bg-white/5 text-white ${errors.description && touched.description ? 'border-red-500' : touched.description && !errors.description ? 'border-green-500' : 'border-white/20'} placeholder:text-slate-600`}
                            ></textarea>
                            {errors.description && touched.description && <p className="text-red-400 text-xs mt-1">{errors.description}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2 flex justify-between">
                                Proof Attachments <span className="text-xs text-slate-400">Max 3 images (JPG/PNG), up to 5MB each</span>
                            </label>
                            
                            <div className="relative border-2 border-dashed border-slate-600 rounded-xl p-8 hover:bg-slate-800/50 transition-colors text-center cursor-pointer mb-4">
                                <input 
                                    type="file" 
                                    multiple 
                                    accept="image/png, image/jpeg, image/jpg" 
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                                <p className="text-slate-300 font-medium">Click or drag images to upload</p>
                            </div>

                            {files.length > 0 && (
                                <div className="space-y-3 mt-4">
                                    {files.map((file, idx) => (
                                        <div key={idx} className="flex items-center justify-between bg-slate-900 p-3 rounded-lg border border-slate-700">
                                            <div className="flex items-center truncate">
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-white truncate">{file.name}</p>
                                                    <p className="text-xs text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                                                </div>
                                            </div>
                                            <button type="button" onClick={() => removeFile(idx)} className="text-slate-400 hover:text-red-400 p-1">
                                                <X className="w-5 h-5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="pt-4 border-t border-slate-700">
                            <button
                                type="submit"
                                disabled={loading || !isValid}
                                className="w-full flex items-center justify-center py-4 px-6 border border-transparent rounded-xl shadow-sm text-base font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? (
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                ) : <><Send className="w-5 h-5 mr-2" /> Submit Complaint Securely</>}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default FileComplaint;
