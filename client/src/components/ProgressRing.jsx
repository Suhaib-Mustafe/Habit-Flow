export default function ProgressRing({ percentage = 0, size = 116 }) {
  const radius = 46;
  const circumference = Math.PI * radius * 2;
  const offset = circumference - (Math.min(percentage, 100) / 100) * circumference;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="progress-ring h-full w-full">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-[#edf1ed] dark:text-[#2a382f]" />
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="text-emerald-500 transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[23px] font-semibold tracking-tight">{percentage}%</span>
        <span className="text-[10px] font-medium text-muted">complete</span>
      </div>
    </div>
  );
}
