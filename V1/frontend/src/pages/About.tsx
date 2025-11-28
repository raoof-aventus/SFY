import { ArrowRight,  } from 'lucide-react';
import src  from "../assets/sfy.webp";
type AboutPageProps = {
  onNavigateHome: () => void;
  onNavigateDesignBook?: () => void;
  onNavigateDesignAlbum?: () => void;
};
  
 

const AboutPage = ({  onNavigateDesignBook, onNavigateDesignAlbum }: AboutPageProps) => {
  return (
    <main id="about" className="bg-[#ffffff] py-14 px-4 sm:px-6"style={{  marginTop: "0rem",}}>
      <div className="max-w-6xl mx-auto space-y-14 sm:space-y-16">
        <div className="space-y-3 sm:space-y-4 text-center">
          <h3 className="text-xs sm:text-sm uppercase tracking-[0.3em] text-[#6b7f7a]"style={{
  textTransform: "capitalize",
    letterSpacing: "2px",
    fontSize: "22px",
    color: "#23231e",
    position: "relative",
    fontFamily: '"Pacifico", cursive',
}}
>About Us</h3>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#133a27]"style={{
  fontWeight: 500,
  textTransform: "capitalize",
  fontSize: "36px",
  color: "#133a27",
  marginTop: "20px",
  marginBottom: "0",
  letterSpacing: "1.5px",
}}
>
            Personalized Storybooks Crafted With Love
          </h1>
          <p className="mx-auto max-w-8xl text-[#6b7f7a] text-sm sm:text-base leading-relaxed px-2"style={{marginTop:"12px"}}>
            Every moment in life, big or small, is a story worth remembering. Here, those everyday joys and milestone
            chapters are delicately captured and transformed into keepsakes you&apos;ll love to hold, share, and revisit. The goal
            is simple: to turn memories into tangible treasures that bring warmth and meaning into your life.
          </p>
        </div>

        <section className="rounded-1xl bg-[#f4efdc] px-6 py-10 "style={{ padding: "45px 30px 45px 10px",
  position: "relative",
  boxSizing: "inherit",
  marginBlock: "3rem",
  marginLeft: "-11.5rem",
  marginRight: "-11.5rem",}}>
          <div className="text-center mb-8 sm:mb-12 space-y-2">
            <h3 className="text-xs sm:text-sm uppercase tracking-widest text-[#6b7f7a]"style={{
  textTransform: "capitalize",
  letterSpacing: "2px",
  fontSize: "22px",
  color: "#23231e",
  position: "relative",
  fontFamily: "Pacifico, cursive",
}}
>Books & Albums</h3>
            <h2 className="mt-2 text-2xl sm:text-3xl font-serif text-[#133a27]"style={{
  fontWeight: 500,
  textTransform: "capitalize",
  fontSize: "36px",
  color: "#133a27",
  marginTop: "20px",
  marginBottom: "0",
  letterSpacing: "1.5px",
}}
>Product Highlights</h2>
            <p className="mt-2 max-w-5xl mx-auto text-[#6b7f7a] text-sm sm:text-base px-2"style={{marginTop:"12px"}}>
              Each book and album is carefully designed with the finest materials, ensuring clarity and durability for
              years to come.
            </p>
          </div>
          
            <div className="relative flex flex-col items-center">
              <img
                src={src}
                alt="Premium photo album"
                className="w-full max-w-sm sm:max-w-md rounded-1xl"
                style={{maxWidth:"50%", margin: "0 auto", marginLeft: "0rem",
  marginRight: "0rem",}}
              />
              
              <div className="mt-6 grid w-full grid-cols-2 gap-3 text-xs text-[#133a27] md:hidden">
                {['Fade-proof', 'Build to last', 'Ultra 4K HD print', 'Premium hard cover', 'Vibrant details', 'Spill-proof'].map((label) => (
                  <div key={label} className="rounded-lg bg-[#f4efdc] px-3 py-2 text-center shadow-sm">
                    {label}
                  </div>
                ))}
              </div>
            
            <div className="space-y-5 text-center lg:text-left">              
              
            </div>
          </div>
        </section>
        <section className="bg-[#fafafa] py-16 px-4 sm:px-6 border-b border-gray-200"style={{  paddingTop: "3rem",
  paddingBottom: "4rem",
  marginBlock: "-3rem",
  marginLeft: "-11.25rem",
  marginRight: "-11.25rem",}}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-6">
            <div className="text-center px-4">
              <div className="flex justify-center mb-6">
                <svg className="w-12 h-12 text-[#133a27]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
              <h3 className="text-[#133a27] font-bold text-xl mb-2">Pricing</h3>
              <p className="text-[#6b7f7a] text-sm">Starting from Rs. 1999/-</p>
            </div>

            <div className="text-center px-4 sm:border-l sm:border-r sm:border-gray-300">
              <div className="flex justify-center mb-6">
               <i
  className="fa fa-book text-[#133a27]"
  aria-hidden="true"
  style={{ fontSize: "48px" }}
