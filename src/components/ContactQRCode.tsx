import React from 'react';
import qrCodeImage from '../assets/images/contact_qrcode_exact_1785623808709.jpg';

export default function ContactQRCode() {
  return (
    <div className="flex flex-col items-center text-center p-5 bg-[#11161F] border border-[#C8A45D]/45 rounded-xl max-w-sm mx-auto shadow-[0_12px_28px_rgba(0,0,0,0.38)] relative group overflow-hidden w-full">
      {/* Subtle 18k Gold Top Hairline */}
      <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-[#A8833E] via-[#F5E2AC] to-[#A8833E]" />
      
      <div className="w-full relative overflow-hidden rounded-lg border border-[#C8A45D]/35 shadow-md">
        <img 
          src={qrCodeImage}
          alt="Georgina Aubain QR Code Contact Card"
          className="w-full h-auto object-cover"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="space-y-1 mt-4">
        <h4 className="text-xs font-display font-bold text-[#F7F4EC] tracking-wide">
          Georgina Aubain, Notary Public
        </h4>
        <p className="text-[11px] text-[#EAD196] font-semibold uppercase tracking-[0.14em]">
          Central Florida Mobile Services
        </p>
        <p className="text-xs text-[#CFD5DF] font-mono tabular-nums">
          407-864-0625
        </p>
      </div>

      <a
        href="mailto:notareezsigning@gmail.com?subject=Save%20Notary%20Contact"
        className="btn-gilded-outline mt-4 px-4 py-2.5 text-[11px] uppercase w-full text-center inline-flex items-center justify-center min-h-[42px]"
      >
        Email Contact Details
      </a>
    </div>
  );
}
