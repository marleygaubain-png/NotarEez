import React, { useState } from 'react';
import { Booking, ContactInquiry, NOTARY_SERVICES, WeeklySchedule, ALL_TIME_SLOTS, DAYS_OF_WEEK, isTypicalWorkingHour } from '../types';
import { 
  Calendar, CheckCircle, Clock, XCircle, Search, Mail, Phone, 
  MapPin, Shield, DollarSign, Award, MessageSquare, 
  Filter, UserCheck, Sliders, RefreshCw, LogOut, Key, Trash2, ArrowRight
} from 'lucide-react';

interface OwnerPortalProps {
  bookings: Booking[];
  inquiries: ContactInquiry[];
  onStatusChange: (bookingId: string, status: Booking['status']) => void;
  onDeleteBooking: (bookingId: string) => void;
  onDeleteInquiry: (inquiryId: string) => void;
  onUpdateBookingFee?: (bookingId: string, travelFee: number, notaryFee: number, totalFee: number) => void;
  onConvertInquiryToBooking?: (booking: Booking, inquiryId: string) => void;
  schedule: WeeklySchedule;
  onScheduleChange: (updated: WeeklySchedule) => void;
  onSignOut: () => void;
  currentUsername?: string;
  currentPassword?: string;
  onCredentialsChange?: (username: string, password: string) => void;
  isSynced?: boolean;
  syncError?: string | null;
}

