type PrivacyPolicyPageProps = {
  onNavigateHome: () => void;
};

const PrivacyPolicyPage = ({ onNavigateHome }: PrivacyPolicyPageProps) => {
  return (
    <main id="privacy" className="bg-[#f5f1e8] py-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-serif text-[#1a4d3a]">Privacy &amp; Trust</h1>
          <p className="text-sm sm:text-base text-[#6b7f7a]">
            Your privacy and trust are our top priority. The photos, notes, and personal details you share are used only
            to create and deliver your personalised storybooks and albums.
          </p>
        </header>

        <section className="space-y-8 text-sm sm:text-base text-[#2d3b35] leading-relaxed">
          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#1a4d3a]">What We Collect</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>Name, email, phone, and delivery address.</li>
              <li>Photos, captions, and text you upload.</li>
              <li>Payment info (securely processed, never stored by us).</li>
              <li>Basic technical data (cookies, IP address, browser type).</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#1a4d3a]">How We Use It</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>To design and deliver your personalised product.</li>
              <li>To keep you updated about your order.</li>
              <li>To improve our services and website.</li>
              <li>To share offers (only if you opt in).</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#1a4d3a]">Delivery Time</h2>
            <p>All orders are carefully crafted and delivered within 7&ndash;10 business days after design confirmation.</p>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#1a4d3a]">How We Protect Your Data</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>Secure servers and SSL encryption.</li>
              <li>Trusted payment gateways.</li>
              <li>We never sell or trade your personal data.</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#1a4d3a]">Your Rights</h2>
            <p>
              Once your order is delivered, all shared photos and content are deleted from our system. Only your name,
              email, and contact info may be retained for newsletters or offers if you choose to receive them.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#1a4d3a]">Content Storage</h2>
            <p>
              Your photos and content are stored securely during the order process and automatically deleted after
              delivery. If you prefer, you may request deletion earlier.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-serif text-[#1a4d3a]">Contact Us</h2>
            <p>
              2nd floor, Aparna Astute, Jubilee Hills Road No. 79, Hyderabad &ndash; 500033
              <br />
              <a href="mailto:info@storiesforu.com" className="text-[#1a4d3a] underline hover:text-[#0f2a20]">
                info@storiesforu.com
              </a>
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

export default PrivacyPolicyPage;
