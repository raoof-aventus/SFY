
import src  from "../assets/sfy.webp";

  
 

const AboutPage = () => {
  return (
    <main id="mainabout" >
       <div className="about-area py-120 aboutPage-about-area-white"  >
            <div className="container">
                <div className="row align-items-center justify-content-center">
                   
                  <div className="col-md-10">
    <div className="about-right text-center">
        <div className="site-heading mb-3" data-aos="fade-up">
            <span className="site-title-tagline">About Us</span>
            <h2 className="site-title">
                Personalized Storybooks Crafted with Love
            </h2>
         
        </div>
        <p className="about-text" data-aos="fade-up">
        Every moment in life, big or small, is a story worth remembering. Here, those everyday joys and milestone chapters are delicately captured and transformed into keepsakes you’ll love to hold, share, and revisit. The goal is simple: to turn memories into tangible treasures that bring warmth and meaning into your life.
       
          
        </p>
       
     
    </div>
</div>

                </div>
            </div>
        </div>
      
        <div className="choose-area bg-dark py-120  aboutPage-about-area"  >
       
         <div className="container">
    <div className="row align-items-center justify-content-center">
       
        <div className="col-md-8">
            <div className="choose-content text-center">
                <div className="site-heading mb-3" data-aos="zoom-in">
                    <span className="site-title-tagline" > Books & Albums</span>
                    <h2 className="site-title ">
                       Product Highlights

                    </h2>
                   
                </div>
                <p className="" data-aos="zoom-in">
              Each book and album is carefully designed with the finest materials, ensuring 
              clarity and durability for years to come.
             
                </p>
                
            </div>
          
        </div>
        
         <div className="col-md-7">
           
            <div className="choose-img mt-3" data-aos="zoom-in">
                <img src={src} alt="Why Choose Us" />
            </div>
        </div>
    </div>
</div>

        </div>
        {/* <!-- choose area end --> */}

 
<section className="blog-area py-120  threePoint brandHighlights bg-white"  >
            <div className="container">
              
                <div className="desktopContent">
                     
               
                <div className="row ">
                    <div className="col-md-4">
                        <div className="brandHighlightsSection first-right">
                            <div className="brandImage">
                                <div className="">
                                    <picture>
                                         <i className="fas fa-tag fa-2x"></i>
                                    </picture>
                                    </div>
                                    </div>
                                    <div className="brandTitle">Pricing</div>
                                    <div className="brandDescription desktop">
                                     Starting from ₹2999/- and enjoy an exclusive 10% off on your first order!
                                    </div>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="brandHighlightsSection first-right">
                            <div className="brandImage">
                                <div className="">
                                    <picture>
                                      <i className="fas fa-book fa-2x"></i>
                                    </picture>
                                    </div>
                                    </div>
                                    <div className="brandTitle">Book Sizes</div>
                                    <div className="brandDescription desktop">
                                 Multiple standard & availabe in custom sizes 
8*8 & 10*10 Inches
                                    </div>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="brandHighlightsSection  ">
                            <div className="brandImage">
                                <div className="">
                                    <picture>
                                       <i className="fas fa-file-alt fa-2x "></i>
                                    </picture>
                                    </div>
                                    </div>
                                    <div className="brandTitle">No. of Pages</div>
                                    <div className="brandDescription desktop">
                              20 to 30 pages suitable to your needs.


                                    </div>
                        </div>
                    </div>
                   
                   
                </div>
                 </div>
            </div>
        </section>
 {/* <!-- choose area --> */}
        <div className="choose-area bg py-120" >
      
         <div className="container">
    <div className="row align-items-center justify-content-center">
       
        <div className="col-md-10 ">
            <div className="choose-content text-center">
                <div className="site-heading mb-3" data-aos="zoom-in">
                    <span className="site-title-tagline">Why Choose Us</span>
                    <h2 className="site-title ">
                       Because Every Bond Deserves a Forever
                    </h2>
                    <span className="shadow-title">Choose</span>
                </div>
              
                <p className=" mb-3" data-aos="zoom-in">
                   Memories matter because they hold the feelings and bonds that make life rich. Every keepsake created here is a blend of design, care, and emotion, crafted with a genuine understanding of what makes your story unique. Cherish your relationships and milestones with albums that truly reflect the authenticity of each connection, preserving them for generations to come. Your relationships are irreplaceable, and so are the memories you’ve built together. We capture those feelings in a way that’s as authentic and lasting as the connections themselves.
                    
                 
                      
                </p>
              
                <a className="theme-btn"
                 href="/design/book" 
                 data-aos="zoom-in">Design Your Book <i className="fa fa-arrow-right"></i></a>
                <a className="theme-btn theme-btn-one" href="/design" 
                data-aos="zoom-in">Design Your Album <i className="fa fa-arrow-right"></i></a>
            </div>
        </div>
    </div>
</div>

        </div>
    </main>
  );
};

export default AboutPage;
