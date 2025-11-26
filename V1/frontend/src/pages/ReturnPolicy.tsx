type ReturnPolicyPageProps = {
  onNavigateHome: () => void;
};

const ReturnPolicyPage = ({ onNavigateHome }: ReturnPolicyPageProps) => {
  return (
    <main id="return" className="bg-[#f4efdc] py-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-serif text-[#133a27]">Return &amp; Replacement Policy</h1>
          <p className="text-sm sm:text-base text-[#6b7f7a]">
            At Stories for You, every book and album is made-to-order and personalised just for you. Since each
            product is unique, we are unable to accept returns or offer refunds once the order is placed.
          </p>
        </header>

        <section className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#133a27]">When Can You Request a Replacement?</h2>
            <ul className="list-disc list-inside space-y-2 text-sm sm:text-base text-[#2d3b35]">
              <li>If your order arrives damaged, defective, or with a printing error caused by us.</li>
              <li>You must notify us within 48 hours of delivery with clear photos of the issue.</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#133a27]">What We Don&apos;t Cover</h2>
            <ul className="list-disc list-inside space-y-2 text-sm sm:text-base text-[#2d3b35]">
              <li>Errors in the text, photos, or details provided by you.</li>
              <li>Change of mind or requests for modifications after design confirmation.</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#133a27]">Replacement Process</h2>
            <ul className="list-disc list-inside space-y-2 text-sm sm:text-base text-[#2d3b35]">
              <li>Share your order number and issue details at info@storiesforu.com within 48 hours.</li>
              <li>Attach photos of the damaged or defective product.</li>
              <li>Once approved, we will reprint and ship your replacement at no extra cost.</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#133a27]">Important Notes</h2>
            <ul className="list-disc list-inside space-y-2 text-sm sm:text-base text-[#2d3b35]">
              <li>As our products are customised, refunds or cancellations are not possible.</li>
              <li>Delivery timelines for replacements will be the same as standard orders (7&ndash;10 business days).</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#133a27]">Contact Us</h2>
            <p className="text-sm sm:text-base text-[#2d3b35]">
              For support, contact us at{' '}
              <a href="mailto:info@storiesforu.com" className="text-[#133a27] underline hover:text-[#0f2a20]">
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
            className="text-sm font-semibold text-[#133a27] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] rounded-full px-4 py-2"
          >
            Back to Home
          </button>
        </div>
      </div>
    </main>
  );
};

export default ReturnPolicyPage;
