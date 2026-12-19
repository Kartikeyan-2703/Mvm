import { useDirectory } from '../services/directory';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export function PoliciesPage() {
  const content = useDirectory()?.content;
  return (
    <>
      <Navbar activeSection="contact" />
      <main className="max-w-3xl mx-auto px-5 py-12 font-body space-y-6 leading-relaxed">
        <h1 className="text-headline-lg font-headline">Moveon Motors listing and enquiry policies</h1>
        <p className="bg-accent-container rounded-lg p-4">
          Draft for local testing. Use sample information only. Commercial terms and retention periods require
          Moveon approval before launch.
        </p>
        <h2 id="terms" className="scroll-mt-48 text-headline-md font-headline">
          Terms and conditions
        </h2>
        {content?.['Terms & Conditions'] ? (
          <p className="whitespace-pre-wrap">{content['Terms & Conditions'].text}</p>
        ) : (
          <>
            <p>
              Submit accurate information only for vehicles you own or have permission to represent. Use
              photos you can share publicly. Leave private information out of photos and public descriptions.
            </p>
            <p>
              Moveon reviews submissions and can request corrections before publication. Keep private edit
              links confidential. They expire after seven days and stop working after submission or
              replacement.
            </p>
            <p>
              Owner rates are private. Moveon reviews commission and sets the customer price separately.
              Changing an owner rate does not automatically change the advertised price. The forms collect no
              payment and do not guarantee publication, availability, a booking or earnings.
            </p>
          </>
        )}
        <h2 id="privacy" className="scroll-mt-48 text-headline-md font-headline">
          Privacy notice
        </h2>
        {content?.['Privacy Policy'] ? (
          <p className="whitespace-pre-wrap">{content['Privacy Policy'].text}</p>
        ) : (
          <>
            <p>
              Moveon uses contact details and enquiry information for follow-up, and owner information,
              vehicle details, documents and photos to review and manage listings. The form uses Cloudflare
              Turnstile to check submissions for automated activity.
            </p>
            <p>
              Published listings show selected photos, vehicle details and customer prices. Owner contacts,
              submitted documents and internal pricing stay out of the public catalogue. Admin document access
              and listing changes are recorded.
            </p>
            <p>
              Unsubmitted uploads become eligible for cleanup after 48 hours. Submitted files are excluded
              from that cleanup. Administrators may delete documents after rejection or archival once they
              confirm no rental deal is open. Audit records remain.
            </p>
          </>
        )}
        <p>
          For corrections or deletion requests,{' '}
          <Link to="/contact" className="text-primary underline">
            contact Moveon
          </Link>{' '}
          with your reference number. Never send private links in the message.
        </p>
      </main>
      <Footer />
    </>
  );
}
