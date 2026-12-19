import { useDirectory } from '../services/directory';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ListingIcon } from '../components/listing/ListingIcon';
import { SectionCurve } from '../components/SectionCurve';
import { Wizard } from '../components/listing/Wizard';
import { localListing, unavailable } from '../services/listingApi';
import '../components/listing/listing.css';

const questions = [
  [
    'Is there a fee to submit a vehicle?',
    'The form collects no payment. Ask Moveon about any applicable charges before agreeing to list.',
  ],
  [
    'When will my listing be published?',
    'Publication requires Moveon review, approval and pricing. Contact Moveon with your reference for an update.',
  ],
  ['Can I list more than one vehicle?', 'Use a separate submission for each vehicle.'],
  [
    'What documents are required?',
    'Documents are optional at submission. Moveon may request ownership proof or written authorization during verification.',
  ],
  [
    'How does Moveon handle enquiries?',
    'Customer enquiries go to the Moveon team for follow-up. An enquiry does not reserve your vehicle.',
  ],
  [
    'Can I change my price or availability later?',
    'Contact Moveon with your reference. Ask for a private link to correct rates, or tell the team which availability details changed.',
  ],
  [
    'Does submitting a listing guarantee a rental?',
    'No. Submission does not guarantee publication, bookings or rental income.',
  ],
  [
    'How does Moveon’s commission work?',
    'Moveon adds a percentage or fixed amount to your rate. The team reviews the final customer price before publication.',
  ],
];

const benefits = [
  ['income', 'Earn More', 'Additional rental income from unused vehicles.'],
  ['customers', 'Reach the Right Customers', 'Connect with food businesses and event planners.'],
  ['calendar', 'Stay Flexible', 'Set your own availability and minimum duration.'],
  ['shield', 'List with Confidence', 'Admin verification of ownership and equipment.'],
] as const;

function PartnerIntro() {
  return (
    <header className="lv-intro">
      <span className="lv-partner">
        <ListingIcon name="truck" />
        Partner with Moveon
      </span>
      <h1>
        List Your Vehicle
        <br />
        on <span>Moveon</span>
      </h1>
      <p>Turn your food truck, cart or trailer into a steady income with qualified renters.</p>
      <ul className="lv-perks">
        {benefits.map(([icon, title, copy]) => (
          <li key={title}>
            <span className="lv-icon">
              <ListingIcon name={icon} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
          </li>
        ))}
      </ul>
    </header>
  );
}

export function ListVehiclePage() {
  const faq = useDirectory()?.content.FAQ?.text;
  return (
    <>
      <Navbar activeSection="list" />
      <main className="lv lv-register bg-surface-low font-body">
        <div className="lv-layout">
          <PartnerIntro />
          {localListing ? (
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
        <div className="lv-help bg-primary">
          <SectionCurve />
          <section className="lv-faq">
            <h2>Frequently asked questions</h2>
            {(faq
              ? faq
                  .split('\n')
                  .map((l) => l.trim())
                  .filter((l) => l.includes('|'))
                  .map((line) => {
                    const [question, ...rest] = line.split('|');
                    return [question.trim(), rest.join('|').trim()] as const;
                  })
              : questions
            ).map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
            <h3>Need help listing your vehicle?</h3>
            <p>
              <Link to="/contact">Contact Moveon</Link>
            </p>
            <p id="listing-policies">
              <Link target="_blank" to="/policies#terms">
                Terms &amp; Conditions
              </Link>{' '}
              ·{' '}
              <Link target="_blank" to="/policies#privacy">
                Privacy Policy
              </Link>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
