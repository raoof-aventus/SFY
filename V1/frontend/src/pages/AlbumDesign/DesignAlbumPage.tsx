import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DesignAlbumProvider, serializeSelectedPhotos, useDesignAlbum, CoverInfo } from '../../context/DesignAlbumContext';
import { BuilderState } from './layouts';
import { DesignAlbumStep1 } from './Step1Design';
import { projectDraftsBaseUrl } from '../dashboardHelpers';
import DesignAlbumStep3 from './Step3Builder';
import Step4Preview from './Step4Preview';
import Step5AddToCart, { type AppliedCoupon } from './Step5AddToCart';
import Step6PaymentGateway from './Step6PaymentGateway';
import { CartItem, CheckoutFormData } from './types';
import { useProjectDraftPersist, DraftRecord } from '../../hooks/useProjectDraftPersist';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';
import { useDesignActivityLogger } from '../../hooks/useDesignActivityLogger';
import type { SerializableAsset } from '../../types/media';

type Step = 1 | 2 | 3 | 4 | 5 | 6;

type DesignAlbumPageProps = {
  onNavigateHome?: () => void;
  onChromeVisibilityChange?: (visible: boolean) => void;
};

type AlbumDraftPayload = {
  version?: string;
  step?: Step;
  coverInfo?: Partial<CoverInfo>;
  photos?: SerializableAsset[] | null;
  builderState?: BuilderState | null;
  resumePageId?: string | null;
  cartSnapshot?: CartItem[] | null;
  cartDiscount?: number;
  cartCoupon?: AppliedCoupon | null;
};

