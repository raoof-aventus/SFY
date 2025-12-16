import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { Edit2, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import Badge from '../components/Badge';
import { cmsApi } from '../../lib/api';
import type { OccasionRecord } from '../../types/admin';

export default function CMS() {
  const [occasions, setOccasions] = useState<OccasionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await cmsApi.getOccasions();
      setOccasions(data);
    } catch (error) {
      console.error('Failed to load CMS data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">CMS Management</h2>
          <p className="text-gray-600 mt-1">Manage website content and pages</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading content...</div>
          ) : (
            <OccasionManager occasions={occasions} onRefresh={loadData} />
          )}
        </div>
      </div>
    </div>
  );
}


type OccasionManagerProps = {
  occasions: OccasionRecord[];
  onRefresh: () => Promise<void> | void;
};

type FaqFormRow = {
  id: string;
  question: string;
  answer: string;
};

type OccasionFormState = {
  title: string;
  slug: string;
  bannerHeading: string;
  bannerContent: string;
  bannerImageUrl: string;
  aboutHeading: string;
  aboutContent: string;
  galleryImages: string[];
  faqs: FaqFormRow[];
  metaTitle: string;
  primaryCtaLabel: string;
};

const GALLERY_LIMIT = 5;

const slugifyInput = (value: string) =>
  (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 128);

