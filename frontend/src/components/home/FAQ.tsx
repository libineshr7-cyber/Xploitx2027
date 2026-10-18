import React, { useState } from 'react';
import { ChevronDown, ShieldAlert } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { FAQ_DATA } from '../../data/faq';

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  const categories = ['ALL', 'GENERAL', 'PARTICIPATION', 'RULES', 'TECHNICAL'];

  const filteredFaqs = filterCategory === 'ALL'
    ? FAQ_DATA
    : FAQ_DATA.filter(f => f.category === filterCategory);

  const toggleAccordion = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="OPERATIONAL DIRECTIVES"
          title="RULEBOOK &"
          highlightText="FREQUENTLY ASKED QUERIES"
          subtitle="Official participation rules, scoring dynamics, infrastructure terms, and competition protocols."
        />

        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setFilterCategory(cat);
                setOpenIndex(null);
              }}
              className={`px-3.5 py-1.5 font-mono text-xs rounded-xs border transition-all cursor-pointer ${
                filterCategory === cat
                  ? 'bg-[#36F58B] text-[#080A0D] font-bold border-[#36F58B]'
                  : 'bg-[#11161F] text-[#8C9BB0] border-[#F7F9FC]/10 hover:text-[#F7F9FC]'
              }`}
            >
              [{cat}]
            </button>
          ))}
        </div>

        {/* Accordion List */}
        <div className="space-y-3.5">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openIndex === idx;

            return (
              <div
                key={faq.question}
                className={`cyber-card rounded-xs border transition-colors duration-200 overflow-hidden ${
                  isOpen ? 'border-[#36F58B]/50 bg-[#11161F]' : 'border-[#F7F9FC]/10 hover:border-[#F7F9FC]/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleAccordion(idx)}
                  className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-[#36F58B]"
                  aria-expanded={isOpen}
                >
                  <span className="font-display font-semibold text-base sm:text-lg text-[#F7F9FC] flex items-center gap-3">
                    <span className="font-mono text-xs text-[#36F58B] font-bold">
                      Q{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </span>
                    <span>{faq.question}</span>
                  </span>
                  <ChevronDown
                    size={20}
                    className={`text-[#8C9BB0] transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-180 text-[#36F58B]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1 text-sm sm:text-base text-[#8C9BB0] leading-relaxed border-t border-[#F7F9FC]/5 font-sans">
                    <p>{faq.answer}</p>
                    <div className="mt-3 font-mono text-[11px] text-[#3985FF]/80 flex items-center gap-1.5">
                      <span>CATEGORY: {faq.category}</span>
                      <span>•</span>
                      <span>VERIFIED ORGANIZER DIRECTIVE</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Fair-Play Warning Alert Box */}
        <div className="mt-12 p-5 bg-[#FF4057]/5 border border-[#FF4057]/30 rounded-xs flex items-start gap-4">
          <ShieldAlert size={22} className="text-[#FF4057] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#8C9BB0]">
            <strong className="text-[#FF4057] block font-mono text-xs uppercase mb-1">
              STRICT ZERO-TOLERANCE FAIR PLAY POLICY
            </strong>
            Any flag sharing between rival squads, DoS attacks against score infrastructure, automated form spamming, or disruptive adversarial conduct results in immediate disqualification and academic notification.
          </div>
        </div>

      </div>
    </section>
  );
};