type DraftBootstrap = {
  coverInfo?: Partial<CoverInfo>;
  photos?: SerializableAsset[] | null;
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

const parseAlbumDraftPayload = (rawPayload?: string | null): AlbumDraftPayload | null => {
  if (!rawPayload) {
    return null;
  }
  try {
    const parsed = JSON.parse(rawPayload);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (error) {
    console.warn('Failed to parse album draft payload', error);
    return null;
  }
};

const DesignAlbumPage = ({ onNavigateHome, onChromeVisibilityChange }: DesignAlbumPageProps) => {
  const [session] = useState<StoredUserSession | null>(() => loadUserSession());
  const [searchParams, setSearchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draftId');
  const initialDraftId = draftIdParam ? Number(draftIdParam) : null;
  const { persistDraft, registerDraft, projectKey } = useProjectDraftPersist({
    projectType: 'album',
    userId: session?.id,
    initialDraftId: Number.isFinite(initialDraftId) ? initialDraftId : null,
  });
  const [sessionKey, setSessionKey] = useState(() => projectKey);
  useEffect(() => {
    setSessionKey(projectKey);
  }, [projectKey]);

  const [step, setStep] = useState<Step>(1);
  const [builderSnapshot, setBuilderSnapshot] = useState<BuilderState | null>(null);
  const [builderResetToken, setBuilderResetToken] = useState(0);
  const [resumePageId, setResumePageId] = useState<string | null>(null);
  const [cartSnapshot, setCartSnapshot] = useState<CartItem[] | null>(null);
  const [cartDiscount, setCartDiscount] = useState(0);
  const [cartCoupon, setCartCoupon] = useState<AppliedCoupon | null>(null);
  const [draftBootstrap, setDraftBootstrap] = useState<DraftBootstrap | null>(null);
  const [isLoadingDraft, setLoadingDraft] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [hasAutoLoadedLatestDraft, setHasAutoLoadedLatestDraft] = useState(false);
  const logAlbumActivity = useDesignActivityLogger('album', session?.id);
  const albumNavigationRef = useRef<{ method: string; from: Step; to: Step; metadata?: Record<string, unknown> } | null>(null);
  const albumPreviousStepRef = useRef<Step>(step);

  useEffect(() => {
    setHasAutoLoadedLatestDraft(false);
  }, [session?.id]);

  useEffect(() => {
    if (!session?.id || draftIdParam || hasAutoLoadedLatestDraft) {
      return;
    }
    setHasAutoLoadedLatestDraft(true);
    const controller = new AbortController();
    const loadLatestDraft = async () => {
      const response = await fetch(
        `${projectDraftsBaseUrl}?userId=${session.id}&projectType=album&limit=1`,
        { signal: controller.signal }
      );
      if (!response.ok) {
        throw new Error('Unable to load your saved project.');
      }
      const drafts = (await response.json()) as DraftRecord[];
      if (!drafts.length) {
        return;
      }
      const [latest] = drafts;
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set('draftId', String(latest.id));
          return next;
        },
        { replace: true }
      );
    };
    void loadLatestDraft().catch((error) => {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      console.warn('Failed to auto-load latest album draft', error);
    });
    return () => controller.abort();
  }, [draftIdParam, hasAutoLoadedLatestDraft, session?.id, setSearchParams]);

  const notifyChrome = useCallback(
    (nextStep: Step) => {
      onChromeVisibilityChange?.(nextStep < 3);
    },
    [onChromeVisibilityChange]
  );

  const recordStepNavigation = useCallback(
    (targetStep: Step, method: string, metadata?: Record<string, unknown>) => {
      setStep((previousStep) => {
        if (previousStep === targetStep) {
          return previousStep;
        }
        albumNavigationRef.current = {
          method,
          from: previousStep,
          to: targetStep,
          metadata,
        };
        return targetStep;
      });
    },
    []
  );

  const goToStep = useCallback(
    (targetStep: Step, method: string, metadata?: Record<string, unknown>) => {
      recordStepNavigation(targetStep, method, metadata);
      notifyChrome(targetStep);
    },
    [notifyChrome, recordStepNavigation]
  );

  useEffect(() => {
    if (albumPreviousStepRef.current === step) {
      return;
    }
    const navigation = albumNavigationRef.current;
    const from = navigation?.from ?? albumPreviousStepRef.current;
    const to = navigation?.to ?? step;
    const method = navigation?.method ?? 'programmatic';
    const skippedSteps = Math.max(0, Math.abs(to - from) - 1);
    logAlbumActivity('step_navigation', {
      from,
      to,
      method,
      skippedSteps,
      ...(navigation?.metadata ?? {}),
    });
    albumPreviousStepRef.current = step;
    albumNavigationRef.current = null;
  }, [logAlbumActivity, step]);

  const handleRestart = useCallback(() => {
    goToStep(1, 'restart');
    registerDraft(null, null);
    setBuilderSnapshot(null);
    setBuilderResetToken((token) => token + 1);
    setResumePageId(null);
    setCartSnapshot(null);
    setCartDiscount(0);
    setCartCoupon(null);
    setDraftBootstrap(null);
    setDraftError(null);
  }, [goToStep, registerDraft]);

  const handleNavigateHome = useCallback(() => {
    onNavigateHome?.();
    handleRestart();
  }, [handleRestart, onNavigateHome]);

  useEffect(() => {
    if (!session?.id || !draftIdParam) {
      setDraftBootstrap(null);
      setDraftError(null);
      return;
    }
    const numericDraftId = Number(draftIdParam);
    if (!Number.isFinite(numericDraftId)) {
      setDraftError('Invalid draft reference.');
      return;
    }
    const controller = new AbortController();
    setLoadingDraft(true);
    setDraftError(null);
    fetch(`${projectDraftsBaseUrl}/${numericDraftId}?userId=${session.id}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Unable to load your saved project.');
        }
        return response.json() as Promise<DraftRecord>;
      })
      .then((record) => {
        const payload = parseAlbumDraftPayload(record.payload);
        registerDraft(record.id, record.projectKey);
        setSessionKey(record.projectKey);
        setDraftBootstrap({
          coverInfo: payload?.coverInfo,
          photos: payload?.photos ?? null,
        });
        const allowedSteps: Step[] = [1, 2, 3, 4, 5, 6];
        const nextStep = payload?.step && allowedSteps.includes(payload.step as Step) ? (payload.step as Step) : 1;
        goToStep(nextStep, 'resume');
        setBuilderSnapshot(payload?.builderState ?? null);
        setBuilderResetToken((token) => token + 1);
        setResumePageId(payload?.resumePageId ?? null);
        setCartSnapshot(payload?.cartSnapshot ?? null);
        setCartDiscount(payload?.cartDiscount ?? 0);
        setCartCoupon(payload?.cartCoupon ?? null);
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        console.error('Failed to load draft', error);
        setDraftError(error instanceof Error ? error.message : 'Unable to load saved project.');
      })
      .finally(() => {
        setLoadingDraft(false);
      });
    return () => controller.abort();
  }, [draftIdParam, goToStep, registerDraft, session?.id]);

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
      goToStep(targetStep, 'preview_opened');
      logAlbumActivity('preview_opened', { fromStep: 3, toStep: targetStep });
    },
    [goToStep, logAlbumActivity]
  );

  const handleEditFromPreview = useCallback(
    (pageId?: string, _mode?: 'layout' | 'image' | 'text') => {
      setResumePageId(pageId ?? builderSnapshot?.activePageId ?? null);
      setBuilderResetToken((token) => token + 1);
      goToStep(3, 'return_from_preview', { pageId });
      logAlbumActivity('returned_to_builder', { pageId });
    },
    [builderSnapshot?.activePageId, goToStep, logAlbumActivity]
  );

  const handleProceedToCart = useCallback(() => {
    if (!builderSnapshot) {
      return;
    }
    goToStep(5, 'cart_review');
    logAlbumActivity('cart_review', { totalPages: builderSnapshot.pages.length });
  }, [builderSnapshot, goToStep, logAlbumActivity]);

  const handleCartProceedToCheckout = useCallback(
    (cart: CartItem[], discount: number, appliedCoupon: AppliedCoupon | null) => {
      setCartSnapshot(cart);
      setCartDiscount(discount);
      setCartCoupon(appliedCoupon);
      goToStep(6, 'checkout_started', { cartSize: cart.length, discount });
      logAlbumActivity('checkout_started', { cartSize: cart.length, discount });
    },
    [goToStep, logAlbumActivity]
  );

  const handleBackToPreview = useCallback(() => {
    goToStep(4, 'return_to_preview');
    logAlbumActivity('returned_to_preview');
  }, [goToStep, logAlbumActivity]);

  const handleBackToCart = useCallback(() => {
    goToStep(5, 'return_to_cart');
    logAlbumActivity('returned_to_cart');
  }, [goToStep, logAlbumActivity]);

  const handleCheckoutComplete = useCallback(
    (form: CheckoutFormData) => {
      console.info('Checkout submitted', { cart: cartSnapshot, form, album: builderSnapshot });
      logAlbumActivity('checkout_completed', {
        items: cartSnapshot?.length ?? 0,
        discount: cartDiscount,
        paymentProvider: form.paymentProvider ?? 'unknown',
      });
    },
    [builderSnapshot, cartDiscount, cartSnapshot, logAlbumActivity]
  );

  let content: JSX.Element;
  const missingPreview = (
    <div className="min-h-screen bg-[#f4efdc] flex flex-col items-center justify-center gap-4">
      <p className="text-sm text-[#6b7f7a]">Preview unavailable. Please return to the editor.</p>
      <button
        type="button"
        onClick={() => handleEditFromPreview()}
        className="inline-flex items-center justify-center rounded-full border border-[#d7e3db] px-5 py-2 text-sm font-semibold text-[#133a27] transition hover:-translate-y-0.5 hover:border-[#133a27]"
      >
        Back to editor
      </button>
    </div>
  );

  if (step === 1) {
    content = (
      <DesignAlbumStep1
        onNavigateNext={() => {
          logAlbumActivity('cover_completed', { step: 1 });
          goToStep(3, 'cover_complete');
        }}
      />
    );
  } else if (step === 3) {
    content = (
      <DesignAlbumStep3
        key={`step3-${builderResetToken}`}
        onNavigateBack={() => goToStep(1, 'exit_builder')}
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
        logActivity={logAlbumActivity}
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
        appliedCoupon={cartCoupon}
        onBackToCart={handleBackToCart}
        onPlaceOrder={handleCheckoutComplete}
        logActivity={logAlbumActivity}
      />
    ) : (
      missingPreview
    );
  } else {
    content = missingPreview;
  }

  if (isLoadingDraft) {
    return (
      <main className="min-h-screen bg-[#f4efdc] flex items-center justify-center px-4 py-10">
        <p className="text-sm text-[#133a27]">Loading your saved project...</p>
      </main>
    );
  }

  const autosaveEnabled = Boolean(session?.id);

  return (
    <DesignAlbumProvider
      key={sessionKey}
      initialCoverInfo={draftBootstrap?.coverInfo}
      initialPhotos={draftBootstrap?.photos ?? null}
    >
      <AlbumAutosaveBridge
        autosaveEnabled={autosaveEnabled}
        builderSnapshot={builderSnapshot}
        cartDiscount={cartDiscount}
        cartSnapshot={cartSnapshot}
        persistDraft={persistDraft}
        resumePageId={resumePageId}
        step={step}
      />
      {!autosaveEnabled && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm px-4 py-3">
          Login to your account to enable autosave and resume your album later.
        </div>
      )}
      {draftError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm px-4 py-3 flex flex-wrap items-center gap-3">
          <span>{draftError}</span>
          <button
            type="button"
            onClick={handleRestart}
            className="rounded-full border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700"
          >
            Start a new project
          </button>
        </div>
      )}
      {content}
    </DesignAlbumProvider>
  );
};

type AlbumAutosaveBridgeProps = {
  step: Step;
  builderSnapshot: BuilderState | null;
  resumePageId: string | null;
  cartSnapshot: CartItem[] | null;
  cartDiscount: number;
  cartCoupon: AppliedCoupon | null;
  persistDraft: ReturnType<typeof useProjectDraftPersist>['persistDraft'];
  autosaveEnabled: boolean;
};

const AlbumAutosaveBridge = ({
  step,
  builderSnapshot,
  resumePageId,
  cartSnapshot,
  cartDiscount,
  cartCoupon,
  persistDraft,
  autosaveEnabled,
}: AlbumAutosaveBridgeProps) => {
  const { coverInfo, photos } = useDesignAlbum();
  const lastPayloadRef = useRef<string>('');

  useEffect(() => {
    if (!autosaveEnabled) {
      return;
    }
    const payload = {
      version: 'album/v1',
      step,
      coverInfo,
      photos: serializeSelectedPhotos(photos),
      builderState: builderSnapshot,
      resumePageId,
      cartSnapshot,
      cartDiscount,
      cartCoupon,
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastPayloadRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      const savePromise = persistDraft({
        step,
        title: coverInfo.albumTitle || 'Untitled Album',
        coverImageUrl: coverInfo.coverPhotoRemoteUrl || coverInfo.coverPhoto,
        payload,
      });
      if (savePromise) {
        savePromise
          .then(() => {
            lastPayloadRef.current = serialized;
          })
          .catch((error) => {
            console.warn('Autosave failed', error);
          });
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [autosaveEnabled, builderSnapshot, cartCoupon, cartDiscount, cartSnapshot, coverInfo, persistDraft, photos, resumePageId, step]);

  return null;
};

export default DesignAlbumPage;
