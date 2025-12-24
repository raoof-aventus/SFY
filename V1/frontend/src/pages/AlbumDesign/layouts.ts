export type SlotCropData = {
  url: string;
  width: number;
  height: number;
};

export type AlbumSlot = {
  id: string;
  imageId: string | null;
  zoom: number;
  rotation: number;
  offsetX: number;
  offsetY: number;
  croppedImage?: SlotCropData | null;
};

export type CaptionPosition = 'top' | 'bottom';

export type LayoutTemplateId = 'single' | 'double' | 'triple' | 'quad';

type LayoutTemplate = {
  id: LayoutTemplateId;
  label: string;
  description: string;
  slotCount: number;
  previewClass: string;
  canvasClass: string;
  slotClassNames?: string[];
  previewSlotClassNames?: string[];
};

export type AlbumPage = {
  id: string;
  name: string;
  layoutId: LayoutTemplateId;
  background: string;
  text: string;
  captionPosition: CaptionPosition;
  slots: AlbumSlot[];
};

export type BuilderState = {
  pages: AlbumPage[];
  activePageId: string;
  zoom: number;
};

export const layoutTemplates: LayoutTemplate[] = [
  {
    id: 'single',
    label: 'Single Photo',
    description: 'One hero image with generous margins',
    slotCount: 1,
    previewClass: 'grid-cols-1 p-2 place-items-center',
    previewSlotClassNames: ['h-16 w-14 max-w-full justify-self-center self-center'],
    canvasClass: 'grid-cols-1 place-items-center h-full',
    slotClassNames: ['w-[320px] h-full max-h-full rounded-2xl overflow-hidden justify-self-center'],
  },
  {
    id: 'double',
    label: 'Two Photos',
    description: 'Balanced left & right photos',
    slotCount: 2,
    previewClass: 'grid-cols-1 p-1 gap-1',
    previewSlotClassNames: ['h-10', 'h-10'],
    canvasClass: 'grid-cols-1 grid-rows-2 auto-rows-fr h-full gap-4',
    slotClassNames: ['min-h-0 h-full rounded-xl overflow-hidden', 'min-h-0 h-full rounded-xl overflow-hidden'],
  },
  {
    id: 'triple',
    label: 'Three Photos',
    description: 'Feature photo with two supporting shots',
    slotCount: 3,
    previewClass: 'grid-cols-[1.1fr_1fr] grid-rows-1 p-1 gap-2',
    previewSlotClassNames: ['row-span-2 h-18', 'h-9', 'h-9'],
    canvasClass: 'grid-cols-[1.1fr_1fr] grid-rows-2 auto-rows-fr h-full gap-4',
    slotClassNames: [
      'row-span-2 min-h-0 h-full rounded-2xl overflow-hidden',
      'min-h-0 h-full rounded-xl overflow-hidden',
      'min-h-0 h-full rounded-xl overflow-hidden',
    ],
  },
  {
    id: 'quad',
    label: 'Four Photos',
    description: 'Even four-photo grid',
    slotCount: 4,
    previewClass: 'grid-cols-2 grid-rows-2 p-1.5 gap-1.5',
    previewSlotClassNames: ['h-10', 'h-10', 'h-10', 'h-10'],
    canvasClass: 'grid-cols-2 grid-rows-2 auto-rows-fr h-full gap-4',
    slotClassNames: [
      'min-h-0 h-full rounded-xl overflow-hidden',
      'min-h-0 h-full rounded-xl overflow-hidden',
      'min-h-0 h-full rounded-xl overflow-hidden',
      'min-h-0 h-full rounded-xl overflow-hidden',
    ],
  },
];

export const getLayoutTemplate = (id: LayoutTemplateId): LayoutTemplate =>
  layoutTemplates.find((template) => template.id === id) ?? layoutTemplates[0];

export type LayoutCropResult = {
  layoutId: LayoutTemplateId;
  slotCrops: {
    slotId: string;
    index: number;
    data: SlotCropData;
  }[];
};

export const createInitialBuilderState = (
  albumTitle: string,
  albumSubtitle: string,
  coverColor: string,
  interiorPageCount = 8
): BuilderState => {
  const defaultLayout: LayoutTemplateId = 'single';
  const pages: AlbumPage[] = [
    {
      id: 'back-cover',
      name: 'Back Cover',
      layoutId: 'single',
      background: coverColor,
      text: '',
      captionPosition: 'bottom',
      slots: [{ id: 'back-cover-slot-1', imageId: null, zoom: 1, rotation: 0, offsetX: 0, offsetY: 0 }],
    },
    {
      id: 'front-cover',
      name: 'Front Cover',
      layoutId: defaultLayout,
      background: coverColor,
      text: `${albumTitle} | ${albumSubtitle}`,
      captionPosition: 'bottom',
      slots: [{ id: 'front-cover-slot-1', imageId: null, zoom: 1, rotation: 0, offsetX: 0, offsetY: 0 }],
    },
  ];

  for (let index = 1; index <= interiorPageCount; index += 1) {
    const interiorLayouts: LayoutTemplateId[] = ['single', 'double', 'triple', 'quad'];
    const layoutId = interiorLayouts[(index - 1) % interiorLayouts.length];
    const template = getLayoutTemplate(layoutId);
    pages.push({
      id: `page-${index}`,
      name: `Page ${index}`,
      layoutId,
      background: '#ffffff',
      text: template.slotCount === 1 ? 'Add a caption...' : '',
      captionPosition: 'bottom',
      slots: Array.from({ length: template.slotCount }, (_, slotIndex) => ({
        id: `page-${index}-slot-${slotIndex + 1}`,
        imageId: null,
        zoom: 1,
        rotation: 0,
        offsetX: 0,
        offsetY: 0,
      })),
    });
  }

  return {
    pages,
    activePageId: 'front-cover',
    zoom: 1,
  };
};
