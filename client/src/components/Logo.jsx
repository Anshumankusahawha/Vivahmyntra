import React from "react";
import logoImg from "../assets/vivahmyntra-logo.png";

const Logo = ({
  size = "md",
  showText = true,
  showTagline = false,
  variant = "dark",
  className = "",
  imageClassName = "",
  textClassName = "",
}) => {
  const sizeMap = {
    xs: "h-6 w-6 sm:h-7 sm:w-7",
    sm: "h-7 w-7 sm:h-8 sm:w-8",
    md: "h-8 w-8 sm:h-10 sm:w-10",
    lg: "h-10 w-10 sm:h-12 sm:w-12",
    xl: "h-12 w-12 sm:h-16 sm:w-16",
    "2xl": "h-16 w-16 sm:h-20 sm:w-20",
  };

  const imgSizeClass = sizeMap[size] || size;

  const textSizeMap = {
    xs: "text-base sm:text-lg",
    sm: "text-lg sm:text-xl",
    md: "text-xl sm:text-2xl",
    lg: "text-xl sm:text-2xl lg:text-3xl",
    xl: "text-2xl sm:text-3xl lg:text-4xl",
    "2xl": "text-3xl sm:text-4xl lg:text-5xl",
  };
  const textTitleSize = textSizeMap[size] || "text-2xl";

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Official Circular Logo */}
      <img
        src={logoImg}
        alt="VivahMyntra"
        className={`rounded-full object-contain shrink-0 shadow-sm border border-[#C9A45C]/30 ${imgSizeClass} ${imageClassName}`}
      />

      {/* Brand Text */}
      {showText && (
        <div className="flex flex-col justify-center">
          <div className="flex items-center leading-none">
            <span
              className={`font-heading font-black tracking-tight ${
                variant === "light"
                  ? "text-white"
                  : "text-[#641B2E]"
              } ${textTitleSize} ${textClassName}`}
            >
              Vivah<span className="text-[#C9A45C]">Myntra</span>
            </span>
          </div>
          {showTagline && (
            <span
              className={`font-body text-[9.5px] tracking-wider uppercase font-semibold mt-0.5 ${
                variant === "light" ? "text-[#E8D5B5]" : "text-[#C9A45C]"
              }`}
            >
              Your Wedding, Our Services
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;
