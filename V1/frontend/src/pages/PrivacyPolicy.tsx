type PrivacyPolicyPageProps = {
  onNavigateHome: () => void;
};

const PrivacyPolicyPage = ({ onNavigateHome }: PrivacyPolicyPageProps) => {
  return (
    <main id="privacy" >
 
        <div className="about-area privacypoliy py-120  bg-white">
           
            <section className="container ">
                <div className="row justify-content-center align-items-center">
                 <div className="col-md-10">
  <h2 className="section-title">Privacy & Trust</h2>
  <p className="sub-title">
    Your privacy and trust are our top priority. The photos, notes, and personal details you share are used only to create and deliver your personalized storybooks and albums.
  </p>

  <div  >
    <h4  >What We Collect</h4>
    <ul className="list-unstyled">
      <li><p>Name, email, phone, and delivery address</p></li>
      <li><p>Photos, captions, and text you upload</p></li>
      <li><p>Payment info (securely processed, never stored by us)</p></li>
      <li><p>Basic technical data (cookies, IP address, browser type)</p></li>
    </ul>
  </div>

  <div  >
    <h4  >How We Use It</h4>
    <ul className="list-unstyled">
      <li><p>To design and deliver your personalized product</p></li>
      <li><p>To keep you updated about your order</p></li>
      <li><p>To improve our services and website</p></li>
      <li><p>To share offers (only if you opt in)</p></li>
    </ul>
  </div>

  <div  >
    <h4  >Delivery Time</h4>
    <p>All orders are carefully crafted and delivered within <strong>7–10 business days</strong> after design confirmation.</p>
  </div>

  <div  >
    <h4  >How We Protect Your Data</h4>
    <ul className="list-unstyled">
      <li><p>Secure servers & SSL encryption</p></li>
      <li><p>Trusted payment gateways</p></li>
      <li><p>We never sell or trade your personal data</p></li>
    </ul>
  </div>

  <div  >
    <h4  >Your Rights</h4>
    <p>Once your order is delivered, all shared photos and content are deleted from our system. Only your name, email, and contact info may be retained for newsletters or offers (if you choose to receive them).
    </p>
  </div>

  <div  >
    <h4  >Content Storage</h4>
    <p>
      Your photos and content are stored securely during the order process and automatically deleted after delivery. If you prefer, you may also request deletion earlier.
    </p>
  </div>

  <div  >
    <h4  >Contact Us</h4>
    <p>2nd floor, Aparna astute, Jubileehills road no: 79 , Hyderabad - 500033</p>
    <p>📧 <a href="mailto:info@storiesforu.com">info@storiesforu.com</a></p>
  </div>
</div>

                </div>
</section>

        </div>
    </main>
  );
};

export default PrivacyPolicyPage;
