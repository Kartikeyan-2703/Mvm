import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

const STEP_TITLES = [
  'Owner Information',
  'Vehicle Information',
  'Equipment',
  'Rental Pricing',
  'Availability',
  'Photos and Documents',
];

export function ListVehiclePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [photoCount, setPhotoCount] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const pct = Math.round((currentStep / 6) * 100);
  const barWidth = currentStep === 1 ? '16.66%' : `${pct}%`;

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    setPhotoCount(e.target.files ? e.target.files.length : 0);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface-low text-on-surface font-body antialiased">
      <Navbar activeSection="list" />

      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-11">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Benefits Column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <span
              className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-accent-container text-on-accent-container text-label-sm"
              data-design-text-token="label-sm"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                payments
              </span>
              Partner with Moveon
            </span>
            <h1
              className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance"
              data-design-text-token="headline-lg"
            >
              Turn Your Idle Vehicle Into Income.
            </h1>
            <p className="text-body-lg text-on-surface-variant text-pretty" data-design-text-token="body-lg">
              List your food truck, cart or trailer on Moveon and connect with people looking to rent.
            </p>

            <div className="bg-surface rounded-xl border border-outline-variant p-4 sm:p-5 flex flex-col gap-3.5">
              <h2 className="font-title text-title-lg text-on-surface" data-design-text-token="title-lg">
                Why owners list on Moveon
              </h2>
              <ul className="flex flex-col gap-3">
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Additional rental income from unused vehicles
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Access to verified potential customers &amp; event planners
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Flexible availability &amp; custom minimum durations
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Moveon-assisted enquiries, agreements &amp; payouts
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                    Verified marketplace with admin inspection
                  </span>
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-primary-container text-on-primary-container flex items-start gap-3">
              <span className="material-symbols-outlined shrink-0" aria-hidden="true">
                verified_user
              </span>
              <p className="text-body-md" data-design-text-token="body-md">
                <strong>Admin Verification Notice:</strong> All submitted listings require Moveon admin verification of ownership and
                equipment before publication.
              </p>
            </div>
          </div>

          {/* Right 6-Step Wizard Card */}
          <div className="lg:col-span-7 bg-surface rounded-xl border border-outline-variant shadow-sm p-4 sm:p-5">
            {!submitted ? (
              <>
                {/* Progress Indicator */}
                <div id="wizard-progress" className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span id="step-label" className="text-label-lg text-primary" data-design-text-token="label-lg">
                      Step {currentStep} of 6 · {STEP_TITLES[currentStep - 1]}
                    </span>
                    <span id="step-percent" className="text-label-sm text-on-surface-variant tabular-nums" data-design-text-token="label-sm">
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      id="progress-bar"
                      className="h-full bg-primary transition-all duration-surface-enter"
                      style={{ width: barWidth }}
                    />
                  </div>
                </div>

                <form id="owner-wizard-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
                  {/* Step 1: Owner Information */}
                  <div className={`wizard-step flex flex-col gap-3.5 ${currentStep !== 1 ? 'hidden' : ''}`} data-step="1">
                    <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                      Owner Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <label className="flex flex-col gap-1.5 sm:col-span-2">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Full Name *
                        </span>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Karthik Sundaram"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Mobile Number *
                        </span>
                        <input
                          type="tel"
                          required
                          placeholder="+91 98400 12345"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          WhatsApp Number *
                        </span>
                        <input
                          type="tel"
                          required
                          placeholder="+91 98400 12345"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5 sm:col-span-2">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Email Address *
                        </span>
                        <input
                          type="email"
                          required
                          placeholder="owner@example.com"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Step 2: Vehicle Information */}
                  <div className={`wizard-step flex flex-col gap-3.5 ${currentStep !== 2 ? 'hidden' : ''}`} data-step="2">
                    <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                      Vehicle Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <label className="flex flex-col gap-1.5 sm:col-span-2">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Vehicle Title *
                        </span>
                        <input
                          type="text"
                          placeholder="e.g. Urban Pro Food Truck"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Vehicle Type
                        </span>
                        <select className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                          <option>Food Truck</option>
                          <option>Food Cart</option>
                          <option>Food Trailer</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          City
                        </span>
                        <select className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                          <option>Chennai</option>
                          <option>Coimbatore</option>
                          <option>Madurai</option>
                          <option>Trichy</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1.5 sm:col-span-2">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Full Parking / Pickup Address
                        </span>
                        <input
                          type="text"
                          placeholder="Street, Area, Landmark, Pincode"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Dimensions (L × W × H)
                        </span>
                        <input
                          type="text"
                          placeholder="e.g. 14ft × 7ft × 7.5ft"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Vehicle Condition
                        </span>
                        <select className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                          <option>Brand New / Mint</option>
                          <option>Excellent</option>
                          <option>Good</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1.5 sm:col-span-2">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Description
                        </span>
                        <textarea
                          rows={3}
                          placeholder="Describe kitchen layout, ideal cuisines, and highlights..."
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Step 3: Equipment */}
                  <div className={`wizard-step flex flex-col gap-3.5 ${currentStep !== 3 ? 'hidden' : ''}`} data-step="3">
                    <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                      Equipment &amp; Utilities
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant cursor-pointer hover:bg-surface-low">
                        <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-primary" />
                        <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                          Cooking equipment (LPG / Griddle)
                        </span>
                      </label>
                      <label className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant cursor-pointer hover:bg-surface-low">
                        <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-primary" />
                        <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                          Commercial Refrigerator
                        </span>
                      </label>
                      <label className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant cursor-pointer hover:bg-surface-low">
                        <input type="checkbox" className="rounded text-primary focus:ring-primary" />
                        <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                          Onboard Generator
                        </span>
                      </label>
                      <label className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant cursor-pointer hover:bg-surface-low">
                        <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-primary" />
                        <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                          Water Setup (Tank &amp; Sink)
                        </span>
                      </label>
                      <label className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant cursor-pointer hover:bg-surface-low">
                        <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-primary" />
                        <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                          Electrical Setup (16A / MCB)
                        </span>
                      </label>
                      <label className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant cursor-pointer hover:bg-surface-low">
                        <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-primary" />
                        <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                          Exhaust Hood &amp; Blower
                        </span>
                      </label>
                    </div>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                        Other Equipment
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. Deep fryer, POS counter, espresso machine"
                        className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                    </label>
                  </div>

                  {/* Step 4: Rental Pricing */}
                  <div className={`wizard-step flex flex-col gap-3.5 ${currentStep !== 4 ? 'hidden' : ''}`} data-step="4">
                    <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                      Rental Pricing
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Daily Price (₹)
                        </span>
                        <input
                          type="number"
                          placeholder="2500"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Weekly Price (₹)
                        </span>
                        <input
                          type="number"
                          placeholder="15000"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Monthly Price (₹)
                        </span>
                        <input
                          type="number"
                          placeholder="54000"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Security Deposit (₹)
                        </span>
                        <input
                          type="number"
                          placeholder="15000"
                          className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5 sm:col-span-2">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Minimum Rental Duration
                        </span>
                        <select className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                          <option>1 Day</option>
                          <option>3 Days</option>
                          <option>1 Week</option>
                          <option>1 Month</option>
                        </select>
                      </label>
                    </div>
                  </div>

                  {/* Step 5: Availability */}
                  <div className={`wizard-step flex flex-col gap-3.5 ${currentStep !== 5 ? 'hidden' : ''}`} data-step="5">
                    <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                      Availability
                    </h2>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                        Available From Date
                      </span>
                      <input
                        type="date"
                        className="w-full px-3.5 py-2.5 rounded-DEFAULT border border-outline-variant text-body-md focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                    </label>
                    <div className="flex flex-col gap-2">
                      <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                        Available Rental Durations
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-outline-variant">
                          <input type="checkbox" defaultChecked className="rounded text-primary" />{' '}
                          <span className="text-body-md" data-design-text-token="body-md">
                            Daily
                          </span>
                        </label>
                        <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-outline-variant">
                          <input type="checkbox" defaultChecked className="rounded text-primary" />{' '}
                          <span className="text-body-md" data-design-text-token="body-md">
                            Weekly
                          </span>
                        </label>
                        <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-outline-variant">
                          <input type="checkbox" defaultChecked className="rounded text-primary" />{' '}
                          <span className="text-body-md" data-design-text-token="body-md">
                            Monthly
                          </span>
                        </label>
                      </div>
                    </div>
                    <label className="flex items-center gap-3 p-3.5 rounded-lg bg-surface-low border border-outline-variant cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-primary" />
                      <span className="text-body-md text-on-surface" data-design-text-token="body-md">
                        Available for Event Rentals (Corporate, College Fests, Weddings)
                      </span>
                    </label>
                  </div>

                  {/* Step 6: Photos & Documents */}
                  <div className={`wizard-step flex flex-col gap-4 ${currentStep !== 6 ? 'hidden' : ''}`} data-step="6">
                    <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                      Photos &amp; Documents
                    </h2>
                    <label className="border-2 border-dashed border-outline-variant rounded-xl p-5 text-center cursor-pointer hover:border-primary bg-surface-low flex flex-col items-center gap-2">
                      <span className="material-symbols-outlined text-headline-lg text-primary" aria-hidden="true">
                        add_photo_alternate
                      </span>
                      <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                        Upload Multiple Vehicle Photos
                      </span>
                      <span className="text-label-sm text-on-surface-variant" data-design-text-token="label-sm">
                        Exterior, serving window, and interior kitchen (JPG, PNG)
                      </span>
                      <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoChange} />
                      <span id="photo-count" className="text-label-sm text-primary" data-design-text-token="label-sm">
                        {photoCount > 0 ? `${photoCount} photo(s) selected` : ''}
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Ownership Proof (RC / Invoice)
                        </span>
                        <input
                          type="file"
                          className="w-full text-body-md text-on-surface-variant file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-surface-low file:text-on-surface file:text-label-sm"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-label-lg text-on-surface" data-design-text-token="label-lg">
                          Additional Documents (FSSAI / Insurance)
                        </span>
                        <input
                          type="file"
                          className="w-full text-body-md text-on-surface-variant file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-surface-low file:text-on-surface file:text-label-sm"
                        />
                      </label>
                    </div>

                    <label className="flex items-start gap-3 pt-2 cursor-pointer">
                      <input type="checkbox" id="terms-check" className="mt-1 rounded text-primary focus:ring-primary" />
                      <span className="text-body-md text-on-surface-variant" data-design-text-token="body-md">
                        I agree to Moveon&apos;s Terms &amp; Conditions and understand that my listing requires admin verification
                        before publication.
                      </span>
                    </label>
                  </div>

                  {/* Wizard Controls */}
                  <div id="wizard-controls" className="pt-4 border-t border-outline-variant flex items-center justify-between gap-4">
                    <button
                      type="button"
                      id="prev-btn"
                      onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
                      className={`${currentStep === 1 ? 'hidden ' : ''}px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-label-lg hover:bg-surface-low`}
                    >
                      <span data-design-text-token="label-lg">Back</span>
                    </button>
                    <div className="ml-auto flex items-center gap-3">
                      <button
                        type="button"
                        id="next-btn"
                        onClick={() => setCurrentStep((s) => Math.min(6, s + 1))}
                        className={`${currentStep === 6 ? 'hidden ' : ''}px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover`}
                      >
                        <span data-design-text-token="label-lg">Next Step</span>
                      </button>
                      <button
                        type="submit"
                        id="submit-btn"
                        className={`${currentStep !== 6 ? 'hidden ' : ''}px-5 py-2.5 rounded-full bg-accent text-on-accent text-label-lg hover:opacity-90`}
                      >
                        <span data-design-text-token="label-lg">Submit Listing</span>
                      </button>
                    </div>
                  </div>
                </form>
              </>
            ) : (
              /* Success Screen */
              <div id="wizard-success" className="py-8 text-center flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                    check_circle
                  </span>
                </div>
                <h2 className="font-headline text-headline-md text-on-surface" data-design-text-token="headline-md">
                  Your vehicle has been submitted successfully!
                </h2>
                <p className="text-body-lg text-on-surface-variant max-w-md" data-design-text-token="body-lg">
                  Moveon will review your details and contact you shortly. All submitted listings require admin verification
                  before publication.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-3">
                  <Link to="/" className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg">
                    <span data-design-text-token="label-lg">Back to Home</span>
                  </Link>
                  <Link to="/browse" className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-label-lg">
                    <span data-design-text-token="label-lg">Explore Marketplace</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
