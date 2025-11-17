import { useEffect, useState } from 'react';
import { Image, FileText, Plus } from 'lucide-react';
import Table from '../components/Table';
import Badge from '../components/Badge';
import { cmsApi } from '../../lib/api';

export default function CMS() {
  const [banners, setBanners] = useState<any[]>([]);
  const [blogPosts, setBlogPosts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'banners' | 'blog'>('banners');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'banners') {
        const data = await cmsApi.getBanners();
        setBanners(data);
      } else {
        const data = await cmsApi.getBlogPosts();
        setBlogPosts(data);
      }
    } catch (error) {
      console.error('Failed to load CMS data:', error);
    } finally {
      setLoading(false);
    }
  };

  const bannerColumns = [
    {
      header: 'Banner',
      accessor: (row: any) => (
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
      accessor: (row: any) => <span className="text-sm text-gray-700">{row.display_order}</span>,
    },
    {
      header: 'Status',
      accessor: (row: any) => (
        <Badge text={row.is_active ? 'ACTIVE' : 'INACTIVE'} variant={row.is_active ? 'success' : 'default'} />
      ),
    },
    {
      header: 'Valid Until',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">
          {row.valid_until ? new Date(row.valid_until).toLocaleDateString() : 'Permanent'}
        </span>
      ),
    },
  ];

  const blogColumns = [
    {
      header: 'Title',
      accessor: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{row.title}</p>
          <p className="text-sm text-gray-500 truncate">{row.excerpt}</p>
        </div>
      ),
    },
    {
      header: 'Author',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">{row.admin_users?.full_name || 'Unknown'}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (row: any) => {
        const variants: any = { draft: 'default', published: 'success', archived: 'warning' };
        return <Badge text={row.status.toUpperCase()} variant={variants[row.status]} />;
      },
    },
    {
      header: 'Published',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">
          {row.published_at ? new Date(row.published_at).toLocaleDateString() : 'Not published'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">CMS Management</h2>
          <p className="text-gray-600 mt-1">Manage website content and pages</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2">
          <Plus size={20} />
          Create {activeTab === 'banners' ? 'Banner' : 'Post'}
        </button>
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
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading content...</div>
          ) : (
            <Table
              columns={activeTab === 'banners' ? bannerColumns : blogColumns}
              data={activeTab === 'banners' ? banners : blogPosts}
            />
          )}
        </div>
      </div>
    </div>
  );
}