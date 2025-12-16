import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';

type FaqsPageProps = {
  onNavigateHome: () => void;
};

const faqs = [
  {
    question: 'Can I add my own photos and words?',
    answer:
      'Yes! Everything is customizable—you decide exactly what goes in',
  },
  {
    question: 'How long does it take to receive my order?',
    answer:
      'On average, 7–10 business days, depending on customization and location.',
  },
  {
    question: 'What makes Stories for You unique?',
    answer:
      'We blend premium printing, thoughtful design, and your personal memories into creations that will remain meaningful for years to come.',
  },
  {
    question: 'Is there a limit to the number of photos I can include?',
    answer:
      'The number of photos depends on the number of pages. Each album can include up to approximately 70 photos.',
  },
  {
    question: 'How Can an album preserve memories forever?',
    answer:
      'Photos on a phone may fade with time, but an album you can hold in your hands keeps your memories alive for generations.',
  },
  {
    question: 'What if I want to make changes after placing the order?',
    answer:
      'Once you place the order, our team will connect with you. At that time, you can share any changes or updates you’d like, and we’ll make sure to incorporate them.',
  },
  {
    question: 'Is my payment information safe?',
    answer:
      'Yes, all payments are processed through trusted, encrypted gateways. We do not store your card or payment details.',
  },
];

const FaqsPage = ({ onNavigateHome }: FaqsPageProps) => {
  const [openIndex, setOpenIndex] = useState(0);

  const toggleIndex = (index: number) => {
    setOpenIndex((prev) => (prev === index ? -1 : index));
  };

  return (
    <main id="faqs" className="bg-[#f4efdc] py-16 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-12">
        <header className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-serif text-[#133a27]">Frequently Asked Questions</h1>
          <p className="text-sm sm:text-base text-[#6b7f7a] max-w-2xl mx-auto px-2">
            Find quick answers to the questions we hear most. If you need more help, our team is just a message away.
          </p>
        </header>

        <section className="grid gap-4 md:grid-cols-2">
          {faqs.map(({ question, answer }, index) => {
            const isOpen = index === openIndex;
            return (
              <div key={question} className="rounded-2xl bg-white shadow-sm shadow-[#133a27]/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleIndex(index)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-semibold text-[#133a27]"
                style={{
    borderRadius: "8px",
    background: "transparent",
    fontWeight: 640,
    fontFamily: '"Playfair Display", serif',
    fontSize: "18px",
    color: "rgb(19, 58, 39)",
    boxShadow: "none",
    padding: "7px 20px",
    cursor: "pointer",
  }}>
                  <span>{question}</span>
                  {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                </button>
                {isOpen && <p className="px-6 pt-1 pb-1 text-sm leading-relaxed text-[#6b7f7a] sm:px-10 block">{answer}</p>}
              </div>
            );
          })}
        </section>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-sm font-semibold text-[#133a27] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] rounded-full px-4 py-2"
          >
            Back to Home
          </button>
        </div>
      </div>
    </main>
  );
};

export default FaqsPage;