></i>

              </div>
              <h3 className="text-[#133a27] font-bold text-xl mb-2">Book Sizes</h3>
              <p className="text-[#6b7f7a] text-sm">Multiple standard options and custom sizes 8x8 & 10x10 inches</p>
            </div>

            <div className="text-center px-4">
              <div className="flex justify-center mb-6">
                <i className="fa-solid fa-file-lines text-[#133a27] text-5xl"></i>

              </div>
              <h3 className="text-[#133a27] font-bold text-xl mb-2">No. of Pages</h3>
              <p className="text-[#6b7f7a] text-sm">20 to 30 pages suitable to your needs.</p>
            </div>
          </div>
        </section>

        <section className="rounded-1xl bg-gradient-to-br from-[#f8efe0] via-[#f6f3ea] to-[#f4efdc] px-6 py-10 shadow-lg shadow-[#133a27]/10 sm:px-8 lg:px-10" style={  {paddingTop: "4rem",
  paddingBottom: "2.5rem",
  marginBlock: "3rem",
  marginBottom:"-3rem",
  marginLeft: "-11.25rem",
  marginRight: "-11.25rem",}}>
          <div className="text-center space-y-6">
            <h3 className="text-xs sm:text-sm uppercase tracking-[0.3em] text-[#6b7f7a]"style={{
  textTransform: "capitalize",
  letterSpacing: "2px",
  fontSize: "22px",
  color: "#23231e",
  position: "relative",
  fontFamily: "Pacifico, cursive",
}}
>Why Choose Us</h3>

            <h2 className="text-2xl sm:text-3xl font-serif text-[#133a27]"style={{
  fontWeight: 500,
  textTransform: "capitalize",
  fontSize: "36px",
  color: "#133a27",
  marginTop: "20px",
  marginBottom: "0",
  letterSpacing: "1.5px",
}}
>Because Every Bond Deserves A Forever</h2>
<span className="shadow-title"style={{
  paddingTop: "137%",
  left: "50%",
  display: "block",
  fontSize: "100px",
  position: "absolute",
  transform: "translate(-50%, -50%)",
  fontFamily: '"Pacifico", cursive',
  color: "rgba(34, 34, 34, 0.05)",
  paddingLeft: "0rem",
  
}}
>Choose</span>
            <p className="mx-auto max-w-8xl text-[#6b7f7a] leading-relaxed text-flex-wrap sm:text-base px-2"style={{marginTop:"12px"}}>
              Memories matter because they hold the feelings and bonds that make life rich. Every keepsake created here is
              a blend of design, care, and emotion, crafted with a genuine understanding of what makes your story unique.
              Cherish your relationships and milestones with albums that truly reflect the authenticity of each connection,
              preserving them for generations to come.Your relationships are irreplaceable, and so are the memories you&apos;ve built together. We capture those feelings in
              a way that&apos;s as authentic and lasting as the connections themselves.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <button
                className="inline-flex items-center gap-2 rounded-full bg-[#133a27] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#133d2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27]"
                type="button"
                style={{fontSize: "18px",
  color: "#ffffff",
  fontWeight: 500,
  padding: "14px 32px",
  transition: "all 0.5s",
  textTransform: "capitalize",
  position: "relative",
  cursor: "pointer",
  textAlign: "center",
  border: "none",
  borderRadius: "50px",
  background: "#23231e",
  boxShadow: "0 3px 24px rgba(0, 0, 0, 0.10)",}}
                onClick={onNavigateDesignBook}
              >
                Design Your Book
                <ArrowRight size={18} />
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-full border border-[#133a27] px-8 py-3 text-sm font-semibold text-[#133a27] transition-colors hover:bg-[#133a27] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27]"
                type="button"
                style={{fontSize: "18px",
  color: "#ffffff",
  fontWeight: 500,
  padding: "14px 32px",
  transition: "all 0.5s",
  textTransform: "capitalize",
  position: "relative",
  cursor: "pointer",
  textAlign: "center",
  border: "none",
  borderRadius: "50px",
  background: "#23231e",
  boxShadow: "0 3px 24px rgba(0, 0, 0, 0.10)",}}
                onClick={onNavigateDesignAlbum}
              >
                Design Your Album
                <ArrowRight size={18} />
              </button>
            </div>
            
          </div>
        </section>
      </div>
    </main>
  );
};

export default AboutPage;
