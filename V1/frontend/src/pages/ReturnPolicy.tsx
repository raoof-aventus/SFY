type ReturnPolicyPageProps = {
  onNavigateHome: () => void;
};

const ReturnPolicyPage = ({ onNavigateHome }: ReturnPolicyPageProps) => {
  return (
    <main id="privacy">
      <div className="about-area privacypoliy py-120  bg-white">
       <section className="container ">
                <div className="row justify-content-center align-items-center">
  <div className="col-md-10">
    <h2 className="section-title">Return &amp; Replacement Policy</h2>
    <p className="sub-title">
      At Stories for You, every book and album is made-to-order and personalized just for you. Since each product is unique, we are unable to accept returns or offer refunds once the order is placed.
    </p>

    <div className="">
      <h4 className="">When Can You Request a Replacement?</h4>
      <ul className="list-unstyled">
        <li><p>If your order arrives damaged, defective, or with a printing error caused by us.</p></li>
        <li><p>You must notify us within 48 hours of delivery with clear photos of the issue.</p></li>
      </ul>
    </div>

    <div className="">
      <h4 className="">What We Don’t Cover</h4>
      <ul className="list-unstyled">
        <li><p>Errors in the text, photos, or details provided by you.</p></li>
        <li><p>Change of mind or request for modifications after design confirmation.</p></li>
      </ul>
    </div>

    <div className="">
      <h4 className="">Replacement Process</h4>
      <ul className="list-unstyled">
        <li><p>Share your order number and issue details at <a href="mailto:info@storiesforu.com">info@storiesforu.com</a> within 48 hours.</p></li>
        <li><p>Attach photos of the damaged/defective product.</p></li>
        <li><p>Once approved, we will reprint and ship your replacement at no extra cost.</p></li>
      </ul>
    </div>

    <div className="">
      <h4 className="">Important Notes</h4>
      <ul className="list-unstyled">
        <li><p>As our products are customized, refunds or cancellations are not possible.</p></li>
        <li><p>Delivery timelines for replacements will be the same as standard orders (7–10 business days).</p></li>
      </ul>
    </div>

    <div className="">
      <h4 className="">Contact Us</h4>
      <p>📧 For support, contact us at <a href="mailto:info@storiesforu.com">info@storiesforu.com</a></p>
    </div>
  </div>
</div>

            </section>
      </div>
    </main>
  );
};

export default ReturnPolicyPage;
