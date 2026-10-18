import React from 'react';
import { Phone, Shield, UserCheck } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { ORGANIZERS_DATA, type CoordinatorItem } from '../../data/organizers';

export const Organizers: React.FC = () => {
  const { institution, faculty, students } = ORGANIZERS_DATA;

  const renderCoordinatorCard = (item: CoordinatorItem) => (
    <div
      key={item.name}
      className={`cyber-card p-4 sm:p-5 rounded-xs border transition-all duration-300 flex items-center gap-4 ${
        item.isHod
          ? 'border-[#36F58B]/50 bg-[#11161F]'
          : 'border-[#F7F9FC]/10 hover:border-[#F7F9FC]/30'
      }`}
    >
      <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xs overflow-hidden shrink-0 border border-[#F7F9FC]/20">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {item.isHod && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#36F58B] border border-black rounded-full" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="font-display font-bold text-base sm:text-lg text-[#F7F9FC] truncate">
          {item.name}
        </h4>
        <div className="font-mono text-xs text-[#36F58B] font-semibold truncate">
          {item.role}
        </div>
        {item.designation && (
          <div className="text-[11px] text-[#8C9BB0] truncate mt-0.5">
            {item.designation}
          </div>
        )}
        {item.phone && (
          <a
            href={`tel:${item.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#3985FF] hover:underline mt-1.5"
          >
            <Phone size={11} />
            <span>{item.phone}</span>
          </a>
        )}
      </div>
    </div>
  );

  return (
    <section id="organizers" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Institutional Accreditation Banner */}
        <div className="cyber-card p-6 sm:p-8 rounded-xs border border-[#F7F9FC]/15 mb-16 flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
          <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 p-2 bg-white rounded-xs">
            <img
              src={institution.crest}
              alt="Prathyusha Engineering College Seal"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span className="font-mono text-[10px] tracking-widest text-[#36F58B] uppercase font-bold">
              ORGANIZED & HOSTED BY
            </span>
            <h3 className="text-xl sm:text-2xl font-display font-bold text-[#F7F9FC] mt-0.5">
              {institution.name} <span className="text-sm text-[#8C9BB0] font-mono">{institution.autonomous}</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#8C9BB0] mt-1 font-sans">
              {institution.accreditation}
            </p>
            <p className="text-xs text-[#8C9BB0]/80 mt-1 font-mono">
              {institution.location}
            </p>
          </div>
        </div>

        <SectionHeading
          tag="COMMAND ARCHITECTURE"
          title="ORGANIZING NODES &"
          highlightText="LEADERSHIP"
          subtitle="Direct operational command led by the Department of Cyber Security faculty leadership and student event leads."
        />

        {/* 1. Faculty Coordinators */}
        <div className="mb-14">
          <div className="flex items-center gap-2 mb-6">
            <Shield size={18} className="text-[#36F58B]" />
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#F7F9FC] uppercase tracking-wide">
              Faculty Leadership & Staff Coordinators
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {faculty.map(renderCoordinatorCard)}
          </div>
        </div>

        {/* 2. Student Lead Coordinators */}
        <div>
          <div className="flex items-center gap-2 mb-6">
            <UserCheck size={18} className="text-[#3985FF]" />
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#F7F9FC] uppercase tracking-wide">
              Student Command & Technical Leads
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {students.map(renderCoordinatorCard)}
          </div>
        </div>

      </div>
    </section>
  );
};
