import { useState, useEffect } from "react";
import { motion } from "motion/react";
import imgC1 from "../assets/pics/c1.jpg";
import { COLORS } from "../constants/colors";
import { API_PROPERTIES } from "../config";

export default function Properties({ onViewAll, onSelectProperty }) {
  const [properties, setProperties] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== "undefined" && window.innerWidth >= 768);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    fetch(API_PROPERTIES)
      .then((res) => res.json())
      .then((data) => {
        // ✅ Extrae el array de forma segura, ya sea array directo o paginado
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
          ? data.results
          : [];
        
        // Destacadas primero; el resto completa hasta 5.
        const ordenadas = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
        setProperties(ordenadas.slice(0, 5));
      })
      .catch((err) => console.error("Error al cargar propiedades destacadas:", err));
  }, []);

  const getBounds = () => {
    const maxIndex = isDesktop ? properties.length - 3 : properties.length - 1;
    return { maxIndex: maxIndex > 0 ? maxIndex : 0 };
  };

  const nextSlide = () => {
    const { maxIndex } = getBounds();
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const prevSlide = () => {
    const { maxIndex } = getBounds();
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleDragEnd = (event, info) => {
    const swipeThreshold = 50;
    if (info.offset.x < -swipeThreshold) {
      nextSlide();
    } else if (info.offset.x > swipeThreshold) {
      prevSlide();
    }
  };

  return (
    <section id="propiedades" style={{ backgroundColor: COLORS.bg }} className="py-20 md:py-28 px-4 sm:px-8 md:px-16 w-full">
      <div className="max-w-7xl mx-auto">
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mb-12 md:mb-16 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6"
        >
          <div>
            <p style={{ fontFamily: "Inter, sans-serif", fontSize: "0.8rem", fontWeight: 400, letterSpacing: "0.3em", color: COLORS.muted }} className="uppercase mb-3">
              Destacadas
            </p>
            <h2 style={{ fontFamily: "Lora, serif", fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)", fontWeight: 600, color: COLORS.text, lineHeight: 1.1 }}>
              Propiedades seleccionadas
            </h2>
          </div>

          <div className="flex items-center gap-6 justify-between sm:justify-end">
            <button
              onClick={onViewAll}
              style={{ fontFamily: "Inter, sans-serif", fontSize: "0.85rem", fontWeight: 400, letterSpacing: "0.15em", color: COLORS.text }}
              className="uppercase underline underline-offset-4 hover:opacity-50 transition-opacity whitespace-nowrap"
            >
              Ver todas →
            </button>
            
            <div className="flex gap-2">
              <button
                onClick={prevSlide}
                className="w-12 h-12 border border-white/10 flex items-center justify-center transition-all duration-300 hover:bg-white hover:text-black text-white"
                aria-label="Anterior propiedad"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </button>
              <button
                onClick={nextSlide}
                className="w-12 h-12 border border-white/10 flex items-center justify-center transition-all duration-300 hover:bg-white hover:text-black text-white"
                aria-label="Siguiente propiedad"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </button>
            </div>
          </div>
        </motion.div>

        <div className="w-full overflow-hidden select-none">
          <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.15}
            onDragEnd={handleDragEnd}
            className="flex gap-6 cursor-grab active:cursor-grabbing transform-gpu"
            animate={{ 
              x: isDesktop ? `calc(-${currentIndex} * (33.3333% + 8px))` : `calc(-${currentIndex} * (83vw + 24px))` 
            }}
            transition={{ type: "spring", stiffness: 220, damping: 28 }}
          >
            {properties.map((prop) => (
              <motion.article
                key={prop.id}
                onClick={() => onSelectProperty(prop.id)}
                className="w-[83vw] sm:w-full md:w-[calc(33.3333%-16px)] shrink-0 group cursor-pointer"
              >
                <div className="relative w-full mb-5 overflow-hidden border border-white/5" style={{ aspectRatio: "4/3" }}>
                  <img 
                    src={prop.images && prop.images.length > 0 ? prop.images[0].image : imgC1} 
                    alt={prop.title} 
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none"
                  />
                  <div className="absolute top-3 left-3 bg-white text-black px-3 py-1 font-mono font-bold z-10" style={{ fontSize: "0.7rem", letterSpacing: "0.15em" }}>
                    {prop.operation_type === "SALE" ? "VENTA" : "ALQUILER"}
                  </div>
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-colors duration-300" />
                </div>

                <div>
                  <h3 style={{ fontFamily: "Lora, serif", fontSize: "1.5rem", fontWeight: 600, color: COLORS.text }} className="mb-1 truncate">
                    {prop.title || "Propiedad sin título"}
                  </h3>
                  <div className="flex items-center gap-1 mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={COLORS.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                      <circle cx="12" cy="10" r="3"/>
                    </svg>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: "0.8rem", fontWeight: 400, color: COLORS.muted }}>
                      {prop.location}
                    </span>
                  </div>
                  <div className="flex gap-4 mb-4">
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: "0.78rem", fontWeight: 400, letterSpacing: "0.05em", color: COLORS.subtle }}>
                      {prop.total_area} m²
                    </span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: "0.78rem", fontWeight: 400, letterSpacing: "0.05em", color: COLORS.subtle }}>
                      {prop.rooms} amb.
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-4">
                    <span style={{ fontFamily: "Lora, serif", fontSize: "1.3rem", fontWeight: 600, color: COLORS.text }}>
                      {prop.currency} {Number(prop.price).toLocaleString("es-AR")}
                    </span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: "0.8rem", letterSpacing: "0.15em", color: COLORS.text }} className="uppercase group-hover:underline underline-offset-4">
                      Ver más →
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </div>

      </div>
    </section>
  );
}