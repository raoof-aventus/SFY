import {    Facebook, Linkedin, Send, Twitter, Youtube } from 'lucide-react';



const ContactPage = () => {
  return (
    <main id="contact" className="bg-[#f4efdc] py-14 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="rounded-3xl bg-white p-6 sm:p-8 lg:p-10 shadow-xl shadow-[#133a27]/10">
              <h2 className="text-xl sm:text-2xl font-semibold text-[#133a27]">Feel Free To Contact Us</h2>
              
              <form
                className="mt-8 grid gap-6 md:grid-cols-2"
                onSubmit={(event) => event.preventDefault()}
              >
                <input
                  type="text"
                  placeholder="Your Name"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <input
                  type="email"
                  placeholder="Your Email"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <input
                  type="tel"
                  placeholder="Your Phone"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <input
                  type="text"
                  placeholder="Your Subject"
                  className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <textarea
                  placeholder="Write Your Message"
                  rows={6}
                  className="md:col-span-2 rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                />
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-3 rounded-full bg-[#133a27] px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-[#133a27]/30 transition-transform hover:translate-y-[-2px] hover:bg-[#133d2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27]"
                  >
                    Send Message
                    <Send size={18} />
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#133a27]/10"style={{
           display: "flex",
          alignItems: "center",
          gap: "15px",
          padding: "20px",
          position: "relative",
          overflow: "hidden",
          marginBottom: "25px",
          borderRadius: "8px",
          boxShadow: "0 0 40px 5px rgb(0 0 0 / 5%)"
            }}>
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#23231e] text-white">
                  <i class="fa fa-phone" aria-hidden="true"></i>
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#133a27]">Call Us</h3>
                  <p className="mt-1 text-sm text-[#6b7f7a]">+91 784 281 7788</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#133a27]/10"style={{
              display: "flex",
              alignItems: "center",
              gap: "15px",
              padding: "20px",
              position: "relative",
              overflow: "hidden",
              marginBottom: "25px",
              borderRadius: "8px",
              boxShadow: "0 0 40px 5px rgb(0 0 0 / 5%)"
            }}>
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#23231e] text-[#ffffff] border border-[#133a27]/10">
                  <i class="fa fa-envelope" aria-hidden="true"></i>
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#133a27]">Email Us</h3>
                  <a href="mailto:info@storiesforu.com" className="mt-1 block text-sm text-[#6b7f7a] hover:text-[#133a27]">
                    info@storiesforu.com
                  </a>
                </div>
              </div>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#133a27]/10"style={{
                display: "flex",
                alignItems: "center",
                gap: "15px",
                padding: "20px",
                position: "relative",
                overflow: "hidden",
                marginBottom: "25px",
                borderRadius: "8px",
                boxShadow: "0 0 40px 5px rgb(0 0 0 / 5%)"
              }}>
              <h3 className="text-lg font-semibold text-[#133a27]">Follow Us</h3>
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
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#133a27] text-white transition-transform hover:-translate-y-1"
                  >
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            </div>
          </aside>
        </div>  

        <div className="mt-12 sm:mt-16 overflow-hidden rounded-3xl shadow-2xl shadow-[#133a27]/20">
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
