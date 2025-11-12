import { ChevronLeft, Facebook, Linkedin, Mail, MapPin, Phone, Send, Twitter, Youtube } from 'lucide-react';

type ContactPageProps = {
  onNavigateHome: () => void;
};

const ContactPage = ({ onNavigateHome }: ContactPageProps) => {
  return (
    <main id="contact" className="bg-[#f5f1e8] py-14 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between mb-10">
          <div className="text-center md:text-left space-y-2">
            <p className="text-xs sm:text-sm uppercase tracking-widest text-[#6b7f7a]">Get In Touch</p>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-[#1a4d3a]">Feel Free To Contact Us</h1>
            <p className="text-sm sm:text-base text-[#6b7f7a] max-w-xl mx-auto md:mx-0 px-1">
              We&apos;d love to hear from you. Tell us about your memories, ask a question, or simply say hello. We&apos;re here to help.
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 self-center md:self-start rounded-full border border-[#1a4d3a] px-5 py-2 text-sm font-semibold text-[#1a4d3a] transition-colors hover:bg-[#1a4d3a] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
          >
            <ChevronLeft size={18} />
            Back to Home
          </button>
        </div>

        <div className="grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="rounded-3xl bg-white p-6 sm:p-8 lg:p-10 shadow-xl shadow-[#1a4d3a]/10">
              <h2 className="text-xl sm:text-2xl font-semibold text-[#1a4d3a]">Send Us A Message</h2>
              <p className="mt-2 text-xs sm:text-sm text-[#6b7f7a]">
                Fill in the form below and our team will get back to you shortly.
              </p>
              <form
                className="mt-8 grid gap-6 md:grid-cols-2"
                onSubmit={(event) => event.preventDefault()}
              >
                <input
                  type="text"
                  placeholder="Your Name"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/40"
                />
                <input
                  type="email"
                  placeholder="Your Email"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/40"
                />
                <input
                  type="tel"
                  placeholder="Your Phone"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/40"
                />
                <input
                  type="text"
                  placeholder="Your Subject"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/40"
                />
                <textarea
                  placeholder="Write Your Message"
                  rows={6}
                  className="md:col-span-2 rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9ab0a8] focus:border-[#1a4d3a] focus:outline-none focus:ring-2 focus:ring-[#1a4d3a]/40"
                />
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-3 rounded-full bg-[#1a4d3a] px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-[#1a4d3a]/30 transition-transform hover:translate-y-[-2px] hover:bg-[#133d2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
                  >
                    Send Message
                    <Send size={18} />
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#1a4d3a]/10">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1a4d3a] text-white">
                  <Phone size={20} />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#1a4d3a]">Call Us</h3>
                  <p className="mt-1 text-sm text-[#6b7f7a]">+91 784 281 7788</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#1a4d3a]/10">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f5f1e8] text-[#1a4d3a] border border-[#1a4d3a]/10">
                  <Mail size={20} />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#1a4d3a]">Email Us</h3>
                  <a href="mailto:info@storiesforu.com" className="mt-1 block text-sm text-[#6b7f7a] hover:text-[#1a4d3a]">
                    info@storiesforu.com
                  </a>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#1a4d3a]/10">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f5f1e8] text-[#1a4d3a] border border-[#1a4d3a]/10">
                  <MapPin size={20} />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#1a4d3a]">Visit Us</h3>
                  <p className="mt-1 text-sm text-[#6b7f7a] leading-relaxed">
                    Aparna Astute, 8-1-293/E/10, Old Mumbai Hwy,
                    <br />
                    Senore Colony, Al-Hamra Colony, KLM Villa,
                    <br />
                    Shaikpet, Hyderabad, Telangana 500096
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#1a4d3a]/10">
              <h3 className="text-lg font-semibold text-[#1a4d3a]">Follow Us</h3>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {[
                  { Icon: Facebook, href: 'https://www.facebook.com' },
                  { Icon: Twitter, href: 'https://www.twitter.com' },
                  { Icon: Linkedin, href: 'https://www.linkedin.com' },
                  { Icon: Youtube, href: 'https://www.youtube.com' },
                ].map(({ Icon, href }) => (
                  <a
                    key={href}
                    href={href}
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1a4d3a] text-white transition-transform hover:-translate-y-1"
                  >
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-12 sm:mt-16 overflow-hidden rounded-3xl shadow-2xl shadow-[#1a4d3a]/20">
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
