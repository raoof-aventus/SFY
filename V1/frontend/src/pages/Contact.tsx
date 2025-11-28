import { Facebook, Linkedin, Send, Twitter, Youtube } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";

import { resolveApiUrl } from "../utils/apiBase";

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
  const [formData, setFormData] = useState<ContactFormFields>(initialContactForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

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
        body: JSON.stringify({
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone,
          subject: formData.subject,
          message: formData.message,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.message || "Failed to submit the form");
      }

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
    <main id="contact" className="bg-[#ffffff] py-14 px-4 sm:px-6">
      <div className="max-w-7xl rounded 1xl mx-auto"style={{    maxWidth: "87rem"
}}>
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="rounded-2xl bg-white p-6 sm:p-8 lg:p-10 shadow-xl shadow-[#133a27]/10">
              <h2
                className="text-xl sm:text-2xl font-semibold text-[#133a27]"
                style={{
                  fontSize: "30px",
                  marginBottom: "10px",
                  color: "#133a27",
                  fontFamily: "'Playfair Display', serif",
                  lineHeight: "1.2",
                  letterSpacing: "1.5px",
                  margin: "0px",
                  fontWeight: 600,
                }}
              >
                Feel Free To Contact Us
              </h2>

              <form className="mt-8 grid gap-6 md:grid-cols-2" onSubmit={handleSubmit}>
                {feedback && (
                  <p
                    className={`md:col-span-2 text-sm ${
                      feedback.type === "success" ? "text-emerald-600" : "text-rose-600"
                    }`}
                    aria-live="polite"
                  >
                    {feedback.message}
                  </p>
                )}
                <input
                  name="full_name"
                  type="text"
                  placeholder="Your Name"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <input
                  name="email"
                  type="email"
                  placeholder="Your Email"
                  value={formData.email}
                  onChange={handleChange}
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <input
                  name="phone"
                  type="tel"
                  placeholder="Your Phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <input
                  name="subject"
                  type="text"
                  placeholder="Your Subject"
                  value={formData.subject}
                  onChange={handleChange}
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <textarea
                  name="message"
                  placeholder="Write Your Message"
                  rows={6}
                  value={formData.message}
                  onChange={handleChange}
                  className="md:col-span-2 rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-3 rounded-full bg-[#133a27] px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-[#133a27]/30 transition-transform hover:translate-y-[-2px] hover:bg-[#133d2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting ? "Sending..." : "Send Message"}
                    <Send size={18} />
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside className="space-y-6">
            <div
              className="rounded-3xl bg-white p-6 shadow-lg shadow-[#133a27]/10"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "15px",
                padding: "20px",
                position: "relative",
                overflow: "hidden",
                marginBottom: "25px",
                borderRadius: "8px",
                boxShadow: "0 0 40px 5px rgb(0 0 0 / 5%)",
              }}
            >
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#23231e] text-white">
                  <i className="fa fa-phone" aria-hidden="true"></i>
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#133a27]">Call Us</h3>
                  <p className="mt-1 text-sm text-[#6b7f7a]">+91 784 281 7788</p>
                </div>
              </div>
            </div>

            <div
              className="rounded-3xl bg-white p-6 shadow-lg shadow-[#133a27]/10"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "15px",
                padding: "20px",
                position: "relative",
                overflow: "hidden",
                marginBottom: "25px",
                borderRadius: "8px",
                boxShadow: "0 0 40px 5px rgb(0 0 0 / 5%)",
              }}
            >
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#23231e] text-[#ffffff] border border-[#133a27]/10">
                  <i className="fa fa-envelope" aria-hidden="true"></i>
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#133a27]">Email Us</h3>
                  <a
                    href="mailto:info@storiesforu.com"
                    className="mt-1 block text-sm text-[#6b7f7a] hover:text-[#133a27]"
                  >
                    info@storiesforu.com
                  </a>
                </div>
              </div>
            </div>

            <div
              className="rounded-3xl bg-white p-6 shadow-lg shadow-[#133a27]/10"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "15px",
                padding: "20px",
                position: "relative",
                overflow: "hidden",
                marginBottom: "25px",
                borderRadius: "8px",
                boxShadow: "0 0 40px 5px rgb(0 0 0 / 5%)",
              }}
            >
              <h3 className="\n text-lg font-semibold text-[#133a27]">Follow Us</h3>
              
              
              
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {[
                  { Icon: Facebook, href: "https://www.facebook.com" },
                  { Icon: Twitter, href: "https://www.twitter.com" },
                  { Icon: Linkedin, href: "https://www.linkedin.com" },
                  { Icon: Youtube, href: "https://www.youtube.com" },
                ].map(({ Icon, href }) => (
                  <a
                    key={href}
                    href={href}
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#133a27] text-white transition-transform hover:-translate-y-1"
                  >
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-12 sm:mt-16 overflow-hidden rounded-1xl shadow-2xl shadow-[#133a27]/20"style={{marginTop: "4rem", marginLeft:"-4rem", marginRight:"-4rem", marginBottom:"-3.5rem"}}>
          <iframe
            title="Stories For You Location"
            src="https://www.google.com/maps?q=aparna%20astute%208-1-293/E/10,%20Old%20Mumbai%20Hwy,%20Senore%20Colony,%20Al-Hamra%20Colony,%20KLM%20Villa,%20Shaikpet,%20Hyderabad,%20Telangana%20500096&output=embed"
            width="100%"
            height="420"
            loading="lazy"
            allowFullScreen
            className="w-full h-[320px] sm:h-[420px]"
            referrerPolicy="no-referrer-when-downgrade"
            style={{ border: 0 }}
          />
        </div>
      </div>
    </main>
  );
};

export default ContactPage;