export default function OwnerPortal({ 
  bookings, 
  inquiries, 
  onStatusChange, 
  onDeleteBooking, 
  onDeleteInquiry,
  onUpdateBookingFee,
  onConvertInquiryToBooking,
  schedule, 
  onScheduleChange,
  onSignOut,
  currentUsername = 'GMarieA',
  currentPassword = '2406Talon',
  onCredentialsChange,
  isSynced = true,
  syncError = null
}: OwnerPortalProps) {
  const [activeTab, setActiveTab] = useState<'bookings' | 'inquiries' | 'schedule' | 'insights' | 'settings'>('bookings');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Booking['status']>('all');
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<string>('Monday');

  // Credentials settings state
  const [usernameInput, setUsernameInput] = useState(currentUsername);
  const [passwordInput, setPasswordInput] = useState(currentPassword);
  const [settingsMsg, setSettingsMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Edit Fee Modal State
  const [editingFeeBooking, setEditingFeeBooking] = useState<Booking | null>(null);
  const [editTravelFee, setEditTravelFee] = useState<number>(0);
  const [editNotaryFee, setEditNotaryFee] = useState<number>(0);

  // Convert Inquiry to Booking Modal State
  const [convertingInquiry, setConvertingInquiry] = useState<ContactInquiry | null>(null);
  const [convName, setConvName] = useState('');
  const [convEmail, setConvEmail] = useState('');
  const [convPhone, setConvPhone] = useState('');
  const [convServiceId, setConvServiceId] = useState('acknowledgment');
  const [convQuantity, setConvQuantity] = useState(1);
  const [convLocationType, setConvLocationType] = useState('home');
  const [convAddress, setConvAddress] = useState('');
  const [convDate, setConvDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [convTimeSlot, setConvTimeSlot] = useState('10:00 AM');
  const [convNotaryFee, setConvNotaryFee] = useState(10);
  const [convTravelFee, setConvTravelFee] = useState(25);
  const [convNotes, setConvNotes] = useState('');

  const handleSaveCredentials = () => {
    if (!usernameInput.trim()) {
      setSettingsMsg({ text: 'Username cannot be blank.', type: 'error' });
      return;
    }
    if (passwordInput.length < 4) {
      setSettingsMsg({ text: 'Password must be at least 4 characters long.', type: 'error' });
      return;
    }
    if (onCredentialsChange) {
      onCredentialsChange(usernameInput.trim(), passwordInput);
    }
    setSettingsMsg({ text: 'Owner credentials updated successfully!', type: 'success' });
    setTimeout(() => {
      setSettingsMsg(null);
    }, 4000);
  };

  const openFeeEditModal = (b: Booking) => {
    setEditingFeeBooking(b);
    setEditTravelFee(b.estimatedTravelFee || 25);
    setEditNotaryFee(b.estimatedNotaryFee || 10);
  };

  const handleSaveFeeEdit = () => {
    if (!editingFeeBooking) return;
    const total = editNotaryFee + editTravelFee;
    if (onUpdateBookingFee) {
      onUpdateBookingFee(editingFeeBooking.id, editTravelFee, editNotaryFee, total);
    }
    setEditingFeeBooking(null);
  };

  const openConvertModal = (inq: ContactInquiry) => {
    setConvertingInquiry(inq);
    setConvName(inq.name);
    setConvEmail(inq.email);
    setConvPhone(inq.phone);
    setConvServiceId('acknowledgment');
    setConvQuantity(1);
    setConvLocationType('home');
    setConvAddress('Client Specified Address (To Be Confirmed)');
    setConvDate(new Date().toISOString().split('T')[0]);
    setConvTimeSlot('10:00 AM');
    setConvNotaryFee(10);
    setConvTravelFee(25);
    setConvNotes(inq.message || '');
  };

  const handleConfirmConvertInquiry = () => {
    if (!convertingInquiry) return;
    const newBooking: Booking = {
      id: `NEZ-${Math.floor(100000 + Math.random() * 900000)}`,
      clientName: convName,
      clientEmail: convEmail,
      clientPhone: convPhone,
      serviceId: convServiceId,
      quantity: convQuantity,
      locationType: convLocationType,
      customAddress: convAddress,
      distanceBracketId: 'under_10',
      date: convDate,
      timeSlot: convTimeSlot,
      additionalNotes: convNotes,
      estimatedNotaryFee: convNotaryFee,
      estimatedTravelFee: convTravelFee,
      estimatedTotal: convNotaryFee + convTravelFee,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };

    if (onConvertInquiryToBooking) {
      onConvertInquiryToBooking(newBooking, convertingInquiry.id);
    }
    setConvertingInquiry(null);
    setActiveTab('bookings');
  };

  // Stats Calculations
  const confirmedBookings = bookings.filter(b => b.status === 'confirmed');
  const completedBookings = bookings.filter(b => b.status === 'completed');
  
  const totalRevenue = bookings
    .filter(b => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + b.estimatedTotal, 0);

  const notaryFeesTotal = bookings
    .filter(b => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + b.estimatedNotaryFee, 0);

  const travelFeesTotal = bookings
    .filter(b => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + b.estimatedTravelFee, 0);

  // Filters bookings
  const filteredBookings = bookings.filter(b => {
    const matchesSearch = 
      b.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.clientEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.customAddress.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesStatus = statusFilter === 'all' ? true : b.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Count services
  const getServiceCount = (serviceId: string) => {
    return bookings.filter(b => b.serviceId === serviceId).length;
  };

  return (
    <section className="bg-[#FAF8F3] text-[#1E242B]">
      
      {/* MIDNIGHT NOTARY INK EXECUTIVE HEADER & SCOREBOARD */}
      <div className="bg-midnight-hero text-[#F7F4EC] py-10 px-4 md:px-8 border-b border-[#C8A45D]/40">
        <div className="max-w-6xl mx-auto">
          
          {/* Sync Status Warning (Only shown if Firestore reports an error) */}
          {syncError && (
            <div className="mb-6 p-4 rounded-lg bg-rose-950/50 border border-rose-400/50 text-rose-100 text-xs flex items-center gap-2">
              <strong>Database Status Warning:</strong> {syncError}
            </div>
          )}

          {/* Portal Header Bar */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 pb-7 border-b border-[#C8A45D]/25 mb-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[#EAD196] text-xs font-semibold uppercase tracking-[0.16em] mb-1.5">
                <Shield className="w-3.5 h-3.5 text-[#C8A45D]" />
                <span>Secure Administrative Area</span>
                {isSynced && (
                  <>
                    <span aria-hidden="true" className="text-[#C8A45D]/50">·</span>
                    <span className="text-[11px] font-mono text-emerald-300">Live Sync Active</span>
                  </>
                )}
              </div>
              <h2 className="heading-gold-foil text-3xl sm:text-4xl font-bold">
                Georgina's Business Portal
              </h2>
              <p className="text-xs sm:text-sm text-[#C6CCD6] mt-1">
                Manage appointments, 24-hour availability, negotiated fees, and client inquiries in real time.
              </p>
            </div>

            {/* Navigation Tabs & Sign Out */}
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-start lg:justify-end">
              <div className="flex bg-[#0D121A] p-1 rounded-lg border border-[#C8A45D]/35 overflow-x-auto max-w-full">
                {[
                  { id: 'bookings', label: 'Appointments', count: bookings.length },
                  { id: 'schedule', label: 'Work Schedule', count: null },
                  { id: 'inquiries', label: 'Inquiries', count: inquiries.length },
                  { id: 'insights', label: 'Insights', count: null },
                  { id: 'settings', label: 'Security', count: null }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id 
                        ? 'bg-[#C8A45D] text-[#11161F] font-bold shadow-sm' 
                        : 'text-[#C6CCD6] hover:text-[#F7F4EC]'
                    }`}
                  >
                    {tab.label}
                    {tab.count !== null && (
                      <span className={`ml-1.5 font-mono tabular-nums text-[11px] ${
                        activeTab === tab.id ? 'text-[#11161F]' : 'text-[#EAD196]'
                      }`}>
                        ({tab.count})
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 rounded-md bg-rose-950/35 border border-rose-400/40 hover:bg-rose-900/50 text-rose-200 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Analytical Scoreboard */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-midnight-gilded p-5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[#C6CCD6] text-[11px] uppercase tracking-wider font-semibold">
                  Booked Revenue
                </span>
                <DollarSign className="w-4 h-4 text-[#C8A45D]" />
              </div>
              <span className="text-2xl md:text-3xl font-mono tabular-nums font-bold text-[#F5E2AC] block">
                ${totalRevenue}.00
              </span>
              <span className="text-[11px] text-[#9BA4B2] mt-1 block">
                Active slots: {confirmedBookings.length + completedBookings.length}
              </span>
            </div>

            <div className="card-midnight-gilded p-5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[#C6CCD6] text-[11px] uppercase tracking-wider font-semibold">
                  Statutory Notary Fees
                </span>
                <Award className="w-4 h-4 text-[#C8A45D]" />
              </div>
              <span className="text-2xl md:text-3xl font-mono tabular-nums font-bold text-[#F7F4EC] block">
                ${notaryFeesTotal}.00
              </span>
              <span className="text-[11px] text-[#EAD196]/80 mt-1 block">
                Florida Chapter 117 rates
              </span>
            </div>

            <div className="card-midnight-gilded p-5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[#C6CCD6] text-[11px] uppercase tracking-wider font-semibold">
                  Mobile Travel Fees
                </span>
                <MapPin className="w-4 h-4 text-[#C8A45D]" />
              </div>
              <span className="text-2xl md:text-3xl font-mono tabular-nums font-bold text-[#F7F4EC] block">
                ${travelFeesTotal}.00
              </span>
              <span className="text-[11px] text-[#9BA4B2] mt-1 block">
                Negotiated & bracketed travel
              </span>
            </div>

            <div className="card-midnight-gilded p-5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[#C6CCD6] text-[11px] uppercase tracking-wider font-semibold">
                  Completion Rate
                </span>
                <UserCheck className="w-4 h-4 text-[#C8A45D]" />
              </div>
              <span className="text-2xl md:text-3xl font-mono tabular-nums font-bold text-[#F5E2AC] block">
                {bookings.length > 0 
                  ? `${Math.round((completedBookings.length / bookings.length) * 100)}%`
                  : '100%'}
              </span>
              <span className="text-[11px] text-[#9BA4B2] mt-1 block">
                Total bookings: {bookings.length}
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* LEGAL VELLUM IVORY PORTAL WORKSPACE */}
      <div className="max-w-6xl mx-auto py-10 px-4 md:px-8">

        {/* Tab 1: APPOINTMENTS LIST */}
        {activeTab === 'bookings' && (
          <div className="space-y-5 animate-fadeIn">
            
            {/* Search and Filters toolbar */}
            <div className="card-notary-gilded p-4 flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#755928]">
                  <Search className="w-4 h-4" />
                </span>
                <input 
                  type="text"
                  placeholder="Search bookings by name, email, street, receipt ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-vellum w-full pl-10 pr-4 py-2 text-sm min-h-[42px]"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto">
                <Filter className="w-4 h-4 text-[#755928] shrink-0" />
                <div className="flex bg-[#FAF8F3] p-1 rounded-lg border border-[#C8A45D]/35 gap-1">
                  {(['all', 'confirmed', 'completed', 'cancelled'] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setStatusFilter(filter)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                        statusFilter === filter
                          ? 'bg-[#11161F] text-[#F5E2AC] shadow-sm'
                          : 'text-[#4A5360] hover:text-[#11161F]'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bookings items list */}
            {filteredBookings.length === 0 ? (
              <div className="card-notary-gilded p-14 text-center space-y-3">
                <p className="text-sm text-[#5C6470] italic">No bookings found matching your active criteria.</p>
                <button
                  type="button"
                  onClick={() => { setSearchTerm(''); setStatusFilter('all'); }}
                  className="btn-gilded-gold px-5 py-2 text-xs uppercase"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredBookings.map((b) => {
                  const srv = NOTARY_SERVICES.find(s => s.id === b.serviceId) || NOTARY_SERVICES[0];
                  
                  return (
                    <div 
                      key={b.id} 
                      className={`card-notary-gilded p-6 transition-all ${
                        b.status === 'cancelled' ? 'opacity-70' : ''
                      }`}
                    >
                      {/* Ticket header info */}
                      <div className="flex justify-between items-start border-b border-[#C8A45D]/25 pb-3.5 mb-4 gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-mono tabular-nums font-bold text-[#755928]">
                            <span>{b.id}</span>
                            <span aria-hidden="true">·</span>
                            <span className={`uppercase tracking-wider ${
                              b.status === 'completed'
                                ? 'text-emerald-700'
                                : b.status === 'cancelled'
                                  ? 'text-rose-700'
                                  : 'text-[#6E521F]'
                            }`}>
                              {b.status}
                            </span>
                          </div>
                          <h4 className="font-display font-bold text-[#11161F] text-lg mt-0.5">
                            {b.clientName}
                          </h4>
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to permanently delete appointment ${b.id} for ${b.clientName}?`)) {
                              onDeleteBooking(b.id);
                            }
                          }}
                          className="p-2 rounded-md bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
                          title="Delete appointment"
                          aria-label={`Delete appointment ${b.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Content Details */}
                      <div className="space-y-2.5 text-xs sm:text-sm text-[#3A424E] mb-5">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 text-[#8E6B2A] shrink-0" />
                          <span>
                            {new Date(b.date + 'T00:00:00').toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} at{' '}
                            <span className="text-[#6E521F] font-mono font-bold">{b.timeSlot}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <MapPin className="w-4 h-4 text-[#8E6B2A] shrink-0" />
                          <span className="truncate" title={b.customAddress}>{b.customAddress}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Phone className="w-4 h-4 text-[#8E6B2A] shrink-0" />
                          <span className="font-mono tabular-nums">{b.clientPhone}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Mail className="w-4 h-4 text-[#8E6B2A] shrink-0" />
                          <span className="truncate">{b.clientEmail}</span>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Clock className="w-4 h-4 text-[#8E6B2A] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-[#11161F]">{srv.name} (x{b.quantity})</span>
                            <p className="text-xs text-[#5C6470] font-mono tabular-nums mt-0.5">
                              Notary: ${b.estimatedNotaryFee} · Travel: ${b.estimatedTravelFee}
                            </p>
                          </div>
                        </div>

                        {b.additionalNotes && (
                          <div className="p-3 bg-[#FAF8F3] rounded-lg text-xs text-[#3A424E] border border-[#C8A45D]/30 mt-2">
                            <span className="text-[#755928] font-bold uppercase tracking-wider mr-1">Client Note:</span>
                            "{b.additionalNotes}"
                          </div>
                        )}
                      </div>

                      {/* Footer Cost and Actions */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-4 border-t border-[#C8A45D]/25">
                        <div className="flex items-center gap-3">
                          <div>
                            <span className="text-[11px] text-[#5C6470] block uppercase tracking-wider font-semibold">
                              Estimated Revenue
                            </span>
                            <span className="font-mono tabular-nums font-bold text-lg text-[#6E521F]">
                              ${b.estimatedTotal}.00
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openFeeEditModal(b)}
                            className="px-3 py-1.5 bg-[#FAF4E6] hover:bg-[#F2E6C8] border border-[#C8A45D]/60 rounded-md text-xs text-[#6E521F] font-semibold transition flex items-center gap-1 cursor-pointer min-h-[36px]"
                            title="Edit / Negotiate Travel Fee"
                          >
                            <DollarSign className="w-3.5 h-3.5" /> Edit Fee
                          </button>
                        </div>

                        {/* Quick action triggers */}
                        <div className="flex gap-2 self-end sm:self-auto">
                          {b.status === 'confirmed' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onStatusChange(b.id, 'completed')}
                                className="px-3 py-1.5 rounded-md bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition flex items-center gap-1 border border-emerald-300 cursor-pointer min-h-[36px]"
                                title="Mark notarization completed"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Done
                              </button>
                              <button
                                type="button"
                                onClick={() => onStatusChange(b.id, 'cancelled')}
                                className="px-3 py-1.5 rounded-md bg-rose-50 text-rose-800 hover:bg-rose-100 text-xs font-semibold transition flex items-center gap-1 border border-rose-300 cursor-pointer min-h-[36px]"
                                title="Cancel appointment"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Cancel
                              </button>
                            </>
                          )}
                          {b.status === 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => onDeleteBooking(b.id)}
                              className="px-3 py-1.5 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300 text-xs font-semibold transition cursor-pointer min-h-[36px]"
                            >
                              Archive
                            </button>
                          )}
                          {b.status === 'completed' && (
                            <span className="text-xs text-emerald-700 flex items-center gap-1 font-semibold">
                              <CheckCircle className="w-3.5 h-3.5" /> Completed
                            </span>
                          )}
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}

        {/* Tab 2: WORK SCHEDULE */}
        {activeTab === 'schedule' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="card-notary-gilded p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#C8A45D]/25 mb-6">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#11161F] flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-[#8E6B2A]" />
                    24-Hour Availability & Inquiry Router
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A5360] mt-1">
                    Set each hour to <strong className="text-emerald-800">Home</strong> (instant booking during typical hours), <strong className="text-[#755928]">Away</strong> (inquiry only), or <strong className="text-rose-800">Block</strong> (unavailable).
                  </p>
                </div>
                
                {/* Bulk Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...schedule };
                      ALL_TIME_SLOTS.forEach(slot => {
                        updated[selectedScheduleDay][slot] = 'home';
                      });
                      onScheduleChange(updated);
                    }}
                    className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    All At Home
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...schedule };
                      ALL_TIME_SLOTS.forEach(slot => {
                        updated[selectedScheduleDay][slot] = 'away';
                      });
                      onScheduleChange(updated);
                    }}
                    className="px-3.5 py-2 bg-[#FAF4E6] hover:bg-[#F2E6C8] border border-[#C8A45D]/60 text-[#6E521F] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    All Away
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...schedule };
                      DAYS_OF_WEEK.forEach(day => {
                        updated[day] = {};
                        ALL_TIME_SLOTS.forEach(slot => {
                          updated[day][slot] = isTypicalWorkingHour(day, slot) ? 'home' : 'away';
                        });
                      });
                      onScheduleChange(updated);
                    }}
                    className="px-3.5 py-2 bg-[#11161F] hover:bg-[#1E2738] text-[#F5E2AC] border border-[#C8A45D]/40 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Reset Week
                  </button>
                </div>
              </div>

              {/* Day of Week Selector Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 mb-6">
                {DAYS_OF_WEEK.map((day) => {
                  const isSelected = selectedScheduleDay === day;
                  const homeSlotsCount = Object.values(schedule[day] || {}).filter(status => status === 'home').length;
                  const blockedSlotsCount = Object.values(schedule[day] || {}).filter(status => status === 'unavailable').length;
                  const awaySlotsCount = ALL_TIME_SLOTS.length - homeSlotsCount - blockedSlotsCount;
                  
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedScheduleDay(day)}
                      className={`p-3 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[64px] ${
                        isSelected 
                          ? 'bg-[#11161F] border-[#C8A45D] text-[#F5E2AC] shadow-sm' 
                          : 'bg-[#FAF8F3] border-[#D8CEB8] text-[#3A424E] hover:border-[#A8833E]'
                      }`}
                    >
                      <span className="text-xs font-display font-bold">{day}</span>
                      <span className={`text-[10px] mt-1 font-mono tabular-nums ${isSelected ? 'text-[#CFD5DF]' : 'text-[#5C6470]'}`}>
                        H:{homeSlotsCount} · A:{awaySlotsCount} · B:{blockedSlotsCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Slot Grid for selected Day */}
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#C8A45D]/20">
                  <h4 className="font-display font-bold text-sm text-[#11161F] flex items-center gap-2">
                    <span>Manage 24-Hour Slots for {selectedScheduleDay}</span>
                    <span className="text-xs font-sans font-normal text-[#5C6470]">
                      ({selectedScheduleDay === 'Saturday' || selectedScheduleDay === 'Sunday' ? 'Weekend' : 'Weekday'})
                    </span>
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ALL_TIME_SLOTS.map((slot) => {
                    const currentStatus = (schedule[selectedScheduleDay] && schedule[selectedScheduleDay][slot]) || 'home';
                    const isTypical = isTypicalWorkingHour(selectedScheduleDay, slot);
                    
                    return (
                      <div 
                        key={slot}
                        className={`p-3.5 rounded-lg border transition-all flex items-center justify-between gap-2 ${
                          currentStatus === 'home'
                            ? 'bg-emerald-50/60 border-emerald-300/80'
                            : currentStatus === 'away'
                              ? 'bg-[#FAF4E6] border-[#C8A45D]/50'
                              : 'bg-rose-50/70 border-rose-300/80'
                        }`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Clock className={`w-3.5 h-3.5 shrink-0 ${
                              currentStatus === 'home' ? 'text-emerald-700' :
                              currentStatus === 'away' ? 'text-[#755928]' : 'text-rose-700'
                            }`} />
                            <span className="font-mono tabular-nums font-bold text-xs text-[#11161F]">{slot}</span>
                          </div>
                          <span className="text-[10px] text-[#5C6470] font-medium block truncate">
                            {isTypical ? 'Typical Hours' : 'After-Hours'}
                          </span>
                        </div>

                        {/* Interactive Status Segmented Button Group */}
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex bg-white p-0.5 rounded-md border border-[#D8CEB8] text-[10px] font-semibold">
                            <button
                              type="button"
                              onClick={() => {
                                const updated = { ...schedule };
                                if (!updated[selectedScheduleDay]) updated[selectedScheduleDay] = {};
                                updated[selectedScheduleDay][slot] = 'home';
                                onScheduleChange(updated);
                              }}
                              className={`px-2 py-1 rounded transition-all cursor-pointer ${
                                currentStatus === 'home'
                                  ? 'bg-emerald-700 text-white font-bold'
                                  : 'text-[#4A5360] hover:text-[#11161F]'
                              }`}
                            >
                              Home
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = { ...schedule };
                                if (!updated[selectedScheduleDay]) updated[selectedScheduleDay] = {};
                                updated[selectedScheduleDay][slot] = 'away';
                                onScheduleChange(updated);
                              }}
                              className={`px-2 py-1 rounded transition-all cursor-pointer ${
                                currentStatus === 'away'
                                  ? 'bg-[#8E6B2A] text-white font-bold'
                                  : 'text-[#4A5360] hover:text-[#11161F]'
                              }`}
                            >
                              Away
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = { ...schedule };
                                if (!updated[selectedScheduleDay]) updated[selectedScheduleDay] = {};
                                updated[selectedScheduleDay][slot] = 'unavailable';
                                onScheduleChange(updated);
                              }}
                              className={`px-2 py-1 rounded transition-all cursor-pointer ${
                                currentStatus === 'unavailable'
                                  ? 'bg-rose-700 text-white font-bold'
                                  : 'text-[#4A5360] hover:text-[#11161F]'
                              }`}
                            >
                              Block
                            </button>
                          </div>
                          
                          <span className="text-[10px] font-mono text-[#4A5360]">
                            {currentStatus === 'home' && isTypical
                              ? 'Instant Book'
                              : currentStatus === 'unavailable'
                                ? 'Blocked'
                                : 'Inquiry Only'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Tab 3: CONTACT INQUIRIES LOG */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4 animate-fadeIn">
            {inquiries.length === 0 ? (
              <div className="card-notary-gilded p-14 text-center text-sm text-[#5C6470] italic">
                No direct contact inquiries have been received yet.
              </div>
            ) : (
              <div className="space-y-4">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="card-notary-gilded p-6">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-3 border-b border-[#C8A45D]/25 pb-3.5 mb-3.5">
                      <div>
                        <h4 className="font-display font-bold text-[#11161F] text-lg">{inq.name}</h4>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A5360] mt-1">
                          <a href={`mailto:${inq.email}`} className="flex items-center gap-1.5 hover:text-[#755928] transition-colors">
                            <Mail className="w-3.5 h-3.5 text-[#8E6B2A]" /> {inq.email}
                          </a>
                          <a href={`tel:${inq.phone}`} className="flex items-center gap-1.5 hover:text-[#755928] transition-colors font-mono tabular-nums">
                            <Phone className="w-3.5 h-3.5 text-[#8E6B2A]" /> {inq.phone}
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                        <span className="text-xs font-mono tabular-nums text-[#5C6470]">
                          {new Date(inq.createdAt).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to permanently delete this inquiry from ${inq.name}?`)) {
                              onDeleteInquiry(inq.id);
                            }
                          }}
                          className="p-2 rounded-md bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                          title="Delete inquiry"
                          aria-label={`Delete inquiry from ${inq.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-[#FAF8F3] rounded-lg border border-[#C8A45D]/30 text-sm text-[#1E242B] italic mb-4 leading-relaxed">
                      "{inq.message}"
                    </div>

                    <div className="flex justify-end pt-2 border-t border-[#C8A45D]/20">
                      <button
                        type="button"
                        onClick={() => openConvertModal(inq)}
                        className="btn-gilded-gold px-4 py-2.5 text-xs uppercase flex items-center gap-2 min-h-[42px]"
                      >
                        Convert to Booking (Owner Override)
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: INSIGHTS & STATS */}
        {activeTab === 'insights' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
            
            {/* Service Popularity breakdown */}
            <div className="card-notary-gilded p-6 sm:p-7">
              <h3 className="font-display text-lg font-bold text-[#11161F] mb-5 flex items-center gap-2">
                <Award className="w-5 h-5 text-[#8E6B2A]" />
                Popular Notary Acts
              </h3>
              
              <div className="space-y-4 text-xs">
                {NOTARY_SERVICES.map((srv) => {
                  const count = getServiceCount(srv.id);
                  const totalCount = bookings.length;
                  const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                  
                  return (
                    <div key={srv.id} className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-[#1E242B]">{srv.name}</span>
                        <span className="font-mono tabular-nums text-[#6E521F] font-bold">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#EFEADF] rounded-full overflow-hidden border border-[#C8A45D]/30">
                        <div 
                          className="h-full bg-gradient-to-r from-[#A8833E] via-[#C8A45D] to-[#EAD196] rounded-full transition-all duration-700" 
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* General tips for Georgina */}
            <div className="card-notary-gilded p-6 sm:p-7 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#11161F] flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#8E6B2A]" />
                Georgina's Business Notes
              </h3>
              
              <div className="space-y-3.5 text-xs text-[#3A424E] leading-relaxed">
                <div className="p-4 bg-[#FAF8F3] rounded-lg border border-[#C8A45D]/30">
                  <span className="font-display font-bold text-[#6E521F] block mb-1">
                    Travel Bracket Optimization
                  </span>
                  <p className="text-xs text-[#4A5360]">
                    Keep travel bags stocked with seals, blank Florida acknowledgment certificates, and jurat sheets for rapid mobile dispatch across the 11–30 mile radius.
                  </p>
                </div>
                
                <div className="p-4 bg-[#FAF8F3] rounded-lg border border-[#C8A45D]/30">
                  <span className="font-display font-bold text-[#6E521F] block mb-1">
                    Negotiated Travel Fee Records
                  </span>
                  <p className="text-xs text-[#4A5360]">
                    Use the Edit Fee control on any confirmed appointment card to update agreed-upon mobile travel fees so revenue totals remain accurate.
                  </p>
                </div>

                <div className="p-4 bg-[#FAF8F3] rounded-lg border border-[#C8A45D]/30">
                  <span className="font-display font-bold text-[#6E521F] block mb-1">
                    Statute Compliance Reminder
                  </span>
                  <p className="text-xs text-[#4A5360]">
                    Keep your official notary journal current alongside this live-synced administrative portal for Chapter 117 audit readiness.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Tab 5: OWNER SECURITY SETTINGS */}
        {activeTab === 'settings' && (
          <div className="max-w-md mx-auto card-notary-gilded p-7 sm:p-8 space-y-6 animate-fadeIn">
            <div>
              <h3 className="font-display text-xl font-bold text-[#11161F] mb-1 flex items-center gap-2">
                <Key className="w-5 h-5 text-[#8E6B2A]" />
                Owner Account Security Settings
              </h3>
              <p className="text-xs sm:text-sm text-[#4A5360]">
                Update the login username and password required to access your administrative portal.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-[#1E242B] font-semibold uppercase tracking-wider block">
                  Portal Username
                </label>
                <input
                  type="text"
                  placeholder="Username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="input-vellum w-full py-2.5 px-3.5 text-sm font-mono min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#1E242B] font-semibold uppercase tracking-wider block">
                  Portal Password
                </label>
                <input
                  type="text"
                  placeholder="Password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="input-vellum w-full py-2.5 px-3.5 text-sm font-mono min-h-[44px]"
                />
              </div>

              {settingsMsg && (
                <div className={`p-3 rounded-lg text-xs font-medium border ${
                  settingsMsg.type === 'success' 
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900' 
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}>
                  {settingsMsg.text}
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveCredentials}
                className="btn-gilded-gold w-full py-3 text-xs uppercase min-h-[46px]"
              >
                Save New Credentials
              </button>
            </div>
          </div>
        )}

      </div>

      {/* MODAL 1: EDIT / NEGOTIATE TRAVEL FEE */}
      {editingFeeBooking && (
        <div className="fixed inset-0 z-50 bg-[#0A0D14]/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="card-notary-gilded max-w-md w-full p-6 sm:p-7 space-y-5">
            <div className="flex justify-between items-start border-b border-[#C8A45D]/25 pb-3.5">
              <div>
                <h3 className="font-display font-bold text-[#11161F] text-lg">
                  Edit / Negotiate Fee
                </h3>
                <p className="text-xs text-[#5C6470] mt-0.5">
                  Appointment {editingFeeBooking.id} · {editingFeeBooking.clientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingFeeBooking(null)}
                className="text-[#5C6470] hover:text-[#11161F] p-1.5 cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[#1E242B] font-semibold uppercase tracking-wider block">
                  Notary Fee ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={editNotaryFee}
                  onChange={(e) => setEditNotaryFee(Number(e.target.value) || 0)}
                  className="input-vellum w-full py-2.5 px-3.5 text-sm font-mono tabular-nums min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[#1E242B] font-semibold uppercase tracking-wider block">
                  Negotiated Travel Fee ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={editTravelFee}
                  onChange={(e) => setEditTravelFee(Number(e.target.value) || 0)}
                  className="input-vellum w-full py-2.5 px-3.5 text-sm font-mono tabular-nums min-h-[44px]"
                />
                <p className="text-[11px] text-[#5C6470]">
                  Travel fees are negotiated and agreed upon in advance with the client.
                </p>
              </div>

              <div className="p-3.5 bg-[#11161F] text-[#F7F4EC] rounded-lg border border-[#C8A45D]/40 flex justify-between items-center">
                <span className="text-[#CFD5DF] font-medium">New Total Fee:</span>
                <span className="font-mono tabular-nums font-bold text-lg text-[#F5E2AC]">
                  ${editNotaryFee + editTravelFee}.00
                </span>
              </div>
            </div>

            <div className="flex gap-2.5 justify-end pt-3 border-t border-[#C8A45D]/25">
              <button
                type="button"
                onClick={() => setEditingFeeBooking(null)}
                className="px-4 py-2.5 rounded-md bg-white border border-[#D8CEB8] text-[#3A424E] hover:bg-[#FAF8F3] text-xs font-semibold transition cursor-pointer min-h-[40px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveFeeEdit}
                className="btn-gilded-gold px-5 py-2.5 text-xs uppercase min-h-[40px]"
              >
                Save Fee
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CONVERT INQUIRY TO BOOKING (OWNER OVERRIDE) */}
      {convertingInquiry && (
        <div className="fixed inset-0 z-50 bg-[#0A0D14]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="card-notary-gilded max-w-lg w-full p-6 sm:p-7 my-8 space-y-4">
            <div className="flex justify-between items-start border-b border-[#C8A45D]/25 pb-3.5">
              <div>
                <h3 className="font-display font-bold text-[#11161F] text-lg">
                  Convert Inquiry to Booking
                </h3>
                <p className="text-xs text-[#5C6470] mt-0.5">
                  Owner override: approve any time, date, & custom travel fee.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConvertingInquiry(null)}
                className="text-[#5C6470] hover:text-[#11161F] p-1.5 cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Client Name</label>
                  <input
                    type="text"
                    value={convName}
                    onChange={(e) => setConvName(e.target.value)}
                    className="input-vellum w-full p-2.5 text-sm min-h-[42px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Client Phone</label>
                  <input
                    type="text"
                    value={convPhone}
                    onChange={(e) => setConvPhone(e.target.value)}
                    className="input-vellum w-full p-2.5 text-sm font-mono min-h-[42px]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[#1E242B] font-semibold">Client Email</label>
                <input
                  type="email"
                  value={convEmail}
                  onChange={(e) => setConvEmail(e.target.value)}
                  className="input-vellum w-full p-2.5 text-sm min-h-[42px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Notary Act</label>
                  <select
                    value={convServiceId}
                    onChange={(e) => setConvServiceId(e.target.value)}
                    className="input-vellum w-full p-2.5 text-sm min-h-[42px]"
                  >
                    {NOTARY_SERVICES.map(s => (
                      <option key={s.id} value={s.id}>{s.name} (${s.fee})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Quantity / Seals</label>
                  <input
                    type="number"
                    min="1"
                    value={convQuantity}
                    onChange={(e) => setConvQuantity(Number(e.target.value) || 1)}
                    className="input-vellum w-full p-2.5 text-sm font-mono tabular-nums min-h-[42px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Date (Owner Override)</label>
                  <input
                    type="date"
                    value={convDate}
                    onChange={(e) => setConvDate(e.target.value)}
                    className="input-vellum w-full p-2.5 text-sm font-mono min-h-[42px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Time Slot (Owner Override)</label>
                  <input
                    type="text"
                    placeholder="e.g. 2:00 PM"
                    value={convTimeSlot}
                    onChange={(e) => setConvTimeSlot(e.target.value)}
                    className="input-vellum w-full p-2.5 text-sm font-mono min-h-[42px]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[#1E242B] font-semibold">Signing Location / Address</label>
                <input
                  type="text"
                  placeholder="Full street address"
                  value={convAddress}
                  onChange={(e) => setConvAddress(e.target.value)}
                  className="input-vellum w-full p-2.5 text-sm min-h-[42px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Notary Fee ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={convNotaryFee}
                    onChange={(e) => setConvNotaryFee(Number(e.target.value) || 0)}
                    className="input-vellum w-full p-2.5 text-sm font-mono tabular-nums min-h-[42px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[#1E242B] font-semibold">Agreed Travel Fee ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={convTravelFee}
                    onChange={(e) => setConvTravelFee(Number(e.target.value) || 0)}
                    className="input-vellum w-full p-2.5 text-sm font-mono tabular-nums min-h-[42px]"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-[#11161F] text-[#F7F4EC] rounded-lg border border-[#C8A45D]/40 flex justify-between items-center">
                <span className="text-[#CFD5DF] font-medium">Confirmed Total Revenue:</span>
                <span className="font-mono tabular-nums font-bold text-lg text-[#F5E2AC]">
                  ${convNotaryFee + convTravelFee}.00
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[#1E242B] font-semibold">Notes / Client Request</label>
                <textarea
                  rows={2}
                  value={convNotes}
                  onChange={(e) => setConvNotes(e.target.value)}
                  className="input-vellum w-full p-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex gap-2.5 justify-end pt-3 border-t border-[#C8A45D]/25">
              <button
                type="button"
                onClick={() => setConvertingInquiry(null)}
                className="px-4 py-2.5 rounded-md bg-white border border-[#D8CEB8] text-[#3A424E] hover:bg-[#FAF8F3] text-xs font-semibold transition cursor-pointer min-h-[42px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmConvertInquiry}
                className="btn-gilded-gold px-5 py-2.5 text-xs uppercase flex items-center gap-1.5 min-h-[42px]"
              >
                Confirm & Create Booking
              </button>
            </div>
          </div>
        </div>
      )}

    </section>
  );
}
