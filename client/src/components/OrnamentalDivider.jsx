import React from "react";

const OrnamentalDivider = ({ className = "", color = "#C9A45C" }) => {
  return (
    <div className={`flex items-center justify-center gap-3 my-4 select-none ${className}`}>
      <span
        className="h-[1px] w-12 sm:w-20"
        style={{
          background: `linear-gradient(to left, ${color}, transparent)`,
        }}
      />
      <div className="flex items-center gap-1.5" style={{ color }}>
        <span className="text-[10px]">❖</span>
        <span className="text-xs">✦</span>
        <span className="text-[10px]">❖</span>
      </div>
      <span
        className="h-[1px] w-12 sm:w-20"
        style={{
          background: `linear-gradient(to right, ${color}, transparent)`,
        }}
      />
    </div>
  );
};

export default OrnamentalDivider;
