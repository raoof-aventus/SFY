import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Edit2, FileText, Image, Loader2, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import Table from '../components/Table';
import Badge from '../components/Badge';
import { cmsApi } from '../../lib/api';
import Modal from '../components/Modal';

type OccasionRecord = {
  id: number;
  title: string;
  slug: string;
  banner_heading: string;
  banner_content: string;
  banner_image_url: string;
  about_heading: string;
  about_content: string;
  meta_title?: string | null;
  primary_cta_label?: string | null;
  gallery_images: { id: number; image_url: string; display_order: number }[];
  faqs: { id: number; question: string; answer: string; display_order: number }[];
  created_at?: string;
  updated_at?: string;
};

type BannerRecord = {
  id: number;
  title: string;
  image_url: string;
  link_url?: string | null;
  display_order: number;
  is_active: number | boolean;
  position?: string;
  valid_until?: string | null;
};

type BlogPostRecord = {
  id: number;
  title: string;
  content: string;
  status: 'draft' | 'published' | 'archived';
  author_id?: number | null;
  admin_users?: { full_name: string } | null;
  created_at?: string;
  updated_at?: string;
};

type BannerFormState = {
  title: string;
  image_url: string;
  link_url: string;
  display_order: string;
  is_active: boolean;
};

type BlogFormState = {
  title: string;
  content: string;
  status: 'draft' | 'published' | 'archived';
  authorId: string;
};

const emptyBannerForm = (): BannerFormState => ({
  title: '',
  image_url: '',
  link_url: '',
  display_order: '0',
  is_active: true,
});

const emptyBlogForm = (): BlogFormState => ({
  title: '',
  content: '',
  status: 'draft',
  authorId: '',
});

