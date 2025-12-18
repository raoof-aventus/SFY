import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDesignAlbum } from '../../context/DesignAlbumContext';
import LeftSidebar from './LeftSidebar';
import MainCanvas from './MainCanvas';
import OrganizePages from './OrganizePages';
import PageNavigation from './PageNavigation';
import RightSidebar from './RightSidebar';
import Step3Header from './Step3Header';
import { UploadedImage, ViewMode } from './types';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';
import {
  AlbumPage,
  AlbumSlot,
  BuilderState,
  LayoutTemplateId,
  createInitialBuilderState,
  getLayoutTemplate,
} from './layouts';
import { SquareImageUploader } from './imageUtils';
import { getTotalPages } from './constants';

type Step3Props = {
  onNavigateBack: () => void;
  onNavigateHome: () => void;
  onFinish: (state: BuilderState) => void;
  onPreview: (state: BuilderState) => void;
  onStateChange?: (state: BuilderState) => void;
  initialState?: BuilderState | null;
  initialActivePageId?: string | null;
};

type UploadQueueItem = {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
};

const FRONT_COVER_PAGE_ID = 'front-cover';
const BACK_COVER_PAGE_ID = 'back-cover';
const LOCKED_PAGE_IDS = new Set([FRONT_COVER_PAGE_ID, BACK_COVER_PAGE_ID]);
const isLockedPage = (pageId: string) => LOCKED_PAGE_IDS.has(pageId);
const isFrontCover = (pageId: string) => pageId === FRONT_COVER_PAGE_ID;

const LEFT_WIDTH_STORAGE_KEY = 'design-builder:left-width';
const RIGHT_WIDTH_STORAGE_KEY = 'design-builder:right-width';
const DEFAULT_LEFT_WIDTH = 288;
const DEFAULT_RIGHT_WIDTH = 320;
const clampSidebarWidth = (value: number) => Math.min(420, Math.max(240, Math.round(value)));

const cloneSlot = (slot: AlbumSlot): AlbumSlot => ({
  ...slot,
  offsetX: slot.offsetX ?? 0,
  offsetY: slot.offsetY ?? 0,
});

const resetSlotTransforms = (slot: AlbumSlot) => {
  slot.zoom = 1;
  slot.rotation = 0;
  slot.offsetX = 0;
  slot.offsetY = 0;
};

const clonePage = (page: AlbumPage): AlbumPage => ({
  ...page,
  slots: page.slots.map(cloneSlot),
});

const ensureCoverOrder = (pages: AlbumPage[]): AlbumPage[] => {
  const backCover = pages.find((page) => page.id === BACK_COVER_PAGE_ID);
  const frontCover = pages.find((page) => page.id === FRONT_COVER_PAGE_ID);
  const interiorPages = pages.filter(
    (page) => page.id !== BACK_COVER_PAGE_ID && page.id !== FRONT_COVER_PAGE_ID
  );
  const ordered: AlbumPage[] = [];
  if (backCover) ordered.push(backCover);
  if (frontCover) ordered.push(frontCover);
  ordered.push(...interiorPages);
  return ordered;
};

const cloneBuilderState = (state: BuilderState): BuilderState => ({
  zoom: state.zoom,
  activePageId: state.activePageId,
  pages: ensureCoverOrder(state.pages.map(clonePage)),
});

const refreshPageNames = (pages: AlbumPage[]): AlbumPage[] => {
  let counter = 1;
  return pages.map((page, index) => {
    if (index === 0) {
      return { ...page, name: 'Back Cover' };
    }
    if (index === 1) {
      return { ...page, name: 'Front Cover' };
    }
    const nextName = `Page ${counter}`;
    counter += 1;
    return { ...page, name: nextName };
  });
};

const SINGLE_LAYOUT_ID: LayoutTemplateId = 'single';
const singleTemplate = getLayoutTemplate(SINGLE_LAYOUT_ID);

