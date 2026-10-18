import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';

interface GalleryItem {
  id: string;
  image: string;
  title: string;
  category: string;
  description: string;
  span?: string;
}

const GALLERY_IMAGES: GalleryItem[] = [
  {
    id: "01",
    image: "/gallery/0D4A0862.JPG",
    title: "Live Cyber Warfare Arena",
    category: "CTF BATTLEFIELD",
    description: "Contestants in active offensive operations triaging challenges and deploying exploit payloads.",
    span: "col-span-1 md:col-span-2 md:row-span-2"
  },
  {
    id: "02",
    image: "/gallery/0D4A0839.JPG",
    title: "CTF Arena Ribbon Cutting",
    category: "INAUGURATION",
    description: "Dignitaries opening the dedicated high-performance cybersecurity lab facilities.",
    span: "col-span-1"
  },
  {
    id: "03",
    image: "/gallery/0D4A1005.JPG",
    title: "Overnight Hacking Sprint",
    category: "24-HOUR ENDURANCE",
    description: "Strike teams collaborating deep into the night across dynamic challenge tracks.",
    span: "col-span-1"
  },
  {
    id: "04",
    image: "/gallery/0D4A0741.JPG",
    title: "Welcome to XPLOITX",
    category: "CAMPUS ENTRY",
    description: "The welcoming installation at Prathyusha Engineering College.",
    span: "col-span-1"
  },
  {
    id: "05",
    image: "/gallery/0D4A0981.JPG",
    title: "Technical Review & Verification",
    category: "JURY AUDIT",
    description: "Evaluators and coordinators reviewing flag submissions and verifying solution integrity.",
    span: "col-span-1"
  },
  {
    id: "06",
    image: "/gallery/0D4A1038.JPG",
    title: "Auditorium Participant Assembly",
    category: "THE COMMUNITY",
    description: "Full participant audience assembled in the main campus auditorium.",
    span: "col-span-1 md:col-span-2"
  },
  {
    id: "07",
    image: "/gallery/0D4A1045.JPG",
    title: "Victorious Champions & Coordinators",
    category: "VALEDICTORY",
    description: "Closing ceremony stage honoring victorious strike teams and student command leads.",
    span: "col-span-1"
  },
  {
    id: "08",
    image: "/gallery/0D4A0793.JPG",
    title: "Ceremonial Lamp Commencement",
    category: "TRADITION",
    description: "Lighting of the sacred ceremonial brass lamp marking the start of the competition.",
    span: "col-span-1"
  }
];

export const Gallery: React.FC = () => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  const openLightbox = (index: number) => {
    setSelectedPhotoIndex(index);
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    setSelectedPhotoIndex(null);
    document.body.style.overflow = 'auto';
  };

  const prevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPhotoIndex !== null) {
      setSelectedPhotoIndex((selectedPhotoIndex - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length);
    }
  };

  const nextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPhotoIndex !== null) {
      setSelectedPhotoIndex((selectedPhotoIndex + 1) % GALLERY_IMAGES.length);
    }
  };

  return (
    <section id="gallery" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="ARCHIVED CHRONICLES"
          title="GENUINE EVENT"
          highlightText="LEGACY GALLERY"
          subtitle="A visual retrospective documenting the intense hackathon warfare, ceremonial commencement, and triumph from previous XPLOITX editions at Prathyusha Engineering College."
        />

        {/* Asymmetric Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 auto-rows-[220px] sm:auto-rows-[260px]">
          {GALLERY_IMAGES.map((item, idx) => (
            <div
              key={item.id}
              onClick={() => openLightbox(idx)}
              className={`relative rounded-xs overflow-hidden border border-[#F7F9FC]/10 group cursor-pointer ${item.span || 'col-span-1'}`}
            >
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 filter brightness-90 group-hover:brightness-100"
                loading="lazy"
              />

              {/* Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#080A0D] via-[#080A0D]/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />

              {/* Corner Metadata & Title */}
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5 flex flex-col justify-end">
                <span className="font-mono text-[9px] tracking-widest text-[#36F58B] uppercase mb-1">
                  {item.category}
                </span>
                <h4 className="text-base sm:text-lg font-display font-bold text-[#F7F9FC] leading-snug group-hover:text-white">
                  {item.title}
                </h4>
                <p className="text-xs text-[#8C9BB0] line-clamp-1 mt-1 font-sans hidden sm:block">
                  {item.description}
                </p>
              </div>

              {/* Hover Expand Icon */}
              <div className="absolute top-3 right-3 w-8 h-8 rounded-xs bg-[#080A0D]/80 border border-[#F7F9FC]/20 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 size={14} className="text-[#36F58B]" />
              </div>
            </div>
          ))}
        </div>

        {/* Lightbox Modal */}
        {selectedPhotoIndex !== null && (
          <div
            className="fixed inset-0 z-50 bg-[#080A0D]/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={closeLightbox}
          >
            <button
              type="button"
              onClick={closeLightbox}
              className="absolute top-6 right-6 p-2 text-white hover:text-[#36F58B] transition-colors z-10"
              aria-label="Close lightbox"
            >
              <X size={28} />
            </button>

            <button
              type="button"
              onClick={prevPhoto}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xs transition-colors z-10 hidden sm:block"
              aria-label="Previous image"
            >
              <ChevronLeft size={32} />
            </button>

            <button
              type="button"
              onClick={nextPhoto}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xs transition-colors z-10 hidden sm:block"
              aria-label="Next image"
            >
              <ChevronRight size={32} />
            </button>

            <div
              className="max-w-4xl max-h-[85vh] w-full flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={GALLERY_IMAGES[selectedPhotoIndex].image}
                alt={GALLERY_IMAGES[selectedPhotoIndex].title}
                className="max-w-full max-h-[70vh] object-contain rounded-xs border border-[#F7F9FC]/20 shadow-2xl"
              />
              <div className="mt-4 text-center">
                <span className="font-mono text-xs text-[#36F58B] tracking-widest uppercase">
                  {GALLERY_IMAGES[selectedPhotoIndex].category}
                </span>
                <h3 className="text-xl sm:text-2xl font-display font-bold text-[#F7F9FC] mt-1">
                  {GALLERY_IMAGES[selectedPhotoIndex].title}
                </h3>
                <p className="text-sm text-[#8C9BB0] mt-1 max-w-xl">
                  {GALLERY_IMAGES[selectedPhotoIndex].description}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
