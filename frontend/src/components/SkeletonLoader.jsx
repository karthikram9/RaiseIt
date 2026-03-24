import React from 'react';

const SkeletonLoader = ({ rows = 3, type = 'card' }) => {
  if (type === 'table') return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 bg-white/10 rounded-lg" />
      ))}
    </div>
  );
  return (
    <div className="animate-pulse grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-2xl bg-white/10 p-5 space-y-3">
          <div className="h-4 bg-white/20 rounded w-2/3" />
          <div className="h-3 bg-white/10 rounded w-full" />
          <div className="h-3 bg-white/10 rounded w-4/5" />
          <div className="h-8 bg-white/20 rounded-lg mt-4" />
        </div>
      ))}
    </div>
  );
};
export default SkeletonLoader;
