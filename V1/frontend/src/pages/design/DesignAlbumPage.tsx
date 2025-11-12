import { useCallback, useEffect, useState } from 'react';
import { DesignAlbumProvider } from '../../context/DesignAlbumContext';
import { BuilderState } from './layouts';
import { DesignAlbumStep1 } from './Step1Design';

import DesignAlbumStep3 from './Step3Builder';
import Step4Preview from './Step4Preview';
import Step5AddToCart from './Step5AddToCart';
import Step6PaymentGateway from './Step6PaymentGateway';
import { CartItem, CheckoutFormData } from './types';

type Step = 1 | 2 | 3 | 4 | 5 | 6;

type DesignAlbumPageProps = {
  onNavigateHome?: () => void;
  onChromeVisibilityChange?: (visible: boolean) => void;
};

const cloneState = (state: BuilderState | null): BuilderState | null => {
  if (!state) {
    return null;
  }
  return {
    zoom: state.zoom,
    activePageId: state.activePageId,
    pages: state.pages.map((page) => ({
      ...page,
      slots: page.slots.map((slot) => ({ ...slot })),
    })),
  };
};

const DesignAlbumPage = ({ onNavigateHome, onChromeVisibilityChange }: DesignAlbumPageProps) => {
  const [step, setStep] = useState<Step>(1);
  const [sessionKey, setSessionKey] = useState(() => crypto.randomUUID?.() ?? Math.random().toString(16).slice(2));
  const [builderSnapshot, setBuilderSnapshot] = useState<BuilderState | null>(null);
  const [builderResetToken, setBuilderResetToken] = useState(0);
  const [resumePageId, setResumePageId] = useState<string | null>(null);
  const [cartSnapshot, setCartSnapshot] = useState<CartItem[] | null>(null);
  const [cartDiscount, setCartDiscount] = useState(0);

  const notifyChrome = useCallback(
    (nextStep: Step) => {
      onChromeVisibilityChange?.(nextStep < 3);
    },
    [onChromeVisibilityChange]
  );

  const handleRestart = useCallback(() => {
    setStep(1);
    setSessionKey(crypto.randomUUID?.() ?? Math.random().toString(16).slice(2));
    setBuilderSnapshot(null);
    setBuilderResetToken((token) => token + 1);
    setResumePageId(null);
    setCartSnapshot(null);
    setCartDiscount(0);
    notifyChrome(1);
  }, [notifyChrome]);

  const handleNavigateHome = useCallback(() => {
    onNavigateHome?.();
    handleRestart();
  }, [handleRestart, onNavigateHome]);

  useEffect(() => {
    notifyChrome(step);
  }, [notifyChrome, step]);

  const handleBuilderStateChange = useCallback((state: BuilderState) => {
    setBuilderSnapshot(cloneState(state));
    setResumePageId(null);
  }, []);

  const handlePreviewOrFinish = useCallback(
    (state: BuilderState, targetStep: Step) => {
      const snapshot = cloneState(state);
      setBuilderSnapshot(snapshot);
      setResumePageId(snapshot?.activePageId ?? null);
      setStep(targetStep);
      notifyChrome(targetStep);
    },
    [notifyChrome]
  );

  const handleEditFromPreview = useCallback(
    (pageId?: string, _mode?: 'layout' | 'image' | 'text') => {
      setResumePageId(pageId ?? builderSnapshot?.activePageId ?? null);
      setStep(3);
      setBuilderResetToken((token) => token + 1);
      notifyChrome(3);
    },
    [builderSnapshot?.activePageId, notifyChrome]
  );

  const handleProceedToCart = useCallback(() => {
    if (!builderSnapshot) {
      return;
    }
    setStep(5);
    notifyChrome(5);
  }, [builderSnapshot, notifyChrome]);

  const handleCartProceedToCheckout = useCallback(
    (cart: CartItem[], discount: number) => {
      setCartSnapshot(cart);
      setCartDiscount(discount);
      setStep(6);
      notifyChrome(6);
    },
    [notifyChrome]
  );

  const handleBackToPreview = useCallback(() => {
    setStep(4);
    notifyChrome(4);
  }, [notifyChrome]);

  const handleBackToCart = useCallback(() => {
    setStep(5);
    notifyChrome(5);
  }, [notifyChrome]);

  const handleCheckoutComplete = useCallback(
    (form: CheckoutFormData) => {
      console.info('Checkout submitted', { cart: cartSnapshot, form, album: builderSnapshot });
      handleNavigateHome();
    },
    [builderSnapshot, cartSnapshot, handleNavigateHome]
  );

  let content: JSX.Element;
  const missingPreview = (
    <div className="min-h-screen bg-[#f5f1e8] flex flex-col items-center justify-center gap-4">
      <p className="text-sm text-[#6b7f7a]">Preview unavailable. Please return to the editor.</p>
      <button
        type="button"
        onClick={() => handleEditFromPreview()}
        className="inline-flex items-center justify-center rounded-full border border-[#d7e3db] px-5 py-2 text-sm font-semibold text-[#1a4d3a] transition hover:-translate-y-0.5 hover:border-[#1a4d3a]"
      >
        Back to editor
      </button>
    </div>
  );

  if (step === 1) {
    content = <DesignAlbumStep1 onNavigateNext={() => setStep(3)} />;
  } else if (step === 3) {
    content = (
      <DesignAlbumStep3
        key={`step3-${builderResetToken}`}
        onNavigateBack={() => setStep(1)}
        onNavigateHome={handleNavigateHome}
        onPreview={(state) => handlePreviewOrFinish(state, 4)}
        onFinish={(state) => handlePreviewOrFinish(state, 4)}
        onStateChange={handleBuilderStateChange}
        initialState={builderSnapshot}
        initialActivePageId={resumePageId}
      />
    );
  } else if (step === 4) {
    content = builderSnapshot ? (
      <Step4Preview
        builderState={builderSnapshot}
        onBackToBuilder={() => handleEditFromPreview()}
        onEditPage={(pageId, mode) => handleEditFromPreview(pageId, mode)}
        onProceedToCart={handleProceedToCart}
      />
    ) : (
      missingPreview
    );
  } else if (step === 5) {
    content = builderSnapshot ? (
      <Step5AddToCart
        builderState={builderSnapshot}
        initialCart={cartSnapshot}
        initialDiscount={cartDiscount}
        onBackToPreview={handleBackToPreview}
        onEditDesign={() => handleEditFromPreview()}
        onProceedToCheckout={handleCartProceedToCheckout}
      />
    ) : (
      missingPreview
    );
  } else if (step === 6) {
    content = builderSnapshot ? (
      <Step6PaymentGateway
        builderState={builderSnapshot}
        cartItems={cartSnapshot ?? []}
        discountValue={cartDiscount}
        onBackToCart={handleBackToCart}
        onPlaceOrder={handleCheckoutComplete}
      />
    ) : (
      missingPreview
    );
  } else {
    content = missingPreview;
  }

  return <DesignAlbumProvider key={sessionKey}>{content}</DesignAlbumProvider>;
};

export default DesignAlbumPage;