const applySingleLayout = (page: AlbumPage): AlbumPage => ({
  ...page,
  layoutId: SINGLE_LAYOUT_ID,
  text: singleTemplate.slotCount === 1 ? 'Add a caption...' : page.text,
  slots: Array.from({ length: singleTemplate.slotCount }, (_, index) => ({
    id: `${page.id}-slot-${index + 1}`,
    imageId: null,
    zoom: 1,
    rotation: 0,
    offsetX: 0,
    offsetY: 0,
  })),
});

const createBlankPage = (pageNumber: number): AlbumPage => {
  const basePage: AlbumPage = {
    id: `custom-page-${Math.random().toString(16).slice(2)}`,
    name: `Page ${pageNumber}`,
    layoutId: SINGLE_LAYOUT_ID,
    background: '#ffffff',
    text: '',
    slots: [],
  };
  return applySingleLayout(basePage);
};

export const DesignAlbumStep3 = ({
  onNavigateBack,
  onNavigateHome,
  onFinish,
  onPreview,
  onStateChange,
  initialState,
  initialActivePageId,
}: Step3Props) => {
  const { coverInfo, photos, addPhotos, removePhoto, replacePhoto, updateCoverInfo } = useDesignAlbum();
  const replacementInputRef = useRef<HTMLInputElement | null>(null);
  const initialInteriorCount = Math.max(2, getTotalPages(coverInfo.selectedPages) - 2);
  const packagePages = getTotalPages(coverInfo.selectedPages);

  const [builderState, setBuilderState] = useState<BuilderState>(() => {
    if (initialState) {
      return cloneBuilderState(initialState);
    }
    const baseState = createInitialBuilderState(
      coverInfo.albumTitle,
      coverInfo.albumSubtitle,
      coverInfo.coverColor,
      initialInteriorCount
    );
    return {
      ...baseState,
      pages: baseState.pages.map((page, index) => (index <= 1 ? page : applySingleLayout(page))),
    };
  });
  const undoStack = useRef<BuilderState[]>([]);
  const redoStack = useRef<BuilderState[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [replacementTargetId, setReplacementTargetId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('large');
  const [isOrganizeOpen, setIsOrganizeOpen] = useState(false);
  const [leftSidebarWidth, setLeftSidebarWidth] = useState<number>(() => DEFAULT_LEFT_WIDTH);
  const [rightSidebarWidth, setRightSidebarWidth] = useState<number>(() => DEFAULT_RIGHT_WIDTH);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );

  const sidebarImages = useMemo<UploadedImage[]>(
    () =>
      photos.map((photo) => ({
        id: photo.id,
        image_url: photo.url,
        file_name: photo.originalFileName || photo.file?.name || 'Uploaded image',
      })),
    [photos]
  );

  const frontCoverPreview = useMemo<FrontCoverPreviewContent>(
    () => ({
      coverPhoto: coverInfo.coverPhoto,
      albumTitle: coverInfo.albumTitle,
      albumSubtitle: coverInfo.albumSubtitle,
      coverColor: coverInfo.coverColor,
      fontOption: coverInfo.selectedFont,
    }),
    [coverInfo.albumTitle, coverInfo.albumSubtitle, coverInfo.coverColor, coverInfo.coverPhoto, coverInfo.selectedFont]
  );

  const uploadProgress = useMemo(() => {
    if (uploadQueue.length === 0) {
      return 0;
    }
    const total = uploadQueue.reduce((sum, item) => sum + item.progress, 0);
    return Math.round(total / uploadQueue.length);
  }, [uploadQueue]);

  const activeIndex = useMemo(() => {
    const index = builderState.pages.findIndex((page) => page.id === builderState.activePageId);
    return index === -1 ? 0 : index;
  }, [builderState.activePageId, builderState.pages]);

  const activePage = builderState.pages[activeIndex] ?? null;
  const isActivePageLocked = Boolean(activePage && isLockedPage(activePage.id));
  const lockedSidebarCopy = useMemo(() => {
    if (!activePage || !isLockedPage(activePage.id)) {
      return null;
    }
    if (isFrontCover(activePage.id)) {
      return {
        title: 'Front cover locked',
        message: 'frontcover Design Fixed.',
      };
    }
    return {
      title: 'Back cover locked',
      message: 'Stories For You',
    };
  }, [activePage]);

  const activePageNumber = useMemo(() => {
    if (!activePage) {
      return null;
    }
    const match = activePage.name?.match(/Page\s+(\d+)/i);
    if (!match) {
      return null;
    }
    return Number(match[1]);
  }, [activePage]);

  const isPageTwoOrGreater = (activePageNumber ?? 0) > 1;

  const rightSidebarStyle = useMemo<CSSProperties | undefined>(() => {
    const style: CSSProperties = {};
    if (isDesktop) {
      style.width = rightSidebarWidth;
      style.minWidth = rightSidebarWidth;
      if (isPageTwoOrGreater) {
        style.borderLeftWidth = 0;
        style.borderRightWidth = 124;
      }
    }
    return Object.keys(style).length > 0 ? style : undefined;
  }, [isDesktop, rightSidebarWidth, isPageTwoOrGreater]);

  const notifyStateChange = useCallback(
    (state: BuilderState) => {
      onStateChange?.(cloneBuilderState(state));
    },
    [onStateChange]
  );

  useEffect(() => {
    notifyStateChange(builderState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setBuilderState((current) => {
      const draft = cloneBuilderState(current);
      const frontCover = draft.pages.find((page) => page.id === FRONT_COVER_PAGE_ID);
      if (frontCover) {
        frontCover.background = coverInfo.coverColor;
        frontCover.text = `${coverInfo.albumTitle} | ${coverInfo.albumSubtitle}`;
      }
      const backCover = draft.pages.find((page) => page.id === BACK_COVER_PAGE_ID);
      if (backCover) {
        backCover.background = coverInfo.coverColor;
      }
      notifyStateChange(draft);
      return draft;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverInfo.albumSubtitle, coverInfo.albumTitle, coverInfo.coverColor]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const storedLeft = window.localStorage.getItem(LEFT_WIDTH_STORAGE_KEY);
    const storedRight = window.localStorage.getItem(RIGHT_WIDTH_STORAGE_KEY);

    if (storedLeft) {
      const parsed = Number(storedLeft);
      if (!Number.isNaN(parsed)) {
        setLeftSidebarWidth(clampSidebarWidth(parsed));
      }
    }

    if (storedRight) {
      const parsed = Number(storedRight);
      if (!Number.isNaN(parsed)) {
        setRightSidebarWidth(clampSidebarWidth(parsed));
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !isDesktop) {
      return;
    }
    window.localStorage.setItem(LEFT_WIDTH_STORAGE_KEY, leftSidebarWidth.toString());
  }, [leftSidebarWidth, isDesktop]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isDesktop) {
      return;
    }
    window.localStorage.setItem(RIGHT_WIDTH_STORAGE_KEY, rightSidebarWidth.toString());
  }, [rightSidebarWidth, isDesktop]);

  useEffect(() => {
    const desiredTotal = getTotalPages(coverInfo.selectedPages);
    const desiredInterior = Math.max(1, desiredTotal - 2);
    setBuilderState((current) => {
      const currentInterior = current.pages.length - 2;
      if (currentInterior === desiredInterior) {
        notifyStateChange(current);
        return current;
      }

      const draft = cloneBuilderState(current);
      const backCover = draft.pages.find((page) => page.id === BACK_COVER_PAGE_ID);
      const frontCover = draft.pages.find((page) => page.id === FRONT_COVER_PAGE_ID);
      const interiorPages = draft.pages.filter((page) => page.id !== BACK_COVER_PAGE_ID && page.id !== FRONT_COVER_PAGE_ID);

      if (desiredInterior > interiorPages.length) {
        const toAdd = desiredInterior - interiorPages.length;
        const lastIndex = interiorPages.length;
        for (let index = 0; index < toAdd; index += 1) {
          interiorPages.push(createBlankPage(lastIndex + index + 1));
        }
      } else if (desiredInterior < interiorPages.length) {
        interiorPages.splice(desiredInterior);
      }

      const orderedBase = [backCover, frontCover].filter(Boolean) as AlbumPage[];
      const nextPages = refreshPageNames([...orderedBase, ...interiorPages]);
      draft.pages = nextPages;
      if (!draft.pages.some((page) => page.id === draft.activePageId)) {
        draft.activePageId = draft.pages[0]?.id ?? '';
      }
      notifyStateChange(draft);
      return draft;
    });
  }, [coverInfo.selectedPages, notifyStateChange]);

  useEffect(() => {
    if (!activePage || isLockedPage(activePage.id)) {
      setSelectedSlotId(null);
      return;
    }
    if (!selectedSlotId || !activePage.slots.some((slot) => slot.id === selectedSlotId)) {
      setSelectedSlotId(activePage.slots[0]?.id ?? null);
    }
  }, [activePage, selectedSlotId]);

  useEffect(() => {
    if (initialActivePageId) {
      setBuilderState((current) => {
        if (current.activePageId === initialActivePageId) {
          return current;
        }
        const next = {
          ...current,
          activePageId: initialActivePageId,
        };
        notifyStateChange(next);
        return next;
      });
    }
  }, [initialActivePageId, notifyStateChange]);

  const commit = useCallback(
    (mutate: (draft: BuilderState) => void) => {
      setBuilderState((current) => {
        const previous = cloneBuilderState(current);
        const draft = cloneBuilderState(current);
        mutate(draft);
        undoStack.current.push(previous);
        redoStack.current = [];
        notifyStateChange(draft);
        return draft;
      });
    },
    [notifyStateChange]
  );

  const handleUndo = () => {
    if (undoStack.current.length === 0) {
      return;
    }
    const previous = undoStack.current.pop();
    if (!previous) {
      return;
    }
    redoStack.current.push(cloneBuilderState(builderState));
    const next = cloneBuilderState(previous);
    setBuilderState(next);
    notifyStateChange(next);
  };

  const handleRedo = () => {
    if (redoStack.current.length === 0) {
      return;
    }
    const next = redoStack.current.pop();
    if (!next) {
      return;
    }
    undoStack.current.push(cloneBuilderState(builderState));
    const restored = cloneBuilderState(next);
    setBuilderState(restored);
    notifyStateChange(restored);
  };

  const handleAssignImage = useCallback(
    (pageId: string, slotId: string, imageId: string) => {
      if (isLockedPage(pageId)) {
        return;
      }
      commit((draft) => {
        const page = draft.pages.find((candidate) => candidate.id === pageId);
        if (!page) {
          return;
        }
        const slot = page.slots.find((candidate) => candidate.id === slotId);
        if (!slot) {
          return;
        }
        slot.imageId = imageId;
        resetSlotTransforms(slot);
      });
      setSelectedSlotId(slotId);
    },
    [commit, setSelectedSlotId]
  );

  const handleClearSlot = useCallback(
    (pageId: string, slotId: string) => {
      if (isLockedPage(pageId)) {
        return;
      }
      commit((draft) => {
        const page = draft.pages.find((candidate) => candidate.id === pageId);
        if (!page) {
          return;
        }
        const slot = page.slots.find((candidate) => candidate.id === slotId);
        if (!slot) {
          return;
        }
        slot.imageId = null;
        resetSlotTransforms(slot);
      });
    },
    [commit]
  );

  const handleAutoFill = () => {
    commit((draft) => {
      const unassignedPhotos = photos.filter(
        (photo) => !draft.pages.some((page) => page.slots.some((slot) => slot.imageId === photo.id))
      );
      let photoIndex = 0;
      for (const page of draft.pages) {
        if (page.id === FRONT_COVER_PAGE_ID || page.id === BACK_COVER_PAGE_ID) continue;
        for (const slot of page.slots) {
          if (!slot.imageId && photoIndex < unassignedPhotos.length) {
            slot.imageId = unassignedPhotos[photoIndex].id;
            resetSlotTransforms(slot);
            photoIndex += 1;
          }
        }
      }
    });
  };

  const handleLayoutChange = (layoutId: LayoutTemplateId) => {
    commit((draft) => {
      const page = draft.pages.find((candidate) => candidate.id === draft.activePageId);
      if (!page || page.layoutId === layoutId || isLockedPage(page.id)) {
        return;
      }
      const template = getLayoutTemplate(layoutId);
      const existing = [...page.slots];
      page.layoutId = layoutId;
      page.slots = Array.from({ length: template.slotCount }, (_, index) => {
        const previous = existing[index];
        if (previous) {
          return {
            ...previous,
            rotation: previous.rotation ?? 0,
            offsetX: previous.offsetX ?? 0,
            offsetY: previous.offsetY ?? 0,
          };
        }
        return {
          id: `${page.id}-slot-${index + 1}`,
          imageId: null,
          zoom: 1,
          rotation: 0,
          offsetX: 0,
          offsetY: 0,
        };
      });
      if (template.slotCount < existing.length) {
        existing.slice(template.slotCount).forEach((slot) => {
          slot.imageId = null;
          resetSlotTransforms(slot);
        });
      }
      if (template.slotCount === 1 && !page.text) {
        page.text = 'Add a caption...';
      }
      if (template.slotCount > 1 && page.text) {
        page.text = '';
      }
    });
  };

  const handleBackgroundChange = (color: string) => {
    commit((draft) => {
      const page = draft.pages.find((candidate) => candidate.id === draft.activePageId);
      if (!page || isLockedPage(page.id)) {
        return;
      }
      page.background = color;
    });
  };

  const handleTextChange = (value: string) => {
    const trimmed = value.slice(0, 120);
    commit((draft) => {
      const page = draft.pages.find((candidate) => candidate.id === draft.activePageId);
      if (!page || isLockedPage(page.id)) {
        return;
      }
      page.text = trimmed;
    });
  };

  const handleSlotZoomChange = (slotId: string, zoom: number) => {
    const clamped = Math.min(2, Math.max(0.5, zoom));
    commit((draft) => {
      const page = draft.pages.find((candidate) => candidate.id === draft.activePageId);
      if (!page || isLockedPage(page.id)) {
        return;
      }
      const slot = page.slots.find((candidate) => candidate.id === slotId);
      if (!slot) {
        return;
      }
      slot.zoom = clamped;
    });
  };

  const handleSlotCropChange = useCallback(
    (
      pageId: string,
      slotId: string,
      updates: { offsetX?: number; offsetY?: number; zoom?: number }
    ) => {
      if (isLockedPage(pageId)) {
        return;
      }
      commit((draft) => {
        const page = draft.pages.find((candidate) => candidate.id === pageId);
        if (!page) {
          return;
        }
        const slot = page.slots.find((candidate) => candidate.id === slotId);
        if (!slot || !slot.imageId) {
          return;
        }
        if (typeof updates.offsetX === 'number') {
          slot.offsetX = Math.max(-0.5, Math.min(0.5, updates.offsetX));
        }
        if (typeof updates.offsetY === 'number') {
          slot.offsetY = Math.max(-0.5, Math.min(0.5, updates.offsetY));
        }
        if (typeof updates.zoom === 'number') {
          slot.zoom = Math.min(2, Math.max(0.5, updates.zoom));
        }
      });
    },
    [commit]
  );

  const handleRotateSlot = useCallback(
    (pageId: string, slotId: string, delta: number) => {
      if (!delta) {
        return;
      }
      if (isLockedPage(pageId)) {
        return;
      }
      commit((draft) => {
        const page = draft.pages.find((candidate) => candidate.id === pageId);
        if (!page) {
          return;
        }
        const slot = page.slots.find((candidate) => candidate.id === slotId);
        if (!slot || !slot.imageId) {
          return;
        }
        const nextRotation = ((slot.rotation ?? 0) + delta) % 360;
        slot.rotation = nextRotation < 0 ? nextRotation + 360 : nextRotation;
      });
    },
    [commit]
  );

  const handleSwapSlots = useCallback(
    (source: { pageId: string; slotId: string }, target: { pageId: string; slotId: string }) => {
      if (source.pageId === target.pageId && source.slotId === target.slotId) {
        return;
      }
      if (isLockedPage(source.pageId) || isLockedPage(target.pageId)) {
        return;
      }
      commit((draft) => {
        const sourcePage = draft.pages.find((candidate) => candidate.id === source.pageId);
        const targetPage = draft.pages.find((candidate) => candidate.id === target.pageId);
        if (!sourcePage || !targetPage) {
          return;
        }
        const sourceSlot = sourcePage.slots.find((candidate) => candidate.id === source.slotId);
        const targetSlot = targetPage.slots.find((candidate) => candidate.id === target.slotId);
        if (!sourceSlot || !targetSlot) {
          return;
        }
        const sourceData = {
          imageId: sourceSlot.imageId,
          zoom: sourceSlot.zoom,
          rotation: sourceSlot.rotation ?? 0,
        };
        const targetData = {
          imageId: targetSlot.imageId,
          zoom: targetSlot.zoom,
          rotation: targetSlot.rotation ?? 0,
        };
        sourceSlot.imageId = targetData.imageId;
        sourceSlot.zoom = targetData.zoom;
        sourceSlot.rotation = targetData.rotation ?? 0;
        targetSlot.imageId = sourceData.imageId;
        targetSlot.zoom = sourceData.zoom;
        targetSlot.rotation = sourceData.rotation ?? 0;
      });
      setSelectedSlotId(target.slotId);
    },
    [commit, setSelectedSlotId]
  );

  const updateUploadQueueItem = useCallback((queueId: string, updates: Partial<UploadQueueItem>) => {
    setUploadQueue((prev) =>
      prev.map((queueItem) => (queueItem.id === queueId ? { ...queueItem, ...updates } : queueItem))
    );
  }, []);

  const finalizeUploadQueueItem = useCallback((queueId: string, delay = 800) => {
    setTimeout(() => {
      setUploadQueue((prev) => prev.filter((queueItem) => queueItem.id !== queueId));
    }, delay);
  }, []);

  const handleImageUpload = useCallback(
    async (file: File, queueId: string) => {
      try {
        updateUploadQueueItem(queueId, { progress: 15 });
        const processedFile = await SquareImageUploader(file);
        updateUploadQueueItem(queueId, { progress: 85 });
        addPhotos([processedFile]);
        updateUploadQueueItem(queueId, { progress: 100, status: 'complete' });
        finalizeUploadQueueItem(queueId, 800);
      } catch (error) {
        console.error('Failed to upload image', error);
        updateUploadQueueItem(queueId, { progress: 100, status: 'error' });
        finalizeUploadQueueItem(queueId, 1600);
      }
    },
    [addPhotos, finalizeUploadQueueItem, updateUploadQueueItem]
  );

  const handleFilesUpload = useCallback(
    (files: FileList | File[]) => {
      const incoming = Array.from(files);
      if (incoming.length === 0) {
        return;
      }

      const queueItems: UploadQueueItem[] = incoming.map((file) => ({
        id: `${file.name}-${file.lastModified}-${Math.random().toString(16).slice(2)}`,
        name: file.name,
        progress: 0,
        status: 'uploading',
      }));

      setUploadQueue((prev) => [...prev, ...queueItems]);

      queueItems.forEach((item, index) => {
        const file = incoming[index];
        void handleImageUpload(file, item.id);
      });
    },
    [handleImageUpload]
  );

  const handleSidebarUpload = useCallback(
    (files: FileList) => {
      handleFilesUpload(files);
    },
    [handleFilesUpload]
  );

  const handleDeletePhoto = (photoId: string) => {
    commit((draft) => {
      draft.pages.forEach((page) => {
        page.slots.forEach((slot) => {
          if (slot.imageId === photoId) {
            slot.imageId = null;
            resetSlotTransforms(slot);
          }
        });
      });
    });
    removePhoto(photoId);
  };

  const handleReplaceRequest = (photoId: string) => {
    setReplacementTargetId(photoId);
    replacementInputRef.current?.click();
  };

  const handleReplacementChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    if (replacementTargetId && input.files && input.files[0]) {
      const [file] = input.files;
      void (async () => {
        const processedFile = await SquareImageUploader(file);
        replacePhoto(replacementTargetId, processedFile);
        input.value = '';
        setReplacementTargetId(null);
      })();
      return;
    }
    input.value = '';
    setReplacementTargetId(null);
  };

  const handleSetActivePageId = useCallback(
    (pageId: string) => {
      setBuilderState((current) => {
        if (current.activePageId === pageId) {
          return current;
        }
        const next = {
          ...current,
          activePageId: pageId,
        };
        notifyStateChange(next);
        return next;
      });
    },
    [notifyStateChange]
  );

  const handlePageChange = (index: number) => {
    setBuilderState((current) => {
      const target = current.pages[index];
      if (!target || target.id === current.activePageId) {
        return current;
      }
      const next = {
        ...current,
        activePageId: target.id,
      };
      notifyStateChange(next);
      return next;
    });
  };

  const handleReorderPages = (nextPages: AlbumPage[]) => {
    const order = nextPages.map((page) => page.id);
    commit((draft) => {
      const currentPages = [...draft.pages];
      draft.pages = refreshPageNames(
        order
          .map((id) => currentPages.find((page) => page.id === id))
          .filter((page): page is AlbumPage => Boolean(page))
          .map(clonePage)
      );
      if (!draft.pages.some((page) => page.id === draft.activePageId)) {
        draft.activePageId = draft.pages[0]?.id ?? '';
      }
    });
  };

  const handleAddPage = () => {
    commit((draft) => {
      const nextNumber = Math.max(1, draft.pages.length - 1);
      draft.pages.push(createBlankPage(nextNumber));
      draft.pages.push(createBlankPage(nextNumber + 1));
      draft.pages = refreshPageNames(draft.pages);
    });
  };

  const handleDeletePage = (pageId: string) => {
    if (pageId === FRONT_COVER_PAGE_ID || pageId === BACK_COVER_PAGE_ID) {
      return;
    }
    commit((draft) => {
      const targetIndex = draft.pages.findIndex((page) => page.id === pageId);
      if (targetIndex < 2) {
        return;
      }
      const interiorStart = Math.max(2, targetIndex - (targetIndex % 2 === 0 ? 0 : 1));
      const removableIds = new Set<string>();
      const firstRemovable = draft.pages[interiorStart];
      if (firstRemovable && interiorStart >= 2) {
        removableIds.add(firstRemovable.id);
        const secondRemovable = draft.pages[interiorStart + 1];
        if (secondRemovable) {
          removableIds.add(secondRemovable.id);
        }
      }
      if (removableIds.size === 0) {
        return;
      }
      draft.pages = draft.pages.filter((page) => !removableIds.has(page.id));
      draft.pages = refreshPageNames(draft.pages);
      if (!draft.pages.some((page) => page.id === draft.activePageId)) {
        draft.activePageId = draft.pages[0]?.id ?? '';
      }
    });
  };

  const handleZoomChange = (value: number) => {
    setBuilderState((current) => {
      const next = {
        ...current,
        zoom: Math.min(1, Math.max(0.5, value)),
      };
      notifyStateChange(next);
      return next;
    });
  };

  const handleDropImage = (pageId: string, slotId: string, photoId: string) => {
    handleAssignImage(pageId, slotId, photoId);
  };

  const handlePreview = () => {
    onPreview(cloneBuilderState(builderState));
  };

  const handleAddToCart = () => {
    onFinish(cloneBuilderState(builderState));
  };

  const handleQuickSave = () => {
    notifyStateChange(builderState);
    console.info('Project saved locally');
  };

  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">
      <Step3Header
        projectName={coverInfo.albumTitle}
        onProjectNameChange={(name) =>
          updateCoverInfo({
            albumTitle: name,
          })
        }
        onSave={handleQuickSave}
        onPreview={handlePreview}
        onAddToCart={handleAddToCart}
        onExit={onNavigateBack}
        onBack={onNavigateBack}
        onNavigateHome={onNavigateHome}
        zoom={builderState.zoom}
        onZoomChange={handleZoomChange}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
      />

      <div className="step-builder-wrapper flex flex-1 min-h-0 flex-col">
        <div className="flex flex-1 flex-col min-h-0 lg:flex-row">
          <div className="flex flex-col w-full border-b border-gray-200 lg:border-b-0 lg:border-r lg:w-[20rem]">
            <LeftSidebar
              images={sidebarImages}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onUpload={handleSidebarUpload}
              onDeleteImage={handleDeletePhoto}
              onAutoFill={handleAutoFill}
              uploadProgress={uploadProgress}
              onReplaceImage={handleReplaceRequest}
              className="h-full w-full"
            />
          </div>

          <div className="flex flex-1 flex-col min-h-0 px-4 py-4 lg:px-10 lg:py-0">
            <div className="flex-1 min-h-0">
              <MainCanvas
                pages={builderState.pages}
                currentPageIndex={activeIndex}
                zoom={builderState.zoom}
                onZoomChange={handleZoomChange}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={canUndo}
                canRedo={canRedo}
                photos={photos}
                selectedSlotId={selectedSlotId}
                onSelectSlot={setSelectedSlotId}
                onClearSlot={handleClearSlot}
                onDropImage={handleDropImage}
                onSetActivePage={handleSetActivePageId}
                onRotateSlot={handleRotateSlot}
                onSwapSlots={handleSwapSlots}
                onCropSlot={handleSlotCropChange}
                frontCoverPreview={frontCoverPreview}
              />
            </div>

            <div className="mt-4">
              <PageNavigation
                pages={builderState.pages}
                photos={photos}
                frontCoverPreview={frontCoverPreview}
                currentIndex={activeIndex}
                onPageChange={handlePageChange}
                onOrganizePages={() => setIsOrganizeOpen(true)}
              />
            </div>
          </div>

          <div className="flex flex-col w-full border-t border-gray-200 lg:border-t-0 lg:border-l lg:w-[24rem]">
            <RightSidebar
              page={activePage}
              selectedSlotId={selectedSlotId}
              onSlotZoomChange={handleSlotZoomChange}
              onTextChange={handleTextChange}
              onLayoutChange={handleLayoutChange}
              onBackgroundChange={handleBackgroundChange}
              className="h-full w-full"
              isLocked={isActivePageLocked}
              lockedCopy={lockedSidebarCopy}
            />
          </div>
        </div>
      </div>

      {isOrganizeOpen && (
        <OrganizePages
          pages={builderState.pages}
          photos={photos}
          onClose={() => setIsOrganizeOpen(false)}
          onReorder={handleReorderPages}
          onAddPage={handleAddPage}
          onDeletePage={handleDeletePage}
          packagePages={packagePages}
          frontCoverPreview={frontCoverPreview}
        />
      )}

      <input
        ref={replacementInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleReplacementChange}
      />
    </main>
  );
};

export default DesignAlbumStep3;
