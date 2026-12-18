import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Wizard } from '../components/listing/Wizard';
import { localPreview, unavailable } from '../services/listingService';
import '../components/listing/listing.css';

const pending = '[TO CONFIRM WITH MOVEON]';
const questions = [
  ['Is there a fee to submit a vehicle?', pending],
  [
    'When will my listing be published?',
    'Publication requires Moveon review, approval and pricing. The review timeline is ' + pending,
  ],
  ['Can I list more than one vehicle?', pending],
  [
    'What documents are required?',
    'Documents are optional at submission. Moveon may request ownership proof or written authorization during verification.',
  ],
  [
    'How does Moveon handle enquiries?',
    'Moveon shares relevant customer enquiries with you and coordinates booking discussions.',
  ],
  ['Can I change my price or availability later?', pending],
  [
    'Does submitting a listing guarantee a rental?',
    'No. Submission does not guarantee publication, bookings or rental income.',
  ],
  ['How does Moveon’s commission work?', pending],
];

function ListingGuide() {
  return (
    <aside className="lv-guide">
      <span className="lv-kicker">Owner guide</span>
      <h2>How listing works</h2>
      <ol>
        <li>Share your details, vehicle specifications and photos.</li>
        <li>Moveon reviews your information and documents.</li>
        <li>We contact you if we need clarification.</li>
        <li>After approval and pricing, Moveon publishes your listing.</li>
        <li>We share customer enquiries and coordinate the next steps.</li>
      </ol>
      <Link to="/contact">Need help listing your vehicle? →</Link>
    </aside>
  );
}

export function ListVehiclePage() {
  return (
    <>
      <div>
        <Navbar activeSection="list" />
      </div>
      <main className="lv bg-surface-low font-body">
        <div className="lv-wrap">
          <header className="lv-hero">
            <div>
              <span className="lv-kicker">For vehicle owners</span>
              <h1>
                List Your Vehicle <span>&amp; Earn with Moveon</span>
              </h1>
              <p>
                Have an unused food truck, cart or trailer? List it on Moveon and connect with people looking
                to rent.
              </p>
              {localPreview && (
                <a className="lv-primary" href="#listing">
                  Start Listing <span aria-hidden="true">↓</span>
                </a>
              )}
              <small>Every submission is reviewed by the Moveon team before it is published.</small>
            </div>
            <img src="/images/owner_food_truck.jpg" alt="Owner standing beside his food truck" />
          </header>
          <ul className="lv-benefits">
            <li>Earn rental income from an idle vehicle</li>
            <li>Reach customers looking for trucks and carts</li>
            <li>Let Moveon manage your listing and enquiries</li>
          </ul>
          <div className="lv-layout">
            <ListingGuide />
            {localPreview ? (
              <Wizard />
            ) : (
              <div id="listing" className="lv-success" role="alert">
                <h2>Online listing is unavailable</h2>
                <p>{unavailable}</p>
                <Link className="lv-primary" to="/contact">
                  Contact Moveon →
                </Link>
              </div>
            )}
          </div>
          <section className="lv-faq">
            <h2>Frequently asked questions</h2>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
            <h3>Need help listing your vehicle?</h3>
            <p>
              <a href="tel:+919840012345">+91 98400 12345</a> ·{' '}
              <a href="https://wa.me/919840012345">WhatsApp</a>
            </p>
            <p id="listing-policies">Terms &amp; Conditions and Privacy Policy {pending}</p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
