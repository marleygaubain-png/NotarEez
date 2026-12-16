import React from 'react';
import { 
  ShieldCheck, Award, Clock, MapPin, Phone, Mail, 
  Home, Building, Activity, Users, Calendar
} from 'lucide-react';
import notaryLogo from '../assets/images/notary_logo_1785623795805.jpg';

interface HeroSectionProps {
  onTabChange: (tab: 'home' | 'rates' | 'book' | 'contact') => void;
}

export default function HeroSection({ onTabChange }: HeroSectionProps) {
  return (
    <div className="overflow-hidden">
      
      {/* MIDNIGHT NOTARY INK HERO BAND */}
      <section className="bg-midnight-hero text-[#F7F4EC] relative border-b border-[#C8A45D]/40">
        
        {/* Subtle Architectural Art Deco Corner Filigree */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg
            className="absolute top-6 left-6 w-20 h-20 text-[#C8A45D]/25 hidden sm:block"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M2 78V2H78" stroke="currentColor" strokeWidth="1" />
            <path d="M10 66V10H66" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
            <polygon points="10,10 18,10 10,18" fill="currentColor" fillOpacity="0.35" />
          </svg>
          <svg
            className="absolute top-6 right-6 w-20 h-20 text-[#C8A45D]/25 hidden sm:block"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M78 78V2H2" stroke="currentColor" strokeWidth="1" />
            <path d="M70 66V10H14" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
            <polygon points="70,10 62,10 70,18" fill="currentColor" fillOpacity="0.35" />
          </svg>
          <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-[680px] h-[220px] bg-[#C8A45D]/8 blur-3xl rounded-full" />
        </div>

        {/* Hero Main Content */}
        <div className="max-w-6xl mx-auto pt-14 pb-20 px-4 md:px-8 relative z-10 text-center">
          
          {/* 3D Gold Medallion Emblem & Engraved Brand Title */}
          <div className="inline-flex flex-col items-center mb-10 animate-fadeIn">
            <div className="relative mb-6">
              {/* Outer Concentric Art Deco Hairline Ring */}
              <div className="p-2 rounded-full border border-[#C8A45D]/35 bg-[#11161F]/40">
                <div className="emblem-medallion w-36 h-36 sm:w-44 sm:h-44">
                  <div className="emblem-medallion-inner w-full h-full">
                    <img 
                      src={notaryLogo} 
                      alt="NotarEez 3D Gold Medallion Seal" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>
            </div>
            
            <h1 className="heading-gold-foil text-4xl sm:text-6xl md:text-7xl font-bold tracking-[0.14em] uppercase select-none [text-wrap:balance]">
              NotarEez
            </h1>
            
            {/* Art Deco Geometric Hairline Divider */}
            <div className="flex items-center gap-3 w-full max-w-sm my-3">
              <span className="divider-art-deco flex-1" />
              <span className="text-[11px] font-semibold text-[#EAD196] tracking-[0.24em] uppercase whitespace-nowrap">
                Signing Services
              </span>
              <span className="divider-art-deco flex-1" />
            </div>
            
            <p className="font-editorial italic text-2xl md:text-3xl text-[#F5E2AC] mt-1 tracking-wide">
              Notarizing Made Eez.
            </p>
          </div>

          {/* Executive Hero Focal CTA Panel */}
          <div className="max-w-3xl mx-auto card-midnight-gilded p-8 sm:p-10 text-center">
            <p className="text-xs font-semibold text-[#EAD196] tracking-[0.22em] uppercase mb-2">
              Central Florida Commissioned Mobile Notary
            </p>
            <h2 className="heading-gold-foil text-3xl sm:text-5xl font-bold mb-3 [text-wrap:balance]">
              Need a Mobile Notary?
            </h2>
            <p className="text-xs sm:text-sm text-[#CFD5DF] tracking-[0.14em] uppercase mb-8">
              Anywhere · Anytime · Your Convenience
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button 
                type="button"
                onClick={() => onTabChange('book')}
                className="btn-gilded-gold w-full sm:w-auto px-8 py-3.5 text-xs uppercase inline-flex items-center justify-center gap-2 min-h-[46px]"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                Book Online Now
              </button>
              <button 
                type="button"
                onClick={() => onTabChange('rates')}
                className="btn-gilded-outline w-full sm:w-auto px-7 py-3.5 text-xs uppercase inline-flex items-center justify-center min-h-[46px]"
              >
                View Statutory Rates
              </button>
              <a
                href="tel:4078640625"
                className="btn-gilded-outline w-full sm:w-auto px-6 py-3.5 text-xs uppercase inline-flex items-center justify-center gap-2 min-h-[46px]"
              >
                <Phone className="w-3.5 h-3.5 text-[#EAD196] shrink-0" />
                407-864-0625
              </a>
            </div>
          </div>

        </div>
      </section>

      {/* LEGAL VELLUM IVORY: THREE PILLARS OF TRUST */}
      <section className="bg-[#FAF8F3] text-[#1E242B] py-16 md:py-20 px-4 md:px-8 border-b border-[#C8A45D]/25">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold text-[#755928] tracking-[0.2em] uppercase mb-2">
              Florida Chapter 117 Standards
            </p>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-[#11161F] [text-wrap:balance]">
              Executive Care for Every Signature
            </h2>
            <div className="divider-art-deco-light max-w-xs mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-notary-gilded p-7 text-left transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 rounded-lg bg-[#11161F] border border-[#C8A45D]/60 flex items-center justify-center text-[#F5E2AC] shadow-sm">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="font-display text-xs font-bold tracking-[0.18em] text-[#755928]">01</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#11161F] tracking-wide uppercase mb-2.5">
                Professional
              </h3>
              <p className="text-sm text-[#4A5360] leading-relaxed">
                Fully commissioned, bonded, and error-and-omission insured. You can count on meticulous, error-free professional service for all legal signings.
              </p>
            </div>

            <div className="card-notary-gilded p-7 text-left transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 rounded-lg bg-[#11161F] border border-[#C8A45D]/60 flex items-center justify-center text-[#F5E2AC] shadow-sm">
                  <Award className="w-5 h-5" />
                </div>
                <span className="font-display text-xs font-bold tracking-[0.18em] text-[#755928]">02</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#11161F] tracking-wide uppercase mb-2.5">
                Reliable
              </h3>
              <p className="text-sm text-[#4A5360] leading-relaxed">
                Dependable, highly punctual, and detail-oriented. Trusted across Central Florida to get sensitive signings done right the first time.
              </p>
            </div>

            <div className="card-notary-gilded p-7 text-left transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 rounded-lg bg-[#11161F] border border-[#C8A45D]/60 flex items-center justify-center text-[#F5E2AC] shadow-sm">
                  <Clock className="w-5 h-5" />
                </div>
                <span className="font-display text-xs font-bold tracking-[0.18em] text-[#755928]">03</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#11161F] tracking-wide uppercase mb-2.5">
                Convenient
              </h3>
              <p className="text-sm text-[#4A5360] leading-relaxed">
                We come to you. Meet at your home, corporate office, hospital room, or any custom location across Central Florida on your schedule.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LEGAL VELLUM IVORY: MEET GEORGINA & MOBILE LOCATIONS */}
      <section className="bg-[#FAF8F3] py-16 md:py-24 px-4 md:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          
          {/* Meet Georgina Intro - 7 Cols */}
          <div className="lg:col-span-7 card-notary-gilded p-8 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <p className="font-editorial italic text-[#755928] text-xl md:text-2xl mb-1">
                  Hi, I'm Georgina Aubain
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-bold text-[#11161F] leading-tight [text-wrap:balance]">
                  Owner of NotarEez{' '}
                  <span className="text-[#8E6B2A]">Signing Services</span>
                </h2>
                <div className="divider-art-deco-light max-w-[180px] mt-4" />
              </div>

              <p className="text-[#3A424E] text-sm md:text-[15px] leading-relaxed">
                As a dedicated Florida Mobile Notary Public, I understand that legal, real estate, and financial transactions can be stressful. My absolute priority is delivering seamless, stress-free, and legally compliant notarizations on your schedule. Whether you need an urgent power of attorney, an affidavit notarized at the hospital, or a travel consent document, I am here to help.
              </p>
            </div>

            {/* Direct Contact & Service Area Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <a
                href="tel:4078640625"
                className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[#FAF8F3] border border-[#C8A45D]/40 hover:border-[#A8833E] hover:bg-[#F5EFE1] transition-colors group min-h-[60px]"
              >
                <span className="p-2.5 bg-[#11161F] text-[#F5E2AC] rounded-md shrink-0">
                  <Phone className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[11px] text-[#5C6470] uppercase tracking-wider font-semibold block">Call or Text</span>
                  <span className="text-sm font-mono font-bold text-[#11161F] group-hover:text-[#755928] transition-colors">
                    407-864-0625
                  </span>
                </div>
              </a>

              <a
                href="mailto:notareezsigning@gmail.com"
                className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[#FAF8F3] border border-[#C8A45D]/40 hover:border-[#A8833E] hover:bg-[#F5EFE1] transition-colors group min-h-[60px]"
              >
                <span className="p-2.5 bg-[#11161F] text-[#F5E2AC] rounded-md shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <span className="text-[11px] text-[#5C6470] uppercase tracking-wider font-semibold block">Email Directly</span>
                  <span className="text-sm font-semibold text-[#11161F] group-hover:text-[#755928] transition-colors break-all">
                    notareezsigning@gmail.com
                  </span>
                </div>
              </a>

              <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[#FAF8F3] border border-[#C8A45D]/30">
                <span className="p-2.5 bg-[#11161F] text-[#F5E2AC] rounded-md shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[11px] text-[#5C6470] uppercase tracking-wider font-semibold block">Local Service Area</span>
                  <span className="text-sm font-bold text-[#755928]">Serving Central Florida</span>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-[#FAF8F3] border border-[#C8A45D]/30">
                <span className="p-2.5 bg-[#11161F] text-[#F5E2AC] rounded-md shrink-0">
                  <Clock className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[11px] text-[#5C6470] uppercase tracking-wider font-semibold block">Availability</span>
                  <span className="text-sm font-bold text-[#11161F]">Same-Day & After-Hours</span>
                </div>
              </div>
            </div>
          </div>

          {/* Executive Dark Panel: We Come To You - 5 Cols */}
          <div className="lg:col-span-5 card-midnight-gilded p-8 flex flex-col justify-between">
            <div>
              <div className="text-center mb-6">
                <p className="text-[11px] font-semibold text-[#EAD196] tracking-[0.2em] uppercase mb-1">
                  Mobile Dispatch
                </p>
                <h3 className="heading-gold-foil text-2xl font-bold uppercase tracking-wider">
                  We Come To You
                </h3>
                <p className="text-xs text-[#C6CCD6] mt-1">
                  Wherever you need us, we arrive prepared and on time.
                </p>
              </div>

              <div className="divide-y divide-[#C8A45D]/20 border-y border-[#C8A45D]/20">
                <div className="flex items-center gap-3.5 py-4">
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Home className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="font-display font-semibold text-[#F7F4EC] text-xs uppercase tracking-wider">Home</h4>
                    <p className="text-xs text-[#B8C0CC] mt-0.5">In the comfort of your living room or kitchen table.</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 py-4">
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Building className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="font-display font-semibold text-[#F7F4EC] text-xs uppercase tracking-wider">Corporate Office</h4>
                    <p className="text-xs text-[#B8C0CC] mt-0.5">At your conference table or work desk during business hours.</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 py-4">
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Activity className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="font-display font-semibold text-[#F7F4EC] text-xs uppercase tracking-wider">Hospital Rooms</h4>
                    <p className="text-xs text-[#B8C0CC] mt-0.5">At the patient bedside with careful, professional handling.</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 py-4">
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="font-display font-semibold text-[#F7F4EC] text-xs uppercase tracking-wider">Nursing Homes</h4>
                    <p className="text-xs text-[#B8C0CC] mt-0.5">Treating seniors with patience, respect, and clear guidance.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 text-center space-y-1.5">
              <p className="font-editorial italic text-base text-[#F5E2AC] flex items-center justify-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C8A45D]" />
                Proudly Serving Central Florida
              </p>
              <p className="text-xs text-[#A8B1BF]">
                Orlando, Kissimmee, Sanford, Winter Park, Eagle Lake, and surrounding areas.
              </p>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}
