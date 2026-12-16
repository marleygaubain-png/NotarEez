import React, { useState } from 'react';
import { Lock, User, ArrowLeft, Eye, EyeOff, AlertCircle, Shield } from 'lucide-react';
import notaryLogo from '../assets/images/notary_logo_1785623795805.jpg';

interface OwnerLoginScreenProps {
  onSuccess: () => void;
  onBackToSite: () => void;
  storedUsername?: string;
  storedPassword?: string;
}

export default function OwnerLoginScreen({ 
  onSuccess, 
  onBackToSite, 
  storedUsername = 'GMarieA', 
  storedPassword = '2406Talon' 
}: OwnerLoginScreenProps) {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    setTimeout(() => {
      const cleanInputUser = username.trim();
      const cleanExpectedUser = storedUsername.trim();

      const userMatches = cleanInputUser.toLowerCase() === cleanExpectedUser.toLowerCase();
      const passMatches = password === storedPassword;

      if (userMatches && passMatches) {
        onSuccess();
      } else {
        setErrorMessage('Invalid username or password. Access denied.');
        setIsSubmitting(false);
      }
    }, 300);
  };

  return (
    <div className="min-h-[82vh] bg-midnight-hero flex items-center justify-center px-4 py-14 relative overflow-hidden font-sans">
      <div className="w-full max-w-md card-midnight-gilded p-8 sm:p-9 relative z-10">
        
        {/* Back Button to Customer Site */}
        <button
          type="button"
          onClick={onBackToSite}
          className="text-xs text-[#B8C0CC] hover:text-[#F5E2AC] transition-colors flex items-center gap-1.5 font-semibold group cursor-pointer mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          Back to Client Website
        </button>

        {/* 3D Gold Medallion Crest */}
        <div className="flex flex-col items-center mb-7">
          <div className="emblem-medallion w-20 h-20 mb-4">
            <div className="emblem-medallion-inner w-full h-full">
              <img
                src={notaryLogo}
                alt="NotarEez Official Emblem"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <h2 className="heading-gold-foil text-2xl font-bold tracking-wider uppercase text-center">
            Owner Portal
          </h2>
          <p className="text-xs text-[#C6CCD6] text-center mt-1.5">
            NotarEez Administrative Sign-In for Georgina
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-lg bg-rose-950/50 border border-rose-400/50 text-rose-200 text-xs flex items-center gap-2.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#EAD196] uppercase tracking-wider block">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <User className="w-4 h-4 text-[#C8A45D]" />
              </div>
              <input
                type="text"
                required
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-midnight w-full py-3 pl-10 pr-4 text-sm font-medium min-h-[46px]"
                autoComplete="username"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#EAD196] uppercase tracking-wider block">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock className="w-4 h-4 text-[#C8A45D]" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-midnight w-full py-3 pl-10 pr-11 text-sm font-medium min-h-[46px]"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#B8C0CC] hover:text-[#F5E2AC] transition-colors cursor-pointer"
                title={showPassword ? "Hide password" : "Show password"}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-gilded-gold w-full mt-2 py-3.5 px-4 text-xs uppercase flex items-center justify-center gap-2 min-h-[46px]"
          >
            {isSubmitting ? (
              <span className="inline-block animate-spin font-bold">↻</span>
            ) : (
              <>
                <Shield className="w-4 h-4" />
                Sign In to Owner Portal
              </>
            )}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[#C8A45D]/20 text-center">
          <p className="text-[11px] text-[#9BA4B2]">
            Protected administrative access for NotarEez Mobile Signing Services.
          </p>
        </div>

      </div>
    </div>
  );
}
