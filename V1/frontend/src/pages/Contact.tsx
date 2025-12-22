import { useState, type ChangeEvent, type FormEvent } from "react";
import { resolveApiUrl } from "../utils/apiBase";
import '../contact-us.min.css'

type ContactFormFields = {
  full_name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

const initialContactForm: ContactFormFields = {
  full_name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const ContactPage = () => {
  const [formData, setFormData] = useState(initialContactForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const response = await fetch(resolveApiUrl("/api/contact"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.message || "Failed to submit the form");

      setFormData(initialContactForm);
      setFeedback({
        type: "success",
        message: payload?.message || "Thank you! Your message has been sent.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Something went wrong",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="maincontactpage bg-white" id="maincontactpage">
      <div className="contact-area py-120">
        <div className="container">
          <div className="row">

            {/* Form */}
            <div className="col-md-8 align-self-center">
              <div className="contact-form">
               <div className="contact-form-header">
                                    <h2>Feel Free To Contact  Us</h2>
                                   
                                </div>

                {feedback && (
                  <p className={`text-${feedback.type === "success" ? "success" : "danger"}`}>
                    {feedback.message}
                  </p>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="form-group">

                     
                      <input
                        className="form-control"
                        name="full_name"
                        type="text"
                        placeholder="Your Name"
                        value={formData.full_name}
                        onChange={handleChange}
                        required
                      />
                       </div>
                    </div>

                    <div className="col-md-6">
                      <div className="form-group">
                      <input
                        className="form-control"
                        name="email"
                        type="email"
                        placeholder="Your Email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className="form-group">
                      <input
                        className="form-control"
                        name="phone"
                        type="tel"
                        placeholder="Your Phone"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                      />
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className="form-group">
                      <input
                        className="form-control"
                        name="subject"
                        type="text"
                        placeholder="Your Subject"
                        value={formData.subject}
                        onChange={handleChange}
                        required
                      />
                      </div>
                    </div>

                    <div className="col-12">
                      <div className="form-group">
                      <textarea
                        className="form-control textarea"
                        rows={4}
                        name="message"
                        placeholder="Write Your Message"
                        value={formData.message}
                        onChange={handleChange}
                      />
                      </div>
                    </div>

                    <div className="col-12">
                      <button type="submit" className="theme-btn btn btn-dark px-4 py-2" disabled={isSubmitting}>
                        {isSubmitting ? "Sending..." : "Send Message"} <i className="far fa-paper-plane"></i>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            {/* Sidebar */}
            <div className="col-md-4">
                            <div className="contact-content">
                             
                                <div className="contact-info">
                                    <div className="contact-info-icon contact-icon-2">
                                        <i className="fa fa-phone"></i>
                                    </div>
                                    <div className="contact-info-content">
                                        <h5>Call Us</h5>
                                        <p>+91 784 281 7788</p>
                                    </div>
                                </div>
                                <div className="contact-info">
                                    <div className="contact-info-icon contact-icon-3">
                                        <i className="fa fa-envelope"></i>
                                    </div>
                                    <div className="contact-info-content">
                                        <h5>Email Us</h5>
                                        <p>info@storiesforu.com</p>
                                    </div>
                                </div>
                                <div className="contact-info d-block contactSocialIcon">
                                   
                                    <div className="contact-info-content">
                                        <h5>Follow Us</h5>
                                      
                                    </div>
                                   <ul className="footer-social">
                                       <li>
                                           <a
                                               href="https://www.facebook.com/profile.php?id=61584811326659"
                                               target="_blank"
                                               rel="noreferrer noopener"
                                           >
                                               <i className="fab fa-facebook-f"></i>
                                           </a>
                                       </li>
                                       <li>
                                           <a
                                               href="https://www.instagram.com/storiesforyou.in/"
                                               target="_blank"
                                               rel="noreferrer noopener"
                                           >
                                               <i className="fab fa-instagram"></i>
                                           </a>
                                       </li>
                                   </ul>
                                </div>
                            </div>
                        </div>
          </div>
        </div>

        
      </div>
      {/* Map */}
        <div className="contact-map">
          <iframe
            src="https://www.google.com/maps?q=Aparna%20Astute&output=embed"
            width="100%"
            height="420"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
          />
        </div>
    </main>
  );
};

export default ContactPage;
