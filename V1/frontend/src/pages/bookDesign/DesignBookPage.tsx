import { useCallback, useMemo, useState } from 'react';
import BookPreview from './components/BookPreview';
import StepIndicator from './components/StepIndicator';
import { createInitialOrderData, OrderData, TOTAL_STEPS } from './types';
import { Step1 } from './steps/Step1';
import { Step2 } from './steps/Step2';
import { Step3 } from './steps/Step3';
import { Step4 } from './steps/Step4';
import { Step5 } from './steps/Step5';
import { Step6 } from './steps/Step6';
import { Step7 } from './steps/Step7';

type DesignBookPageProps = {
  onNavigateHome?: () => void;
};

export function DesignBookPage({ onNavigateHome }: DesignBookPageProps) {
  const [orderData, setOrderData] = useState<OrderData>(() => createInitialOrderData());
  const [currentStep, setCurrentStep] = useState(1);
  const [furthestStep, setFurthestStep] = useState(1);

  const updateOrderData = useCallback((updates: Partial<OrderData>) => {
    setOrderData((previous) => ({ ...previous, ...updates }));
  }, []);

  const goNext = useCallback(() => {
    setCurrentStep((previous) => {
      const next = Math.min(previous + 1, TOTAL_STEPS);
      setFurthestStep((furthest) => Math.max(furthest, next));
      return next;
    });
  }, []);

  const goBack = useCallback(() => {
    setCurrentStep((previous) => {
      if (previous === 1) {
        onNavigateHome?.();
        return previous;
      }
      return Math.max(1, previous - 1);
    });
  }, [onNavigateHome]);

  const handleStepClick = useCallback(
    (step: number) => {
      if (step <= furthestStep) {
        setCurrentStep(step);
      }
    },
    [furthestStep],
  );

  const stepContent = useMemo(() => {
    switch (currentStep) {
      case 1:
        return <Step1 orderData={orderData} updateOrderData={updateOrderData} onNext={goNext} onBack={goBack} />;
      case 2:
        return <Step2 orderData={orderData} updateOrderData={updateOrderData} onNext={goNext} onBack={goBack} />;
      case 3:
        return <Step3 orderData={orderData} updateOrderData={updateOrderData} onNext={goNext} onBack={goBack} />;
      case 4:
        return <Step4 orderData={orderData} updateOrderData={updateOrderData} onNext={goNext} onBack={goBack} />;
      case 5:
        return <Step5 orderData={orderData} onNext={goNext} onBack={goBack} />;
      case 6:
        return <Step6 orderData={orderData} updateOrderData={updateOrderData} onNext={goNext} onBack={goBack} />;
      case 7:
      default:
        return (
          <Step7
            orderData={orderData}
            updateOrderData={updateOrderData}
            onBack={goBack}
            onNavigateHome={onNavigateHome}
          />
        );
    }
  }, [currentStep, goBack, goNext, orderData, updateOrderData]);

  const headerSubtitle = useMemo(() => {
    switch (currentStep) {
      case 1:
        return 'Tell us about the special person receiving this keepsake.';
      case 2:
        return 'Pick the perfect size and page count for the story.';
      case 3:
        return 'Choose a cover colour that matches the mood.';
      case 4:
        return 'Add words and fonts that bring the story to life.';
      case 5:
        return 'Review all of your selections before uploading photos.';
      case 6:
        return 'Upload the images that will appear throughout the book.';
      case 7:
      default:
        return 'Share delivery details so we can finalise your order.';
    }
  }, [currentStep]);

  return (
    <main className="min-h-screen bg-[#f5f1e8] py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-10">
        <header className="space-y-2 text-center">
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#1a4d3f]" style={{ fontFamily: 'cursive' }}>
            Design Your Book
          </h1>
          <p className="text-sm sm:text-base text-[#53605e]" style={{ fontFamily: 'cursive' }}>
            {headerSubtitle}
          </p>
        </header>

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="lg:w-72 xl:w-80 shrink-0">
            <StepIndicator currentStep={currentStep} maxEnabledStep={furthestStep} onStepClick={handleStepClick} />
          </div>

          <div className="flex-1 flex flex-col-reverse xl:flex-row gap-8">
            <div className="flex-1 flex justify-center">{stepContent}</div>
            <div className="xl:w-96 shrink-0">
              <BookPreview orderData={orderData} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default DesignBookPage;
