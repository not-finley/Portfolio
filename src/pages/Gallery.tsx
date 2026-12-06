import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue } from "framer-motion"; // adjust import to "motion/react" if needed
import { 
  FaXmark, 
  FaArrowLeft, 
  FaChevronLeft, 
  FaChevronRight, 
  FaCamera, 
  FaSliders, 
  FaExpand, 
  FaCompress 
} from "react-icons/fa6";
import { Link, useLocation, useSearchParams } from "react-router-dom";

// Types
export interface ExifData {
  focalLength?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: string;
  camera?: string;
}

export interface MediaItem {
  id: string | number;
  img: string;
  previewImg: string;
  alt: string;
  title: string;
  category: "3d" | "photography";
  exif?: ExifData;
  aspectRatio?: string; // "width / height", so each tile holds its space before the image loads
  takenAt?: string | null;
}

const Gallery = () => {
  const [filter, setFilter] = useState<"all" | "3d" | "photography">("all");
  const [searchParams, setSearchParams] = useSearchParams();
  const [isHighResLoaded, setIsHighResLoaded] = useState(false);
  const [highResFailed, setHighResFailed] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [isLoadingGallery, setIsLoadingGallery] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  // The open photo lives in the address (?photo=id), so a photo can be linked to and the back button closes it.
  const selectedId = searchParams.get("photo");
  const selectedImage = mediaItems.find((item) => String(item.id) === selectedId) ?? null;
  const setSelectedImage = (item: MediaItem | null) => setSearchParams(item ? { photo: String(item.id) } : {}, { replace: true });
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: "50%", y: "50%" });

  const dragX = useMotionValue(0);
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === "/gallery") {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  const local3DItems: MediaItem[] = [
    { id: 1, img: "assets/images/ViClay.png", previewImg: "assets/images/ViClay_thumb.jpeg", aspectRatio: "16 / 9", alt: "3d sculpture of Vi", title: "Vi Clay Sculpt", category: "3d" },
    { id: 2, img: "assets/images/Vi.png", previewImg: "assets/images/Vi_thumb.jpeg", aspectRatio: "16 / 9", alt: "Painted 3d sculpture of Vi", title: "Vi Textured Render", category: "3d" },
    { id: 3, img: "assets/images/Fractal.jpeg", previewImg: "assets/images/Fractal_thumb.jpeg", aspectRatio: "1 / 1", alt: "3d render of a fractal", title: "Mandelbulb Exploration I", category: "3d" },
    { id: 4, img: "assets/images/Fractal2.png", previewImg: "assets/images/Fractal2_thumb.jpeg", aspectRatio: "1 / 1", alt: "3d render of a fractal", title: "Mandelbulb Exploration II", category: "3d" },
    { id: 5, img: "assets/images/Perfume.png", previewImg: "assets/images/Perfume_thumb.jpeg", aspectRatio: "16 / 9", alt: "City of Perfume bottles at day", title: "Perfume Metropolis (Day)", category: "3d" },
    { id: 6, img: "assets/images/Perfume2.png", previewImg: "assets/images/Perfume2_thumb.jpeg", aspectRatio: "16 / 9", alt: "City of Perfume bottles at night", title: "Perfume Metropolis (Night)", category: "3d" },
  ];

  useEffect(() => {
    const fetchPortfolioFromBackend = async () => {
      setLoadFailed(false);
      setIsLoadingGallery(true);
      try {
        const res = await fetch("/api/gallery");
        if (!res.ok) throw new Error(`Failed to load gallery: ${res.status}`);
        const immichPhotos: MediaItem[] = await res.json();
        setMediaItems([...immichPhotos, ...local3DItems]);
      } catch (error) {
        console.error("Error loading portfolio gallery:", error);
        setLoadFailed(true);
        setMediaItems(local3DItems);
      } finally {
        setIsLoadingGallery(false);
      }
    };

    fetchPortfolioFromBackend();
  }, [reloadKey]);

  const filteredItems = mediaItems.filter(
    (item) => filter === "all" || item.category === filter
  );

  // A linked photo that the chosen filter would hide: show everything so it can be stepped through.
  useEffect(() => {
    if (selectedImage && filter !== "all" && selectedImage.category !== filter) setFilter("all");
  }, [selectedImage, filter]);

  // While a photo is open: the page behind stays put, focus moves into the viewer, and goes back to the tile on close.
  const isOpen = !!selectedImage;
  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      openerRef.current?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    setIsHighResLoaded(false);
    setHighResFailed(false);
    setIsZoomed(false);
    setZoomOrigin({ x: "50%", y: "50%" });
  }, [selectedImage?.id]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isHighResLoaded || window.matchMedia("(max-width: 768px)").matches) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomOrigin({ x: `${x}%`, y: `${y}%` });
  };

  const toggleZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isHighResLoaded) {
      if (window.matchMedia("(max-width: 768px)").matches) {
        setZoomOrigin({ x: "50%", y: "50%" });
      }
      setIsZoomed(!isZoomed);
    }
  };

  const handlePrev = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!selectedImage) return;
    const currentIndex = filteredItems.findIndex((item) => item.id === selectedImage.id);
    const prevIndex = (currentIndex - 1 + filteredItems.length) % filteredItems.length;
    setSelectedImage(filteredItems[prevIndex]);
  };

  const handleNext = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!selectedImage) return;
    const currentIndex = filteredItems.findIndex((item) => item.id === selectedImage.id);
    const nextIndex = (currentIndex + 1) % filteredItems.length;
    setSelectedImage(filteredItems[nextIndex]);
  };

  const handleDragEnd = (_: any, info: any) => {
    if (isZoomed) return;
    const swipeThreshold = 50;
    if (info.offset.x < -swipeThreshold) {
      handleNext();
    } else if (info.offset.x > swipeThreshold) {
      handlePrev();
    }
  };

  const position = selectedImage ? filteredItems.findIndex((item) => item.id === selectedImage.id) + 1 : 0;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedImage) return;
      if (e.key === "ArrowRight") handleNext();
      else if (e.key === "ArrowLeft") handlePrev();
      else if (e.key === "Escape") setSelectedImage(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedImage, filteredItems]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pt-20 md:pt-28 pb-16 px-4 md:px-8 selection:bg-blue-500 selection:text-white">
      <div className="max-w-7xl mx-auto">
        
        {/* Navigation Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 group text-sm font-medium tracking-wide uppercase"
        >
          <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
          Back to Portfolio
        </Link>

        {/* Gallery Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 border-b border-slate-800 pb-8">
          <div>
            <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-3">
              Gallery <span className="text-blue-500 font-light">&</span> Visuals
            </h1>
           
          </div>

          {/* Categories Tab */}
          <div className="flex bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800 backdrop-blur-md self-stretch md:self-auto justify-start overflow-x-auto gap-2">
            {(["all", "photography", "3d"] as const).map((cat) => {
              const count = mediaItems.filter((i) => cat === "all" || i.category === cat).length;
              const isActive = filter === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  aria-pressed={isActive}
                  className={`px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-200 flex items-center gap-2 whitespace-nowrap ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                  }`}
                >
                  {cat === "3d" ? "3D Art" : cat}
                  <span className={`px-2 py-0.5 rounded-full text-[10px] ${isActive ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loadFailed && !isLoadingGallery && (
          <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
            <span>The photography couldn&apos;t be loaded right now. Only the 3D art is showing.</span>
            <button onClick={() => setReloadKey((n) => n + 1)} className="font-semibold text-blue-400 hover:text-blue-300 underline underline-offset-2">
              Try again
            </button>
          </div>
        )}

        {/* Gallery Grid (Masonry Columns) */}
        {isLoadingGallery ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-10 h-10 border-2 border-slate-700 border-t-blue-500 rounded-full animate-spin mb-4" />
            <p className="text-slate-400 text-xs tracking-widest uppercase font-mono">Syncing assets...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <p className="py-24 text-center text-sm text-slate-500">Nothing here yet.</p>
        ) : (
          <motion.div layout className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <motion.button
                  type="button"
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.35 }}
                  onClick={() => setSelectedImage(item)}
                  aria-label={`Open ${item.title}`}
                  className="block w-full p-0 text-left break-inside-avoid group relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800/80 cursor-pointer hover:border-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 transition-all shadow-lg"
                >
                  <img
                    src={item.previewImg}
                    alt={item.alt}
                    loading="lazy"
                    style={item.aspectRatio ? { aspectRatio: item.aspectRatio } : undefined}
                    className="w-full h-auto object-cover bg-slate-800 group-hover:scale-105 transition-transform duration-700 ease-out"
                  />

                  {/* Gradient Overlay & Details */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 md:p-6">
                    <span className="text-[10px] font-mono text-blue-400 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                      {item.category === "photography" ? <FaCamera /> : <FaSliders />}
                      {item.category === "3d" ? "3D Render" : "Photograph"}
                    </span>
                    <h3 className="text-lg font-bold text-white tracking-tight">{item.title}</h3>
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Lightbox Modal */}
        <AnimatePresence>
          {selectedImage && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedImage(null)}
              role="dialog"
              aria-modal="true"
              aria-label={selectedImage.title}
              className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-between p-4 md:p-8 select-none"
            >
              {/* Lightbox Header Bar */}
              <div className="w-full max-w-7xl flex items-center justify-between z-50">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-400 uppercase tracking-widest bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
                    {selectedImage.category}
                  </span>
                  <span className="text-sm font-medium text-slate-300 hidden sm:inline">
                    {selectedImage.title}
                  </span>
                  {position > 0 && (
                    <span className="text-xs font-mono text-slate-500 tabular-nums" aria-label={`Photo ${position} of ${filteredItems.length}`}>
                      {position} / {filteredItems.length}
                    </span>
                  )}
                </div>

                <button
                  ref={closeRef}
                  onClick={() => setSelectedImage(null)}
                  className="text-slate-400 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 p-3 rounded-full transition-all text-base"
                  aria-label="Close lightbox"
                >
                  <FaXmark />
                </button>
              </div>

              {/* Navigation Controls (Desktop) */}
              <button
                onClick={handlePrev}
                className={`${isZoomed ? "hidden" : "hidden md:flex"} absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white bg-slate-900/80 border border-slate-800 p-4 rounded-full transition-all text-xl z-50 hover:scale-110 active:scale-95`}
                aria-label="Previous image"
              >
                <FaChevronLeft />
              </button>

              <button
                onClick={handleNext}
                className={`${isZoomed ? "hidden" : "hidden md:flex"} absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white bg-slate-900/80 border border-slate-800 p-4 rounded-full transition-all text-xl z-50 hover:scale-110 active:scale-95`}
                aria-label="Next image"
              >
                <FaChevronRight />
              </button>

              {/* Main Image Container */}
              <motion.div
                key={selectedImage.id}
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
                transition={{ type: "spring", damping: 25, stiffness: 250 }}
                drag={isZoomed ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.4}
                style={{ x: dragX }}
                onDragEnd={handleDragEnd}
                onClick={(e) => e.stopPropagation()}
                className="w-full flex-1 flex flex-col items-center justify-center relative my-4 max-h-[75vh]"
              >
                <div
                  onMouseMove={handleMouseMove}
                  onClick={toggleZoom}
                  className={`relative max-w-full max-h-full flex items-center justify-center rounded-lg overflow-hidden ${
                    isZoomed ? "cursor-zoom-out" : "cursor-zoom-in"
                  }`}
                >
                  {/* Low-res Blur Placeholder */}
                  <img
                    src={selectedImage.previewImg}
                    alt=""
                    className={`absolute inset-0 w-full h-full object-contain blur-lg scale-105 transition-opacity duration-300 pointer-events-none ${
                      isHighResLoaded ? "opacity-0" : "opacity-80"
                    }`}
                  />

                  {highResFailed && (
                    <p role="status" className="absolute inset-x-0 bottom-3 z-10 mx-auto w-fit rounded-full bg-slate-900/90 px-4 py-1.5 text-xs text-slate-300">
                      The full-size photo couldn&apos;t be loaded
                    </p>
                  )}

                  {/* Spinner */}
                  {!isHighResLoaded && !highResFailed && (
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                      <div className="w-8 h-8 border-2 border-slate-700 border-t-blue-500 rounded-full animate-spin" />
                    </div>
                  )}

                  {/* Full Res Target */}
                  <img
                    src={selectedImage.img}
                    alt={selectedImage.alt}
                    onLoad={() => setIsHighResLoaded(true)}
                    onError={() => setHighResFailed(true)}
                    style={{
                      transformOrigin: `${zoomOrigin.x} ${zoomOrigin.y}`,
                    }}
                    className={`max-w-full max-h-[75vh] object-contain transition-transform duration-200 ease-out ${
                      isHighResLoaded ? "opacity-100" : "opacity-0"
                    } ${isZoomed ? "scale-[2.25]" : "scale-100"}`}
                  />
                </div>
              </motion.div>

              {/* Footer Details & EXIF Bar */}
              <div 
                onClick={(e) => e.stopPropagation()} 
                className="w-full max-w-3xl flex flex-col items-center gap-3 text-center z-50"
              >
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white tracking-tight">{selectedImage.title}</h2>
                  <button 
                    onClick={toggleZoom} 
                    className="text-slate-500 hover:text-slate-300 transition-colors text-xs ml-1"
                    title={isZoomed ? "Zoom out" : "Zoom in"}
                  >
                    {isZoomed ? <FaCompress /> : <FaExpand />}
                  </button>
                </div>

                {/* EXIF Metadata Pill Layout */}
                {selectedImage.category === "photography" && selectedImage.exif && (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono">
                    {selectedImage.exif.camera && (
                      <span className="bg-slate-900 border border-slate-800 text-slate-300 px-3 py-1 rounded-md flex items-center gap-1.5">
                        <FaCamera className="text-blue-400 text-[10px]" />
                        {selectedImage.exif.camera}
                      </span>
                    )}
                    {selectedImage.exif.focalLength && (
                      <span className="bg-slate-900 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-md">
                        {selectedImage.exif.focalLength}
                      </span>
                    )}
                    {selectedImage.exif.aperture && (
                      <span className="bg-slate-900 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-md">
                        {selectedImage.exif.aperture}
                      </span>
                    )}
                    {selectedImage.exif.shutterSpeed && (
                      <span className="bg-slate-900 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-md">
                        {selectedImage.exif.shutterSpeed}
                      </span>
                    )}
                    {selectedImage.exif.iso && (
                      <span className="bg-slate-900 border border-slate-800 text-blue-400 px-2.5 py-1 rounded-md">
                        ISO {selectedImage.exif.iso}
                      </span>
                    )}
                  </div>
                )}
              </div>

            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
};

export default Gallery;
