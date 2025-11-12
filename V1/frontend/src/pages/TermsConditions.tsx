type TermsConditionsPageProps = {
  onNavigateHome: () => void;
};

const TermsConditionsPage = ({ onNavigateHome }: TermsConditionsPageProps) => {
  return (
    <main id="terms" className="bg-[#f5f1e8] py-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-serif text-[#1a4d3a]">Terms &amp; Conditions</h1>
          <p className="text-sm sm:text-base text-[#6b7f7a]">
            Welcome to Stories for You. By placing an order with us, you agree to the following terms and conditions.
          </p>
        </header>

        <section className="space-y-6 text-sm sm:text-base text-[#2d3b35] leading-relaxed">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">1. Orders &amp; Personalisation</h2>
            <p>
              All storybooks and albums are custom-made based on the photos, text, and details you provide. Please
              ensure that the content you upload is accurate, clear, and free of any copyright restrictions. We are not
              responsible for errors in the information you submit.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">2. Payments</h2>
            <p>
              Full payment is required at the time of placing your order. Payments are processed securely through
              trusted gateways; we do not store your payment details.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">3. Delivery</h2>
            <p>
              Orders are typically delivered within 7&ndash;10 business days after design confirmation. Delivery times
              may vary due to factors beyond our control such as courier delays or holidays.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">4. Refunds &amp; Cancellations</h2>
            <p>
              Since all products are personalised, orders once placed cannot be cancelled or refunded. In case of
              damaged or defective products, we will replace them. Please notify us within 48 hours of delivery with
              photos.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">5. Content Responsibility</h2>
            <p>
              You are solely responsible for the photos, captions, and personal content you upload. Stories for You
              reserves the right to refuse content that is offensive, illegal, or violates copyright.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">6. Data Privacy</h2>
            <p>
              Your personal data is handled as per our Privacy Policy. Once your order is delivered, your photos and
              uploaded content will be deleted from our systems. Only your basic contact details (name, email) may be
              stored for order history, offers, and newsletters.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">7. Intellectual Property</h2>
            <p>
              All designs, layouts, and templates provided by Stories for You remain our intellectual property. Your
              photos and personal content remain yours&mdash;we only use them to create your order.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">8. Limitation of Liability</h2>
            <p>
              Stories for You is not liable for indirect losses, delays, or issues caused by third-party courier
              services. Our maximum liability is limited to the value of the product purchased.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">9. Updates to Terms</h2>
            <p>
              These Terms &amp; Conditions may be updated from time to time. Continued use of our services means you
              agree to the latest version.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#1a4d3a]">Contact Us</h2>
            <p>
              For queries, email us at{' '}
              <a href="mailto:info@storiesforu.com" className="text-[#1a4d3a] underline hover:text-[#0f2a20]">
                info@storiesforu.com
              </a>
              .
            </p>
          </div>
        </section>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-sm font-semibold text-[#1a4d3a] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a] rounded-full px-4 py-2"
          >
            Back to Home
          </button>
        </div>
      </div>
    </main>
  );
};

export default TermsConditionsPage;
