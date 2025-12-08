type TermsConditionsPageProps = {
  onNavigateHome: () => void;
};

const TermsConditionsPage = ({ onNavigateHome }: TermsConditionsPageProps) => {
  return (
    <main id="privacy">
      <div className="about-area privacypoliy py-120 bg-white">
           
            <section className="container ">
               <div className="row justify-content-center align-items-center">
  <div className="col-md-10">
    <h2 className="section-title">Terms &amp; Conditions</h2>
    <p className="sub-title">
      Welcome to Stories for You. By placing an order with us, you agree to the following terms and conditions.
    </p>

    <div className="">
      <h4 className="">1. Orders &amp; Personalization</h4>
      <p>All storybooks and albums are custom-made based on the photos, text, and details you provide.</p>
      <p>Please ensure that the content you upload is accurate, clear, and free of any copyright restrictions. We are not responsible for errors in the information you submit.</p>
    </div>

    <div className="">
      <h4 className="">2. Payments</h4>
      <p>Full payment is required at the time of placing your order.</p>
      <p>Payments are processed securely through trusted gateways; we do not store your payment details.</p>
    </div>

    <div className="">
      <h4 className="">3. Delivery</h4>
      <p>Orders are typically delivered within <strong>7–10 business days</strong> after design confirmation.</p>
      <p>Delivery times may vary due to factors beyond our control (courier delays, holidays, etc.).</p>
    </div>

    <div className="">
      <h4 className="">4. Refunds &amp; Cancellations</h4>
      <p>Since all products are personalized, orders once placed cannot be cancelled or refunded.</p>
      <p>In case of damaged or defective products, we will replace them. Please notify us within 48 hours of delivery with photos.</p>
    </div>

    <div className="">
      <h4 className="">5. Content Responsibility</h4>
      <p>You are solely responsible for the photos, captions, and personal content you upload.</p>
      <p>Stories for You reserves the right to refuse content that is offensive, illegal, or violates copyright.</p>
    </div>

    <div className="">
      <h4 className="">6. Data Privacy</h4>
      <p>Your personal data is handled as per our Privacy Policy.</p>
      <p>Once your order is delivered, your photos and uploaded content will be deleted from our systems. Only your basic contact details (name, email) may be stored for order history, offers, and newsletters.</p>
    </div>

    <div className="">
      <h4 className="">7. Intellectual Property</h4>
      <p>All designs, layouts, and templates provided by Stories for You remain our intellectual property.</p>
      <p>Your photos and personal content remain yours—we only use them to create your order.</p>
    </div>

    <div className="">
      <h4 className="">8. Limitation of Liability</h4>
      <p>Stories for You is not liable for indirect losses, delays, or issues caused by third-party courier services.</p>
      <p>Our maximum liability is limited to the value of the product purchased.</p>
    </div>

    <div className="">
      <h4 className="">9. Updates to Terms</h4>
      <p>These Terms &amp; Conditions may be updated from time to time. Continued use of our services means you agree to the latest version.</p>
    </div>

    <div className="">
      <h4 className="">Contact Us</h4>
      <p>📧 <a href="mailto:info@storiesforu.com">info@storiesforu.com</a></p>
    </div>
  </div>
</div>

</section>

        </div>
    </main>
  );
};

export default TermsConditionsPage;