export default function CMS() {
  const [banners, setBanners] = useState<BannerRecord[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPostRecord[]>([]);
  const [occasions, setOccasions] = useState<OccasionRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'banners' | 'blog' | 'occasions'>('banners');
  const [loading, setLoading] = useState(true);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerRecord | null>(null);
  const [bannerForm, setBannerForm] = useState<BannerFormState>(() => emptyBannerForm());
  const [bannerSubmitting, setBannerSubmitting] = useState(false);
  const [bannerModalError, setBannerModalError] = useState<string | null>(null);
  const [blogModalOpen, setBlogModalOpen] = useState(false);
  const [editingBlogPost, setEditingBlogPost] = useState<BlogPostRecord | null>(null);
  const [blogForm, setBlogForm] = useState<BlogFormState>(() => emptyBlogForm());
  const [blogSubmitting, setBlogSubmitting] = useState(false);
  const [blogModalError, setBlogModalError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'banners') {
        const data = await cmsApi.getBanners();
        setBanners(data);
      } else if (activeTab === 'blog') {
        const data = await cmsApi.getBlogPosts();
        setBlogPosts(data);
      } else {
        const data = await cmsApi.getOccasions();
        setOccasions(data);
      }
    } catch (error) {
      console.error('Failed to load CMS data:', error);
    } finally {
      setLoading(false);
    }
  };

  const openBannerModal = (banner?: BannerRecord) => {
    if (banner) {
      setBannerForm({
        title: banner.title || '',
        image_url: banner.image_url || '',
        link_url: banner.link_url || '',
        display_order: String(banner.display_order ?? 0),
        is_active: Boolean(banner.is_active),
      });
      setEditingBanner(banner);
    } else {
      setBannerForm(emptyBannerForm());
      setEditingBanner(null);
    }
    setBannerModalError(null);
    setBannerModalOpen(true);
  };

  const closeBannerModal = () => {
    setBannerModalOpen(false);
    setEditingBanner(null);
    setBannerForm(emptyBannerForm());
    setBannerModalError(null);
  };

  const handleBannerFieldChange =
    <K extends keyof BannerFormState>(field: K) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = event.target.value;
      const nextValue =
        field === 'is_active' ? ((value === 'true') as BannerFormState[K]) : (value as BannerFormState[K]);
      setBannerForm((prev) => ({
        ...prev,
        [field]: nextValue,
      }));
    };

  const handleBannerSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBannerSubmitting(true);
    setBannerModalError(null);
    const payload = {
      title: bannerForm.title.trim(),
      image_url: bannerForm.image_url.trim(),
      link_url: bannerForm.link_url.trim() || undefined,
      display_order: Number(bannerForm.display_order) || 0,
      is_active: bannerForm.is_active,
    };
    try {
      if (editingBanner) {
        await cmsApi.updateBanner(String(editingBanner.id), payload);
      } else {
        await cmsApi.createBanner(payload);
      }
      closeBannerModal();
      await loadData();
    } catch (error) {
      setBannerModalError(error instanceof Error ? error.message : 'Failed to save banner');
    } finally {
      setBannerSubmitting(false);
    }
  };

  const handleDeleteBanner = async (banner: BannerRecord) => {
    if (!window.confirm(`Delete banner "${banner.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      await cmsApi.deleteBanner(String(banner.id));
      await loadData();
    } catch (error) {
      window.alert('Failed to delete banner. Please try again.');
    }
  };

  const formatContentPreview = (content?: string) => {
    if (!content) return '';
    return content.length > 120 ? `${content.slice(0, 117)}...` : content;
  };

  const openBlogModal = (blogPost?: BlogPostRecord) => {
    if (blogPost) {
      setBlogForm({
        title: blogPost.title || '',
        content: blogPost.content || '',
        status: blogPost.status || 'draft',
        authorId: blogPost.author_id ? String(blogPost.author_id) : '',
      });
      setEditingBlogPost(blogPost);
    } else {
      setBlogForm(emptyBlogForm());
      setEditingBlogPost(null);
    }
    setBlogModalError(null);
    setBlogModalOpen(true);
  };

  const closeBlogModal = () => {
    setBlogModalOpen(false);
    setEditingBlogPost(null);
    setBlogForm(emptyBlogForm());
    setBlogModalError(null);
  };

  const handleBlogFieldChange =
    <K extends keyof BlogFormState>(field: K) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value = event.target.value as BlogFormState[K];
      setBlogForm((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

  const handleBlogSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBlogSubmitting(true);
    setBlogModalError(null);
    const authorIdTrimmed = blogForm.authorId.trim();
    const payload: Record<string, unknown> = {
      title: blogForm.title.trim(),
      content: blogForm.content.trim(),
      status: blogForm.status,
    };
    if (authorIdTrimmed) {
      payload.author_id = Number(authorIdTrimmed);
    } else if (editingBlogPost) {
      payload.author_id = null;
    }
    try {
      if (editingBlogPost) {
        await cmsApi.updateBlogPost(editingBlogPost.id, payload);
      } else {
        await cmsApi.createBlogPost(payload);
      }
      closeBlogModal();
      await loadData();
    } catch (error) {
      setBlogModalError(error instanceof Error ? error.message : 'Failed to save blog post');
    } finally {
      setBlogSubmitting(false);
    }
  };

  const handleDeleteBlogPost = async (blogPost: BlogPostRecord) => {
    if (!window.confirm(`Delete blog post "${blogPost.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      await cmsApi.deleteBlogPost(blogPost.id);
      await loadData();
    } catch (error) {
      window.alert('Failed to delete blog post. Please try again.');
    }
  };

  const bannerColumns = [
    {
      header: 'Banner',
      accessor: (row: BannerRecord) => (
        <div className="flex items-center gap-3">
          <img src={row.image_url} alt={row.title} className="w-16 h-16 rounded-lg object-cover" />
          <div>
            <p className="font-medium text-gray-900">{row.title}</p>
            <p className="text-sm text-gray-500">{row.position}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Order',
      accessor: (row: BannerRecord) => <span className="text-sm text-gray-700">{row.display_order}</span>,
    },
    {
      header: 'Status',
      accessor: (row: BannerRecord) => (
        <Badge text={row.is_active ? 'ACTIVE' : 'INACTIVE'} variant={row.is_active ? 'success' : 'default'} />
      ),
    },
    {
      header: 'Valid Until',
      accessor: (row: BannerRecord) => (
        <span className="text-sm text-gray-700">
          {row.valid_until ? new Date(row.valid_until).toLocaleDateString() : 'Permanent'}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: (row: BannerRecord) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openBannerModal(row);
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
              handleDeleteBanner(row);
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

  const blogColumns = [
    {
      header: 'Title',
      accessor: (row: BlogPostRecord) => (
        <div>
          <p className="font-medium text-gray-900">{row.title}</p>
          <p className="text-sm text-gray-500">{formatContentPreview(row.content)}</p>
        </div>
      ),
    },
    {
      header: 'Author',
      accessor: (row: BlogPostRecord) => (
        <span className="text-sm text-gray-700">{row.admin_users?.full_name || 'Unknown'}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (row: BlogPostRecord) => {
        const variants: any = { draft: 'default', published: 'success', archived: 'warning' };
        return <Badge text={row.status.toUpperCase()} variant={variants[row.status]} />;
      },
    },
    {
      header: 'Updated',
      accessor: (row: BlogPostRecord) => (
        <span className="text-sm text-gray-700">
          {row.updated_at ? new Date(row.updated_at).toLocaleDateString() : '--'}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: (row: BlogPostRecord) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openBlogModal(row);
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
              handleDeleteBlogPost(row);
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
    <>
      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">CMS Management</h2>
          <p className="text-gray-600 mt-1">Manage website content and pages</p>
        </div>
        {activeTab === 'banners' && (
          <button
            type="button"
            onClick={() => openBannerModal()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Create Banner
          </button>
        )}
        {activeTab === 'blog' && (
          <button
            type="button"
            onClick={() => openBlogModal()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Create Post
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex gap-4 px-6 pt-4">
            <button
              onClick={() => setActiveTab('banners')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'banners'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Image size={16} />
              Banners
            </button>
            <button
              onClick={() => setActiveTab('blog')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'blog'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <FileText size={16} />
              Blog Posts
            </button>
            <button
              onClick={() => setActiveTab('occasions')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'occasions'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Sparkles size={16} />
              Occasions
            </button>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading content...</div>
          ) : activeTab === 'occasions' ? (
            <OccasionManager occasions={occasions} onRefresh={loadData} />
          ) : activeTab === 'banners' ? (
            <Table columns={bannerColumns} data={banners} />
          ) : (
            <Table columns={blogColumns} data={blogPosts} />
          )}
        </div>
      </div>
      </div>
      <Modal
        isOpen={bannerModalOpen}
        onClose={closeBannerModal}
        title={`${editingBanner ? 'Edit' : 'Create'} Banner`}
      >
        <form className="space-y-4" onSubmit={handleBannerSubmit}>
          {bannerModalError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{bannerModalError}</div>
          )}
          <label className="space-y-1 text-sm font-medium text-gray-700">
            Title*
            <input
              type="text"
              value={bannerForm.title}
              onChange={handleBannerFieldChange('title')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              required
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-gray-700">
            Image URL*
            <input
              type="text"
              value={bannerForm.image_url}
              onChange={handleBannerFieldChange('image_url')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="../frontend/src/assets/occasions-uploads/.."
              required
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-gray-700">
            Link URL
            <input
              type="text"
              value={bannerForm.link_url}
              onChange={handleBannerFieldChange('link_url')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="https://example.com"
            />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Display Order
              <input
                type="number"
                value={bannerForm.display_order}
                onChange={handleBannerFieldChange('display_order')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                min={0}
              />
            </label>
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Status
              <select
                value={bannerForm.is_active ? 'true' : 'false'}
                onChange={handleBannerFieldChange('is_active')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeBannerModal}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              disabled={bannerSubmitting}
            >
              {bannerSubmitting && <Loader2 size={16} className="animate-spin" />}
              {editingBanner ? 'Update Banner' : 'Create Banner'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={blogModalOpen}
        onClose={closeBlogModal}
        title={`${editingBlogPost ? 'Edit' : 'Create'} Blog Post`}
        size="lg"
      >
        <form className="space-y-4" onSubmit={handleBlogSubmit}>
          {blogModalError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{blogModalError}</div>
          )}
          <label className="space-y-1 text-sm font-medium text-gray-700">
            Title*
            <input
              type="text"
              value={blogForm.title}
              onChange={handleBlogFieldChange('title')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              required
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-gray-700">
            Content*
            <textarea
              value={blogForm.content}
              onChange={handleBlogFieldChange('content')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              rows={6}
              required
            />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Status
              <select
                value={blogForm.status}
                onChange={handleBlogFieldChange('status')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Author ID
              <input
                type="number"
                value={blogForm.authorId}
                onChange={handleBlogFieldChange('authorId')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                min={1}
                placeholder="Optional admin user ID"
              />
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeBlogModal}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              disabled={blogSubmitting}
            >
              {blogSubmitting && <Loader2 size={16} className="animate-spin" />}
              {editingBlogPost ? 'Update Post' : 'Create Post'}
            </button>
          </div>
        </form>
      </Modal>
    </>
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
    const response = await cmsApi.uploadOccasionAsset({ fileName: file.name, data: dataUrl });
    if (!response?.url) {
      throw new Error('Upload failed. Please try again.');
    }
    return response.url as string;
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

  const columns = [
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
