import { useState, type FormEvent } from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useLocationContext } from '../context/locationContextStore';

export function ContactPage() {
  const { selectedCity } = useLocationContext();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Vehicle Rental Enquiry');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (import.meta.env.PROD) {
      setError('Online enquiries are unavailable. Please use the phone or WhatsApp link.');
      return;
    }
    setError(null);

    if (!name.trim() || !phone.trim() || !message.trim()) {
      setError('Please enter your name, phone number, and message.');
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    setIsSubmitting(false);
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
      <Navbar activeSection="contact" />

      <main className="flex-1">
        <section className="bg-surface-low border-b border-outline-variant py-8 lg:py-11">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-label-sm mb-3"
                data-design-text-token="label-sm"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  support_agent
                </span>
                Moveon Support · {selectedCity} &amp; Pan-India
              </span>
              <h1
                className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface"
                data-design-text-token="display-lg"
              >
                Contact Moveon Motors
              </h1>
              <p className="text-body-lg text-on-surface-variant mt-2.5" data-design-text-token="body-lg">
                Reach out for food truck rentals, custom vehicle manufacturing, owner listings, or event fleet deployments.
              </p>
            </div>
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Direct Channels */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-surface-low rounded-xl border border-outline-variant p-4 sm:p-5 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                Direct Support Channels
              </h2>

              <div className="flex items-start gap-3.5">
                <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">
                  location_on
                </span>
                <div>
                  <p className="font-title text-title-md text-on-surface">Chennai Operations Hub</p>
                  <p className="text-body-md text-on-surface-variant">
                    Industrial Fabrication &amp; Rental Yard, Guindy – OMR Corridor, Chennai, Tamil Nadu
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">
                  call
                </span>
                <div>
                  <p className="font-title text-title-md text-on-surface">Phone &amp; Fleet Desk</p>
                  <p className="text-body-md text-on-surface-variant">+91 98400 12345 (Mon–Sat, 9 AM – 7 PM)</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">
                  mail
                </span>
                <div>
                  <p className="font-title text-title-md text-on-surface">Email Support</p>
                  <p className="text-body-md text-on-surface-variant">hello@moveonmotors.in</p>
                </div>
              </div>

              <a
                href="https://wa.me/919840012345"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors self-start"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chat
                </span>
                <span data-design-text-token="label-lg">Chat on WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Enquiry Form */}
          <div className="lg:col-span-7 bg-surface rounded-xl border border-outline-variant shadow-sm p-4 sm:p-5">
            <h2 className="font-headline text-headline-md text-on-surface mb-1.5" data-design-text-token="headline-md">
              Send an Enquiry
            </h2>
            <p className="text-body-md text-on-surface-variant mb-4" data-design-text-token="body-md">
              Share your target city ({selectedCity}), launch dates, or custom fabrication requirements.
            </p>

            <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" noValidate>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Your Name *</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Karthik Subramanian"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Phone Number *</span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98400 12345"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Email Address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@brand.in"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Enquiry Type</span>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option>Vehicle Rental Enquiry</option>
                  <option>Custom Build &amp; Fabrication (Moveon Builds)</option>
                  <option>List My Vehicle as Owner</option>
                  <option>Event Fleet Booking</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-label-lg text-on-surface">Requirement Details *</span>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Tell us about your menu, target dates, or vehicle specs in ${selectedCity}...`}
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>

              {error && (
                <div role="alert" className="sm:col-span-2 p-3.5 rounded-lg bg-error-container text-on-error-container text-body-md">
                  {error}
                </div>
              )}

              <div className="sm:col-span-2 pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors"
                >
                  {isSubmitting ? 'Recording Enquiry…' : 'Submit Enquiry'}
                </button>
              </div>
            </form>

            {submitted && (
              <div
                role="status"
                className="mt-4 p-4 rounded-xl bg-success-container text-on-success-container flex items-center gap-3"
              >
                <span className="material-symbols-outlined shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span className="text-body-md">
                  Enquiry recorded in preview mode for <strong>{selectedCity}</strong>. Backend CRM dispatch will be connected in the API integration phase.
                </span>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer variant="compact" />
    </div>
  );
}
