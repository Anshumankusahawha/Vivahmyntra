import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { Link } from "react-router-dom";

import "swiper/css";
import "swiper/css/pagination";

const slides = [
  {
    title: "Luxury Wedding Venues & Lawns",
    subtitle: "Reserve top-rated heritage palaces, royal banquet halls, and open lawns.",
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80",
    link: "/services?category=Banquet+Hall",
    tag: "Royal Venues",
  },
  {
    title: "Cinematic Wedding Photography",
    subtitle: "Cherish unforgettable moments forever with pre-wedding and candid wedding masters.",
    image: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=800&q=80",
    link: "/services?category=Photography",
    tag: "Visual Storytellers",
  },
  {
    title: "Gourmet Catering & Floral Decor",
    subtitle: "Delight your guests with authentic royal banquets, live counters, and magnificent mandaps.",
    image: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80",
    link: "/services?category=Catering",
    tag: "Exquisite Flavors",
  },
];

const HeroSlider = () => {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto mt-6 px-4 sm:px-6 font-body">
      <Swiper
        modules={[Autoplay, Pagination]}
        autoplay={{
          delay: 4500,
          disableOnInteraction: false,
        }}
        loop={true}
        pagination={{ clickable: true }}
        className="w-full rounded-3xl overflow-hidden border border-[#E8D5B5] shadow-[0_8px_30px_rgba(59,16,29,0.06)]"
      >
        {slides.map((item, index) => (
          <SwiperSlide key={index}>
            <div className="grid md:grid-cols-2 items-center bg-[#FFF8ED] p-5 pb-11 sm:p-8 sm:pb-12 md:p-12 md:pb-14 relative overflow-hidden">
              {/* Background decorative watermark */}
              <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-10 pointer-events-none mandala-pattern" />

              {/* Left Content */}
              <div className="relative z-10 pr-0 md:pr-6 min-w-0">
                <div className="inline-flex items-center gap-1.5 bg-[#641B2E]/10 border border-[#C9A45C]/40 text-[#641B2E] px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wider uppercase mb-3 sm:mb-4">
                  <span className="text-[#C9A45C]">✦</span> VivahMyntra {item.tag}
                </div>

                <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-[#252126] leading-tight mb-3 sm:mb-4">
                  {item.title}
                </h2>

                <p className="text-xs sm:text-sm md:text-base text-[#524B54] mb-6 sm:mb-8 leading-relaxed font-normal max-w-lg">
                  {item.subtitle}
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                  <Link
                    to={item.link}
                    className="bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-6 py-3 rounded-xl transition-colors shadow-sm border border-[#C9A45C]/30 text-xs sm:text-sm text-center inline-flex items-center justify-center gap-2"
                  >
                    Explore Service <span className="text-[#C9A45C]">→</span>
                  </Link>
                  <Link
                    to="/services"
                    className="text-[#641B2E] hover:text-[#3B101D] font-semibold text-xs sm:text-sm px-4 py-3 rounded-xl border border-[#C9A45C]/60 hover:bg-[#E8D5B5]/20 transition-colors text-center"
                  >
                    View All Services
                  </Link>
                </div>
              </div>

              {/* Right Image */}
              <div className="flex justify-center mt-6 md:mt-0 relative z-10 w-full min-w-0">
                <div className="relative w-full max-w-md">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-48 sm:h-72 md:h-80 object-cover rounded-2xl shadow-lg border-2 border-[#E8D5B5]"
                  />
                  <div className="absolute bottom-2 right-2 sm:-bottom-3 sm:-right-3 bg-white/95 backdrop-blur-xs border border-[#C9A45C] text-[#641B2E] px-2.5 sm:px-3 py-1 rounded-xl shadow-md text-[10.5px] sm:text-xs font-bold flex items-center gap-1.5 max-w-[calc(100%-16px)]">
                    <span className="text-[#C9A45C] shrink-0">★</span> <span className="truncate">100% Guaranteed Availability</span>
                  </div>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

export default HeroSlider;
