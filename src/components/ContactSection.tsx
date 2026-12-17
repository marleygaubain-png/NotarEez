import React, { useState } from 'react';
import { ContactInquiry } from '../types';
import { Mail, Phone, MapPin, Send, CheckCircle } from 'lucide-react';
import ContactQRCode from './ContactQRCode';

interface ContactSectionProps {
  onInquiryCreated: (inq: ContactInquiry) => void;
}

export default function ContactSection({ onInquiryCreated }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() === '' || email.trim() === '' || message.trim() === '') return;

    const newInquiry: ContactInquiry = {
      id: 'INQ-' + Math.floor(100000 + Math.random() * 900000),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString()
    };

    onInquiryCreated(newInquiry);
    setSubmitted(true);

    // Reset fields after some time
    setTimeout(() => {
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setSubmitted(false);
    }, 4000);
  };

  return (
    <section id="contact-section" className="tab-panel-active bg-background text-text-primary">
      
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 px-4 md:px-8 border-b border-primary/40">
        <div className="max-w-6xl mx-auto text-center">
          <span className="text-primary-light text-xs font-semibold uppercase tracking-[0.2em] block mb-2">
            Connect With Georgina
          </span>
          <h2 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold [text-wrap:balance]">
            Let's Get It Done
          </h2>
          <div className="divider-art-deco max-w-xs mx-auto mt-4" />
        </div>
      </div>
      <div className="chrome-divider" />

      {/* Content Grid on Warm Parchment */}
      <div className="max-w-6xl mx-auto py-14 md:py-20 px-4 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Contact Details & QR card - Obsidian Enamel Panel (5 Cols) */}
          <div className="lg:col-span-5 card-navy-enamel rounded-2xl p-7 sm:p-8 flex flex-col justify-between text-on-secondary">
            <div className="space-y-6">
              <div>
                <span className="text-[#EAD196] text-[11px] font-semibold uppercase tracking-[0.18em] block">
                  NotarEez Signing Services
                </span>
                <h3 className="font-display text-2xl text-[#F7F4EC] font-bold mt-1">
                  Quick Contact
                </h3>
                <p className="text-xs sm:text-sm text-[#C6CCD6] mt-1.5 leading-relaxed">
                  We are ready to answer your questions or consult on your custom mobile notary and travel needs.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="tel:4078640625"
                  className="flex items-center gap-4 p-3.5 rounded-lg bg-[#11161F]/70 border border-[#C8A45D]/35 hover:border-[#EAD196] hover:bg-[#C8A45D]/15 transition-colors group min-h-[60px]"
                >
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-[10px] text-[#B8C0CC] uppercase tracking-wider font-semibold block">
                      Call or Text
                    </span>
                    <span className="text-sm font-mono font-bold text-[#F7F4EC] group-hover:text-[#F5E2AC] transition-colors">
                      407-864-0625
                    </span>
                  </div>
                </a>

                <a
                  href="mailto:notareezsigning@gmail.com"
                  className="flex items-center gap-4 p-3.5 rounded-lg bg-[#11161F]/70 border border-[#C8A45D]/35 hover:border-[#EAD196] hover:bg-[#C8A45D]/15 transition-colors group min-h-[60px]"
                >
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-[10px] text-[#B8C0CC] uppercase tracking-wider font-semibold block">
                      Email Address
                    </span>
                    <span className="text-sm font-semibold text-[#F7F4EC] group-hover:text-[#F5E2AC] transition-colors break-all">
                      notareezsigning@gmail.com
                    </span>
                  </div>
                </a>

                <div className="flex items-center gap-4 p-3.5 rounded-lg bg-[#11161F]/50 border border-[#C8A45D]/25">
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-[10px] text-[#B8C0CC] uppercase tracking-wider font-semibold block">
                      Serving Areas
                    </span>
                    <span className="text-sm font-semibold text-[#F5E2AC]">
                      Orlando & Central Florida
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#C8A45D]/25 flex justify-center">
              <ContactQRCode />
            </div>
          </div>

          {/* Contact Form card - 3D Embossed Certificate Panel (7 Cols) */}
          <div className="lg:col-span-7 card-chrome-enamel-featured rounded-2xl p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-2xl text-[#11161F] font-bold mb-2">
                Send an Inquiry
              </h3>
              <p className="text-sm text-[#4A5360] mb-6 leading-relaxed">
                Have a special document or travel request? Submit this direct form and Georgina will follow up promptly with a quote.
              </p>

              {submitted ? (
                <div className="p-10 rounded-lg bg-[#FAF4E6] border border-[#C8A45D] text-center space-y-3 py-16 animate-fadeIn">
                  <div className="w-12 h-12 rounded-full bg-[#11161F] border border-[#C8A45D] text-[#F5E2AC] flex items-center justify-center mx-auto mb-2">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h4 className="font-display font-bold text-[#11161F] text-lg">
                    Inquiry Received Successfully
                  </h4>
                  <p className="text-sm text-[#3A424E] max-w-sm mx-auto leading-relaxed">
                    Thank you for contacting NotarEez. Your inquiry has been logged, and Georgina Aubain will reach out to you shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                        Your Name
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder="Jane Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="input-vellum w-full px-4 py-2.5 text-sm min-h-[46px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                        Email Address
                      </label>
                      <input 
                        type="email" 
                        required
                        placeholder="janedoe@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input-vellum w-full px-4 py-2.5 text-sm min-h-[46px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                      Phone Number (Optional)
                    </label>
                    <input 
                      type="tel" 
                      placeholder="(407) 555-0199"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="input-vellum w-full px-4 py-2.5 text-sm min-h-[46px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                      Your Message
                    </label>
                    <textarea 
                      rows={5}
                      required
                      placeholder="Hello! I need an acknowledgment signed for an estate deed at my office tomorrow at 2:00 PM. Please advise on travel fees."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="input-vellum w-full p-3.5 text-sm resize-none"
                    ></textarea>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="btn-enamel-red w-full py-3.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
                    >
                      Submit Inquiry <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#C8A45D]/25 text-xs text-[#5C6470] text-center">
              Florida Notary Public services follow Chapter 117 statutes to safeguard all parties against fraudulent transactions.
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