const randomRowId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`);

const createFaqRow = (overrides: Partial<FaqFormRow> = {}): FaqFormRow => ({
  id: randomRowId(),
  question: '',
  answer: '',
  ...overrides,
});

const MAX_UPLOAD_FILE_SIZE = 12 * 1024 * 1024;

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    if (file.size > MAX_UPLOAD_FILE_SIZE) {
      reject(new Error('File exceeds 12 MB upload limit.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to process the selected file.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read the selected file.'));
    reader.readAsDataURL(file);
  });

const emptyFormState = (): OccasionFormState => ({
  title: '',
  slug: '',
  bannerHeading: '',
  bannerContent: '',
  bannerImageUrl: '',
  aboutHeading: '',
  aboutContent: '',
  galleryImages: [],
  faqs: [createFaqRow()],
  metaTitle: '',
  primaryCtaLabel: 'Design Your Book',
});

const mapOccasionToForm = (occasion: OccasionRecord): OccasionFormState => ({
  title: occasion.title,
  slug: occasion.slug,
  bannerHeading: occasion.banner_heading,
  bannerContent: occasion.banner_content,
  bannerImageUrl: occasion.banner_image_url,
  aboutHeading: occasion.about_heading,
  aboutContent: occasion.about_content,
  galleryImages: occasion.gallery_images?.map((item) => item.image_url) || [],
  faqs:
    occasion.faqs?.length > 0
      ? occasion.faqs.map((faq) => createFaqRow({ id: String(faq.id), question: faq.question, answer: faq.answer }))
      : [createFaqRow()],
  metaTitle: occasion.meta_title || '',
  primaryCtaLabel: occasion.primary_cta_label || 'Design Your Book',
});

const OccasionManager = ({ occasions, onRefresh }: OccasionManagerProps) => {
  const [formState, setFormState] = useState<OccasionFormState>(() => emptyFormState());
  const [editingOccasion, setEditingOccasion] = useState<OccasionRecord | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (editingOccasion) {
      setFormState(mapOccasionToForm(editingOccasion));
      setSlugLocked(true);
    } else {
      setFormState(emptyFormState());
      setSlugLocked(false);
    }
    setStatusMessage(null);
    setErrorMessage(null);
  }, [editingOccasion]);

  const uploadFileToServer = async (file: File) => {
    const dataUrl = await fileToDataUrl(file);
    const { url } = await cmsApi.uploadOccasionAsset({ fileName: file.name, data: dataUrl });
    if (!url) {
      throw new Error('Upload failed. Please try again.');
    }
    return url;
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextTitle = event.target.value;
    setFormState((prev) => ({
      ...prev,
      title: nextTitle,
      slug: slugLocked ? prev.slug : slugifyInput(nextTitle),
    }));
  };

  const handleSlugChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextSlug = slugifyInput(event.target.value);
    setSlugLocked(true);
    setFormState((prev) => ({
      ...prev,
      slug: nextSlug,
    }));
  };

  const handleInputChange =
    (field: keyof OccasionFormState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setFormState((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

  const handleBannerUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length) return;
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;

    setBannerUploading(true);
    setErrorMessage(null);
    try {
      const url = await uploadFileToServer(file);
      setFormState((prev) => ({
        ...prev,
        bannerImageUrl: url,
      }));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to upload banner image');
    } finally {
      setBannerUploading(false);
    }
  };

  const handleGalleryUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length) return;
    const existingCount = formState.galleryImages.length;
    const availableSlots = GALLERY_LIMIT - existingCount;
    if (availableSlots <= 0) {
      setErrorMessage(`You can only upload up to ${GALLERY_LIMIT} gallery images.`);
      event.target.value = '';
      return;
    }
    const files = Array.from(event.target.files).slice(0, availableSlots);
    event.target.value = '';

    setGalleryUploading(true);
    setErrorMessage(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const url = await uploadFileToServer(file);
        uploadedUrls.push(url);
      }
      setFormState((prev) => ({
        ...prev,
        galleryImages: [...prev.galleryImages, ...uploadedUrls].slice(0, GALLERY_LIMIT),
      }));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to upload gallery images');
    } finally {
      setGalleryUploading(false);
    }
  };

  const handleRemoveGalleryImage = (index: number) => {
    setFormState((prev) => ({
      ...prev,
      galleryImages: prev.galleryImages.filter((_, idx) => idx !== index),
    }));
  };

  const handleFaqChange = (faqId: string, field: 'question' | 'answer', value: string) => {
    setFormState((prev) => ({
      ...prev,
      faqs: prev.faqs.map((faq) => (faq.id === faqId ? { ...faq, [field]: value } : faq)),
    }));
  };

  const handleAddFaq = () => {
    setFormState((prev) => ({
      ...prev,
      faqs: [...prev.faqs, createFaqRow()],
    }));
  };

  const handleRemoveFaq = (faqId: string) => {
    setFormState((prev) => ({
      ...prev,
      faqs: prev.faqs.length > 1 ? prev.faqs.filter((faq) => faq.id !== faqId) : prev.faqs,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    const normalizedSlug = formState.slug || slugifyInput(formState.title);
    const galleryImages = formState.galleryImages.filter(Boolean);
    const faqsPayload = formState.faqs
      .map((faq) => ({
        question: faq.question.trim(),
        answer: faq.answer.trim(),
      }))
      .filter((faq) => faq.question && faq.answer);

    const payload = {
      title: formState.title.trim(),
      slug: normalizedSlug,
      banner_heading: formState.bannerHeading.trim(),
      banner_content: formState.bannerContent.trim(),
      banner_image_url: formState.bannerImageUrl.trim(),
      about_heading: formState.aboutHeading.trim(),
      about_content: formState.aboutContent.trim(),
      gallery_images: galleryImages,
      faqs: faqsPayload,
      meta_title: formState.metaTitle.trim() || undefined,
      primary_cta_label: formState.primaryCtaLabel.trim() || undefined,
    };

    try {
      if (editingOccasion) {
        await cmsApi.updateOccasion(editingOccasion.id, payload);
        setStatusMessage('Occasion updated successfully.');
      } else {
        await cmsApi.createOccasion(payload);
        setStatusMessage('Occasion created successfully.');
      }
      setEditingOccasion(null);
      await Promise.resolve(onRefresh());
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to save occasion');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (occasion: OccasionRecord) => {
    setEditingOccasion(occasion);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (occasion: OccasionRecord) => {
    if (!window.confirm(`Delete "${occasion.title}"? This action cannot be undone.`)) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await cmsApi.deleteOccasion(occasion.id);
      if (editingOccasion?.id === occasion.id) {
        setEditingOccasion(null);
      }
      setStatusMessage('Occasion deleted.');
      await Promise.resolve(onRefresh());
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to delete occasion');
    }
  };

  const columns: TableColumn<OccasionRecord>[] = [
    {
      header: 'Occasion',
      accessor: (row: OccasionRecord) => (
        <div>
          <p className="font-medium text-gray-900">{row.title}</p>
          <p className="text-xs text-gray-500">{row.banner_heading}</p>
        </div>
      ),
    },
    {
      header: 'URL',
      accessor: (row: OccasionRecord) => <span className="text-sm text-gray-700">/occasions/{row.slug}</span>,
    },
    {
      header: 'Gallery',
      accessor: (row: OccasionRecord) => (
        <Badge text={`${row.gallery_images?.length || 0}/${GALLERY_LIMIT}`} variant="default" />
      ),
    },
    {
      header: 'FAQs',
      accessor: (row: OccasionRecord) => <Badge text={`${row.faqs?.length || 0}`} variant="default" />,
    },
    {
      header: 'Updated',
      accessor: (row: OccasionRecord) => (
        <span className="text-sm text-gray-600">
          {row.updated_at ? new Date(row.updated_at).toLocaleDateString() : '--'}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: (row: OccasionRecord) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleEdit(row);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Edit2 size={14} />
            Edit
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleDelete(row);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      ),
      className: 'text-right',
    },
  ];

  return (
    <div className="space-y-10">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">{editingOccasion ? 'Update Occasion' : 'Add Occasion'}</h3>
            <p className="text-sm text-gray-500">
              Provide the content and media required to automatically generate a new occasion landing page.
            </p>
          </div>
          {editingOccasion && (
            <button
              type="button"
              onClick={() => setEditingOccasion(null)}
              className="text-sm text-gray-600 hover:text-gray-900 underline"
            >
              Cancel editing
            </button>
          )}
        </div>

        {statusMessage && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{statusMessage}</div>}
        {errorMessage && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</div>}

        <section className="space-y-4 rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Occasion Title*
              <input
                type="text"
                value={formState.title}
                onChange={handleTitleChange}
                placeholder="Celebrated Life, One Birthday At A Time"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Occasion URL*
              <input
                type="text"
                value={formState.slug}
                onChange={handleSlugChange}
                placeholder="birthday"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                required
              />
              <p className="text-xs text-gray-500">Auto-generated from the title. You can customize it if needed.</p>
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-gray-200 p-4">
          <div className="flex items-center justify-between border-b border-gray-200 pb-2">
            <h4 className="text-sm font-semibold text-gray-900">Banner Section</h4>
            <span className="text-xs text-gray-500">Recommended image: 1920 x 1080 px</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Banner Heading*
              <input
                type="text"
                value={formState.bannerHeading}
                onChange={handleInputChange('bannerHeading')}
                placeholder="Celebrate Life, One Birthday At A Time"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Banner Image*
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={formState.bannerImageUrl}
                  onChange={handleInputChange('bannerImageUrl')}
                  placeholder="../frontend/src/assets/occasions-uploads/.."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  required
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                  {bannerUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                  Upload
                  <input type="file" accept="image/*" onChange={handleBannerUpload} className="sr-only" disabled={bannerUploading} />
                </label>
              </div>
              <p className="text-xs text-gray-500">
                Uploaded banner images are saved inside <code>frontend/src/assets/occasions-uploads</code>.
              </p>
            </label>
          </div>
          <label className="space-y-1 text-sm font-medium text-gray-700">
            Banner Content*
            <textarea
              value={formState.bannerContent}
              onChange={handleInputChange('bannerContent')}
              placeholder="Describe the hero section copy..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              rows={3}
              required
            />
          </label>
        </section>

        <section className="space-y-4 rounded-2xl border border-gray-200 p-4">
          <div className="flex items-center justify-between border-b border-gray-200 pb-2">
            <h4 className="text-sm font-semibold text-gray-900">Occasion About Section</h4>
            <span className="text-xs text-gray-500">Upload up to {GALLERY_LIMIT} gallery images (570 x 600 px)</span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Occasion About Heading*
              <input
                type="text"
                value={formState.aboutHeading}
                onChange={handleInputChange('aboutHeading')}
                placeholder="Crafted with Love"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                required
              />
            </label>
            <div className="space-y-1 text-sm font-medium text-gray-700">
              Gallery Images
              <div className="flex flex-wrap gap-3">
                {formState.galleryImages.map((url, index) => (
                  <div key={`${url}-${index}`} className="relative h-20 w-20 overflow-hidden rounded-xl border border-gray-200">
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryImage(index)}
                      className="absolute right-1 top-1 rounded-full bg-white/80 p-1 text-gray-700 hover:bg-white"
                      aria-label="Remove image"
                    >
                      X
                    </button>
                  </div>
                ))}
                {formState.galleryImages.length < GALLERY_LIMIT && (
                  <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 text-center text-xs text-gray-500 hover:bg-gray-50">
                    {galleryUploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={handleGalleryUpload}
                      disabled={galleryUploading}
                    />
                  </label>
                )}
              </div>
              <p className="text-xs text-gray-500">
                Accepted files are saved to <code>frontend/src/assets/occasions-uploads</code>.
              </p>
            </div>
          </div>

          <label className="space-y-1 text-sm font-medium text-gray-700">
            Occasion About Content*
            <textarea
              value={formState.aboutContent}
              onChange={handleInputChange('aboutContent')}
              placeholder="Describe what makes this occasion special..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              rows={6}
              required
            />
          </label>
        </section>

        <section className="space-y-4 rounded-2xl border border-gray-200 p-4">
          <div className="flex items-center justify-between border-b border-gray-200 pb-2">
            <h4 className="text-sm font-semibold text-gray-900">FAQs Section</h4>
            <button
              type="button"
              onClick={handleAddFaq}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Plus size={14} />
              Add FAQ
            </button>
          </div>
          <div className="space-y-3">
            {formState.faqs.map((faq) => (
              <div key={faq.id} className="rounded-xl border border-gray-200 bg-white p-3">
                <div className="flex justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">FAQ</p>
                  {formState.faqs.length > 1 && (
                    <button type="button" onClick={() => handleRemoveFaq(faq.id)} className="text-xs text-red-600 hover:text-red-800">
                      Remove
                    </button>
                  )}
                </div>
                <div className="mt-3 space-y-2">
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(event) => handleFaqChange(faq.id, 'question', event.target.value)}
                    placeholder="FAQ question"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                  <textarea
                    value={faq.answer}
                    onChange={(event) => handleFaqChange(faq.id, 'answer', event.target.value)}
                    placeholder="FAQ answer"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    rows={2}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => setEditingOccasion(null)}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          Reset
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={submitting}
        >
          {submitting && <Loader2 size={16} className="animate-spin" />}
          {editingOccasion ? 'Update Occasion' : 'Create Occasion'}
        </button>
      </div>
    </form>
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Existing occasions</h3>
        <p className="text-xs text-gray-500">{occasions.length} {occasions.length === 1 ? 'item' : 'items'}</p>
      </div>
      <Table columns={columns} data={occasions} emptyMessage="No occasions yet" />
    </div>
  </div>
);
};
