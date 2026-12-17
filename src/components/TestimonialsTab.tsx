import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin, MessageSquarePlus, Star } from 'lucide-react';
import { siteConfig, type ClientReview } from '../config/siteConfig';

export interface ReviewDraftInput {
  name: string;
  city: string;
  serviceType: string;
  rating: number;
  comment: string;
}

interface TestimonialsSectionProps {
  reviews: ClientReview[];
  onSubmitReview: (input: ReviewDraftInput) => Promise<void>;
  compact?: boolean;
  onViewAllReviews?: () => void;
  onBookNow?: () => void;
}

const SERVICE_REVIEW_OPTIONS = [
  'Acknowledgment / General Notarization',
  'Jurat / Sworn Affidavit',
  'Hospital or Nursing Home Signing',
  'Real Estate / Power of Attorney',
  'Solemnizing a Marriage',
  'Certified Copy / Oath',
];

export function TestimonialsSection({
  reviews,
  onSubmitReview,
  compact = false,
  onViewAllReviews,
  onBookNow,
}: TestimonialsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [serviceType, setServiceType] = useState(SERVICE_REVIEW_OPTIONS[0]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const displayedReviews = compact ? reviews.slice(0, 3) : reviews;
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !comment.trim()) return;
    setSubmitting(true);
    try {
      await onSubmitReview({
        name: name.trim(),
        city: city.trim() || 'Central Florida',
        serviceType,
        rating,
        comment: comment.trim(),
      });
      setName('');
      setCity('');
      setComment('');
      setRating(5);
      setSubmittedNotice(true);
      setShowForm(false);
      setTimeout(() => setSubmittedNotice(false), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="font-condensed text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-primary">
            Verified Central Florida Client Reviews
          </p>
          <h2 className="font-slab text-2xl sm:text-3xl font-black heading-embossed-navy mt-1">
            Trusted Across Central Florida
          </h2>
          <p className="text-sm text-text-secondary mt-1.5 max-w-2xl">
            Real feedback from families, homebuyers, healthcare coordinators, and businesses served
            by {siteConfig.brand.leadNotaryName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border-theme text-xs font-bold text-text-primary shadow-sm">
            <Star className="w-4 h-4 fill-primary text-primary" aria-hidden="true" />
            <span className="font-mono tabular-nums">{averageRating} / 5.0</span>
            <span className="text-text-secondary font-medium">
              ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="btn-enamel-navy inline-flex items-center gap-2 text-xs uppercase px-4 py-2.5 rounded-xl"
          >
            <MessageSquarePlus className="w-4 h-4 text-primary-light" aria-hidden="true" />
            <span>{showForm ? 'Close Form' : 'Leave a Review'}</span>
          </button>

          {compact && onViewAllReviews && (
            <button
              type="button"
              onClick={onViewAllReviews}
              className="inline-flex items-center gap-1 text-sm font-extrabold text-primary hover:text-primary-hover cursor-pointer"
            >
              <span>All Reviews</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {submittedNotice && (
        <div className="mb-6 rounded-xl bg-success-surface border border-success-border px-4 py-3 text-sm font-semibold text-success flex items-center gap-2.5 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Thank you! Your review has been published to NotarEez Signing Services.</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="card-chrome-enamel p-6 sm:p-7 mb-8 space-y-4 animate-fadeIn"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-theme">
            <div>
              <h3 className="font-slab text-lg font-bold text-text-primary">
                Share Your Signing Experience
              </h3>
              <p className="text-xs text-text-secondary">
                No external account required — your review appears live right away.
              </p>
            </div>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star === 1 ? '' : 's'}`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-5 h-5 transition-colors ${
                      star <= rating
                        ? 'fill-primary text-primary'
                        : 'text-border-strong/50 hover:text-primary'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-primary mb-1.5">
                Your Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Sarah K."
                className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-primary mb-1.5">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Orlando, Kissimmee, Eagle Lake"
                className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-primary mb-1.5">
                Service Type
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
              >
                {SERVICE_REVIEW_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-primary mb-1.5">
              Your Review *
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others about your mobile notarization experience with Georgina..."
              className="input-vellum w-full p-3.5 text-sm resize-none"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl border border-border-strong text-xs font-bold text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-enamel-red px-6 py-2.5 text-xs uppercase rounded-xl"
            >
              {submitting ? 'Publishing...' : 'Publish Review'}
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {displayedReviews.map((review) => (
          <article
            key={review.id}
            className="card-chrome-enamel p-6 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`w-4 h-4 ${
                        idx < review.rating
                          ? 'fill-primary text-primary'
                          : 'text-border-strong/40'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                  {review.verified ? 'Verified Client' : 'Client Review'}
                </span>
              </div>

              <p className="text-sm text-text-primary leading-relaxed">
                “{review.comment}”
              </p>
            </div>

            <div className="pt-4 border-t border-border-theme/70 space-y-1">
              <p className="font-slab text-sm font-bold text-text-primary">{review.name}</p>
              <p className="text-xs text-text-secondary flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>{review.city}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{review.serviceType}</span>
              </p>
            </div>
          </article>
        ))}
      </div>

      {!compact && onBookNow && (
        <div className="mt-10 card-navy-enamel p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div>
            <p className="font-editorial italic text-xl text-primary-light">
              “{siteConfig.brand.signatureQuote}”
            </p>
            <p className="text-xs sm:text-sm text-chrome-light mt-1">
              Ready to schedule a stress-free mobile notarization at your home, office, or care
              facility?
            </p>
          </div>
          <button
            type="button"
            onClick={onBookNow}
            className="btn-enamel-red px-6 py-3.5 text-xs sm:text-sm uppercase rounded-xl whitespace-nowrap shrink-0"
          >
            Book Online Now
          </button>
        </div>
      )}
    </div>
  );
}

interface TestimonialsTabProps {
  reviews: ClientReview[];
  onSubmitReview: (input: ReviewDraftInput) => Promise<void>;
  onBookNow: () => void;
}

export function TestimonialsTab({ reviews, onSubmitReview, onBookNow }: TestimonialsTabProps) {
  return (
    <section
      aria-label="Client Testimonials"
      className="tab-panel-active py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
    >
      <TestimonialsSection
        reviews={reviews}
        onSubmitReview={onSubmitReview}
        onBookNow={onBookNow}
      />
    </section>
  );
}

export default TestimonialsTab;
