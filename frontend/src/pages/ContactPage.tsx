import { useState } from 'react';
import { useDirectory } from '../services/directory';
import { choices } from '../../../shared/enquiries';
import { EnquiryForm } from '../components/EnquiryForm';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useLocationContext } from '../context/locationContextStore';

export function ContactPage() {
  const dir = useDirectory();
  const { selectedCity } = useLocationContext();
  const [contactCity, setContactCity] = useState('');
  const activeManaged = (dir?.cities || []).filter((c) => c.active).map((c) => c.name);
  const chennaiDisabled = dir?.cities.some((c) => c.name.toLowerCase() === 'chennai' && !c.active);
  const managedCities = activeManaged.length
    ? chennaiDisabled || activeManaged.some((c) => c.toLowerCase() === 'chennai')
      ? activeManaged
      : ['Chennai', ...activeManaged]
    : ['Chennai'];
  const cityOptions = [...managedCities, 'Other / not listed'];
  const currentCity = cityOptions.includes(contactCity)
    ? contactCity
    : managedCities.includes(selectedCity)
      ? selectedCity
      : managedCities[0];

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
                Reach out for food truck rentals, custom vehicle manufacturing, owner listings, or event fleet
                deployments.
              </p>
            </div>
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-5 bg-surface-low p-6 rounded-xl">
            <h2 className="font-headline text-headline-md">How can we help?</h2>
            <p className="mt-3">
              Choose a topic and include your preferred dates, city and vehicle requirements. For an existing
              request, include your reference number. Keep private documents and edit links out of your
              message.
            </p>
            {dir?.content.Contact && <p className="my-3 whitespace-pre-wrap">{dir.content.Contact.text}</p>}
            {Object.values(dir?.contact || {}).map((v, i) => (
              <p key={i}>{v}</p>
            ))}
            {dir?.content.FAQ && (
              <>
                <h2 className="mt-4 font-headline">FAQ</h2>
                <p className="whitespace-pre-wrap">{dir.content.FAQ.text}</p>
              </>
            )}
          </aside>
          {/* Enquiry Form */}
          <div className="lg:col-span-7 bg-surface rounded-xl border border-outline-variant shadow-sm p-4 sm:p-5">
            <h2
              className="font-headline text-headline-md text-on-surface mb-1.5"
              data-design-text-token="headline-md"
            >
              Send an Enquiry
            </h2>
            <p className="text-body-md text-on-surface-variant mb-4" data-design-text-token="body-md">
              Share your target city ({selectedCity}), launch dates, or custom fabrication requirements.
            </p>

            <EnquiryForm
              source="contact"
              label="Submit Enquiry"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Your Name *</span>
                <input
                  type="text"
                  required
                  name="name"
                  placeholder="e.g. Karthik Subramanian"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Phone Number *</span>
                <input
                  type="tel"
                  required
                  name="phone"
                  placeholder="Mobile number"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Email Address</span>
                <input
                  type="email"
                  name="email"
                  placeholder="founder@brand.in"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">City / Location *</span>
                <select
                  name="city"
                  required
                  value={currentCity}
                  onChange={(e) => setContactCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {cityOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg text-on-surface">Enquiry Type</span>
                <select
                  name="topic"
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {choices.topic.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-label-lg text-on-surface">Requirement Details *</span>
                <textarea
                  rows={4}
                  required
                  name="message"
                  placeholder={
                    currentCity === 'Other / not listed'
                      ? 'Please write your city name along with your menu, target dates, or vehicle requirements...'
                      : `Tell us about your menu, target dates, or vehicle specs in ${currentCity}...`
                  }
                  className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </EnquiryForm>
          </div>
        </section>
      </main>

      <Footer variant="compact" />
    </div>
  );
}
