import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BookPreview from './components/BookPreview';
import StepIndicator from './components/StepIndicator';
import { createInitialOrderData, OrderData, TOTAL_STEPS, TextPosition } from './types';
import { Step1 } from './steps/Step1';
import { Step2 } from './steps/Step2';
import { Step3 } from './steps/Step3';
import { Step4 } from './steps/Step4';
import { Step5 } from './steps/Step5';
import { Step6 } from './steps/Step6';
import { Step7 } from './steps/Step7';
import { useProjectDraftPersist, DraftRecord } from '../../hooks/useProjectDraftPersist';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';
import { useDesignActivityLogger } from '../../hooks/useDesignActivityLogger';
import { projectDraftsBaseUrl } from '../dashboardHelpers';
import { hydrateAssets, serializeAsset } from '../../types/media';
import {
  clearOccasionAnswers,
  loadOccasionAnswers,
  OccasionAnswersSnapshot,
} from '../../utils/designFlowAnswers';

type DesignBookPageProps = {
  onNavigateHome?: () => void;
};

type BookDraftPayload = {
  version?: string;
  step?: number;
  orderData?: Partial<OrderData>;
};

const parseBookDraftPayload = (rawPayload?: string | null): BookDraftPayload | null => {
  if (!rawPayload) {
    return null;
  }
  try {
    const parsed = JSON.parse(rawPayload);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (error) {
    console.warn('Failed to parse book draft payload', error);
    return null;
  }
};

export function DesignBookPage({ onNavigateHome }: DesignBookPageProps) {
  const [session] = useState<StoredUserSession | null>(() => loadUserSession());
  const [searchParams, setSearchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draftId');
  const initialDraftId = draftIdParam ? Number(draftIdParam) : null;
  const { persistDraft, registerDraft } = useProjectDraftPersist({
    projectType: 'book',
    userId: session?.id,
    initialDraftId: Number.isFinite(initialDraftId) ? initialDraftId : null,
  });
  const [orderData, setOrderData] = useState<OrderData>(() => createInitialOrderData());
  const [currentStep, setCurrentStep] = useState(1);
  const [furthestStep, setFurthestStep] = useState(1);
  const [isLoadingDraft, setLoadingDraft] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const autosaveEnabled = Boolean(session?.id);
  const lastSavedRef = useRef<string>('');
  const [hasAutoLoadedLatestDraft, setHasAutoLoadedLatestDraft] = useState(false);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState<OccasionAnswersSnapshot | null>(() =>
    loadOccasionAnswers()
  );
  const logBookActivity = useDesignActivityLogger('book', session?.id);
  const bookNavigationRef = useRef<{ method: string; from: number; to: number; metadata?: Record<string, unknown> } | null>(null);
  const bookPreviousStepRef = useRef<number>(currentStep);
  const clampBookStep = useCallback((value: number) => Math.max(1, Math.min(value, TOTAL_STEPS)), []);

  const recordBookStepChange = useCallback(
    (targetStep: number, method: string, metadata?: Record<string, unknown>) => {
      setCurrentStep((previous) => {
        if (previous === targetStep) {
          return previous;
        }
        bookNavigationRef.current = {
          method,
          from: previous,
          to: targetStep,
          metadata,
        };
        setFurthestStep((furthest) => Math.max(furthest, targetStep));
        return targetStep;
      });
    },
    []
  );

  const moveToBookStep = useCallback(
    (targetStep: number, method: string, metadata?: Record<string, unknown>) => {
      const normalized = clampBookStep(targetStep);
      recordBookStepChange(normalized, method, metadata);
    },
    [clampBookStep, recordBookStepChange]
  );

  useEffect(() => {
    if (bookPreviousStepRef.current === currentStep) {
      return;
    }
    const navigation = bookNavigationRef.current;
    const from = navigation?.from ?? bookPreviousStepRef.current;
    const to = navigation?.to ?? currentStep;
    const method = navigation?.method ?? 'programmatic';
    const skippedSteps = Math.max(0, Math.abs(to - from) - 1);
    logBookActivity('step_navigation', {
      from,
      to,
      method,
      skippedSteps,
      ...(navigation?.metadata ?? {}),
    });
    bookPreviousStepRef.current = currentStep;
    bookNavigationRef.current = null;
  }, [currentStep, logBookActivity]);

  const handleClearQuestionnaireAnswers = useCallback(() => {
    clearOccasionAnswers();
    setQuestionnaireAnswers(null);
  }, []);

  useEffect(() => {
    if (!session?.id || draftIdParam || hasAutoLoadedLatestDraft) {
      return;
    }
    setDraftError(null);
    setHasAutoLoadedLatestDraft(true);
    const controller = new AbortController();

    const fetchLatestDraft = async () => {
      try {
        const response = await fetch(
          `${projectDraftsBaseUrl}?userId=${session.id}&projectType=book&limit=1`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error('Unable to load your saved project.');
        }
        const drafts = (await response.json()) as DraftRecord[];
        if (!drafts.length) {
          return;
        }
        const [latest] = drafts;
        setSearchParams((previous) => {
          const next = new URLSearchParams(previous);
          next.set('draftId', String(latest.id));
          return next;
        }, { replace: true });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        console.warn('Failed to load latest book draft', error);
      }
    };

    void fetchLatestDraft();
    return () => controller.abort();
  }, [draftIdParam, hasAutoLoadedLatestDraft, session?.id, setSearchParams]);

  const updateOrderData = useCallback((updates: Partial<OrderData> | ((previous: OrderData) => Partial<OrderData>)) => {
    setOrderData((previous) => {
      const patch = typeof updates === 'function' ? updates(previous) : updates;
      return { ...previous, ...patch };
    });
  }, []);
  const handleTextPositionChange = useCallback(
    (target: 'title' | 'subtitle', position: TextPosition) => {
      if (target === 'title') {
        updateOrderData({ titlePosition: position });
      } else {
        updateOrderData({ subtitlePosition: position });
      }
    },
    [updateOrderData],
  );

  const goNext = useCallback(() => {
    moveToBookStep(currentStep + 1, 'next');
  }, [currentStep, moveToBookStep]);

  const goBack = useCallback(() => {
    if (currentStep === 1) {
      onNavigateHome?.();
      return;
    }
    moveToBookStep(currentStep - 1, 'back');
  }, [currentStep, moveToBookStep, onNavigateHome]);

  const handleStepClick = useCallback(
    (step: number) => {
      if (step <= furthestStep) {
        moveToBookStep(step, 'jump', { via: 'indicator' });
      }
    },
    [furthestStep, moveToBookStep],
  );

  useEffect(() => {
    if (!session?.id || !draftIdParam) {
      setDraftError(null);
      return;
    }
    const numericId = Number(draftIdParam);
    if (!Number.isFinite(numericId)) {
      setDraftError('Invalid draft reference.');
      return;
    }
    const controller = new AbortController();
    setLoadingDraft(true);
    setDraftError(null);
    fetch(`${projectDraftsBaseUrl}/${numericId}?userId=${session.id}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Unable to load your saved project.');
        }
        return response.json() as Promise<DraftRecord>;
      })
      .then((record) => {
        const payload = parseBookDraftPayload(record.payload);
        registerDraft(record.id, record.projectKey);
        if (payload?.orderData) {
          const { photos: serializedPhotos, ...rest } = payload.orderData as Partial<OrderData> & {
            photos?: ReturnType<typeof serializeAsset>[] | undefined;
          };
          setOrderData((previous) => ({
            ...previous,
            ...rest,
            photos: hydrateAssets(serializedPhotos ?? []),
          }));
        }
        if (payload?.step) {
          moveToBookStep(payload.step, 'resume');
        }
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        console.error('Failed to load book draft', error);
        setDraftError(error instanceof Error ? error.message : 'Unable to load saved project.');
      })
      .finally(() => {
        setLoadingDraft(false);
      });
    return () => controller.abort();
  }, [draftIdParam, moveToBookStep, registerDraft, session?.id]);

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
            questionnaireAnswers={questionnaireAnswers}
            onClearQuestionnaireAnswers={handleClearQuestionnaireAnswers}
            logActivity={logBookActivity}
          />
        );
    }
  }, [
    currentStep,
    goBack,
    goNext,
    orderData,
    updateOrderData,
    onNavigateHome,
    questionnaireAnswers,
    handleClearQuestionnaireAnswers,
  ]);

  const isFinalStep = currentStep === 7;
  const showBookPreview = !isFinalStep && currentStep !== 6;

  // const headerSubtitle = useMemo(() => {
  //   switch (currentStep) {
  //     // case 1:
  //     //   return 'Tell us about the special person receiving this keepsake.';
  //     case 2:
  //       return 'Pick the perfect size and page count for the story.';
  //     case 3:
  //       return 'Choose a cover colour that matches the mood.';
  //     case 4:
  //       return 'Add words and fonts that bring the story to life.';
  //     case 5:
  //       return 'Review all of your selections before uploading photos.';
  //     case 6:
  //       return 'Upload the images that will appear throughout the book.';
  //     case 7:
  //     default:
  //       return 'Share delivery details so we can finalise your order.';
  //   }
  // }, [currentStep]);

  useEffect(() => {
    if (!autosaveEnabled) {
      return;
    }
    const sanitizedPhotos = orderData.photos.map(serializeAsset);
    const payload = {
      version: 'book/v1',
      step: currentStep,
      orderData: {
        ...orderData,
        photos: sanitizedPhotos,
      },
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastSavedRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      const coverImageCandidate = sanitizedPhotos.find((photo) => photo.remoteUrl || photo.url);
      const savePromise = persistDraft({
        step: currentStep,
        title: orderData.customTitle || orderData.recipientName || 'Untitled Book',
        coverImageUrl: coverImageCandidate?.remoteUrl || coverImageCandidate?.url || null,
        payload,
      });
      if (savePromise) {
        savePromise
          .then(() => {
            lastSavedRef.current = serialized;
          })
          .catch((error) => {
            console.warn('Autosave failed', error);
          });
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [autosaveEnabled, currentStep, orderData, persistDraft]);

  if (isLoadingDraft) {
    return (
      <main className="min-h-screen bg-[#f4efdc] flex items-center justify-center px-4 py-10">
        <p className="text-sm text-[#133a27]">Loading your saved book design...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4efdc] py-2 px-4 sm:px-6">
      <div className="mx-auto max-w-8xl space-y-3" style={{marginLeft: "80px", marginRight: "40px"}}>
        {!autosaveEnabled && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900">
            Login to your account to autosave progress and resume this book later.
          </div>
        )}
        {draftError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800 flex flex-wrap items-center gap-3">
            <span>{draftError}</span>
            <button
              type="button"
              onClick={() => {
                setDraftError(null);
                registerDraft(null, null);
              }}
              className="rounded-full border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700"
            >
              Start new project
            </button>
          </div>
        )}
        <header className="space-y-2 text-center">
          
          {/* <p className="text-sm sm:text-base text-[#53605e]" style={{ fontFamily: 'cursive' }}>
            {headerSubtitle}
          </p> */}
        </header>



<div className="container">
  <div className="row">

    {/* LEFT – Step Indicator (desktop only) */}
    {!isFinalStep && (
      <div className="col-12 col-lg-3 mobile-hide">
        <StepIndicator
          currentStep={currentStep}
          maxEnabledStep={furthestStep}
          onStepClick={handleStepClick}
        />
      </div>
    )}

    {/* CENTER – Step content */}
    <div
        className={`
    col-12
    ${
      currentStep === 7
        ? "col-lg-12"
        : showBookPreview
        ? "col-lg-6"
        : "col-lg-9"
    }
    d-flex
    justify-content-center
    mobile-order-2
    mobile-full
    mobile-mt
  `}
    >
      {stepContent}
    </div>

    {/* RIGHT – Book Preview */}
    {showBookPreview && (
      <div
        className={`
          col-12
          col-lg-3
          d-flex 
          justify-content-center 
          mobile-order-1 
          mobile-full
          mobile-mb
        `}
      >
        <BookPreview
          orderData={orderData}
          currentStep={currentStep}
          onUpdateTextPosition={handleTextPositionChange}
        />
      </div>
    )}

  </div>
</div>




      </div>
    </main>
  );
}

export default DesignBookPage;
