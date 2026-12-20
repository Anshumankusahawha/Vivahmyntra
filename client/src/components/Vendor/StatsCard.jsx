const StatsCard = ({ title, value, icon, color }) => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-[#E8D5B5]/60 p-3.5 sm:p-5 lg:p-6 hover:shadow-md hover:border-[#C9A45C] transition-subtle">
      <div className="flex justify-between items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[#252126]/60 text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">{title}</p>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-heading text-[#3B101D] mt-1 sm:mt-2 truncate">
            {value}
          </h2>
        </div>

        <div className={`text-2xl sm:text-3xl lg:text-4xl shrink-0 ${color}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
