import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ONBOARDING = {
  student: [
    { icon: '📝', title: 'File a Complaint', desc: 'Submit complaints anonymously or with your identity. Upload proof documents.' },
    { icon: '🗳️', title: 'Peer Voting',      desc: 'Vote on complaints from your section to help verify genuine issues.' },
    { icon: '🔍', title: 'Track Progress',   desc: 'Use your tracking token to monitor your complaint status in real time.' },
  ],
  HOD: [
    { icon: '📋', title: 'Your Queue',       desc: 'View and act on complaints from your branch, sorted by priority.' },
    { icon: '⏱️', title: 'SLA Timers',       desc: 'Each complaint has a 72-hour resolution window. Act before escalation.' },
    { icon: '📸', title: 'Review Proof',     desc: 'View uploaded evidence directly in the complaint card gallery.' },
  ],
  Principal: [
    { icon: '🌐', title: 'Global Oversight', desc: 'Monitor all complaints across every branch and department.' },
    { icon: '🔓', title: 'Decrypt Identity', desc: 'Use your authority to reveal anonymous filer identity when required.' },
    { icon: '⚡', title: 'Override Power',   desc: 'Escalate or resolve any complaint at any stage.' },
  ],
  Admin: [
    { icon: '👥', title: 'User Management',  desc: 'Provision HOD and Principal accounts. Delete or update staff.' },
    { icon: '🔐', title: 'Role Assignment',  desc: 'Assign branch-specific roles to maintain system hierarchy.' },
  ],
};

export default function OnboardingModal({ role }) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const steps = ONBOARDING[role] || [];

  useEffect(() => {
    const key = `onboarded_${role}`;
    if (!localStorage.getItem(key)) setVisible(true);
  }, [role]);

  const finish = () => {
    localStorage.setItem(`onboarded_${role}`, 'true');
    setVisible(false);
  };

  if (!visible || steps.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-slate-900 border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl"
          initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        >
          <div className="text-5xl mb-4 text-center">{steps[step].icon}</div>
          <h2 className="text-2xl font-bold text-white text-center mb-2">{steps[step].title}</h2>
          <p className="text-gray-400 text-center mb-8">{steps[step].desc}</p>

          <div className="flex justify-center gap-2 mb-6">
            {steps.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-all ${i === step ? 'bg-blue-400 w-6' : 'bg-white/20'}`} />
            ))}
          </div>

          <div className="flex gap-3">
            <button onClick={finish} className="flex-1 py-3 rounded-xl border border-white/20 text-gray-400 hover:text-white transition text-sm">
              Skip
            </button>
            <button
              onClick={() => step < steps.length - 1 ? setStep(s => s + 1) : finish()}
              className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition"
            >
              {step < steps.length - 1 ? 'Next →' : 'Get Started'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
