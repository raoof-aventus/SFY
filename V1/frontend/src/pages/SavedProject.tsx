import { useEffect, useState } from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import useProtectedSession from '../hooks/useProtectedSession';
import { autosavesBaseUrl, formatDate } from './dashboardHelpers';

type DashboardPageProps = {
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onLogout?: () => void;
};

type SavedProject = {
  id: number;
  albumId: number;
  pageNumber: number;
  payload?: string;
  albumTitle?: string | null;
  createdAt: string;
};

const SavedProjectPage = ({ onNavigateHome, onNavigateDashboard, onLogout }: DashboardPageProps) => {
  const session = useProtectedSession(onNavigateHome);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.id) return;
    const controller = new AbortController();

    const fetchProjects = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${autosavesBaseUrl}?userId=${session.id}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Unable to fetch your saved projects.');
        }
        const data = await response.json();
        setProjects(data);
      } catch (fetchError) {
        const isAbort =
          (fetchError instanceof DOMException && fetchError.name === 'AbortError') ||
          (fetchError instanceof Error && fetchError.name === 'AbortError');
        if (!isAbort) {
          setError(fetchError instanceof Error ? fetchError.message : 'Failed to load saved projects.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
    return () => controller.abort();
  }, [session]);

  if (!session) {
    return null;
  }

  return (
    <main className="bg-[#f5f1e8] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e7e4] pb-4">
          <div>
            <p className="text-sm uppercase tracking-wide text-[#6a6f89]">Saved Projects</p>
            <h1 className="text-2xl font-semibold text-[#1a1b1f]">Autosaved designs</h1>
            <p className="text-sm text-[#6a6f89]">Resume working on the album pages you left off.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
            >
              Home
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-[#b9382d] px-4 py-2 text-sm font-semibold text-[#b9382d] hover:bg-[#fee2e2]"
              >
                Logout
              </button>
            )}
          </div>
        </header>

        <section className="space-y-4">
          {isLoading && <p className="text-sm text-[#5f6f65]">Loading saved projects...</p>}
          {error && <p className="text-sm text-[#b9382d]">{error}</p>}
          {!isLoading && !error && !projects.length && (
            <div className="rounded-3xl border border-dashed border-[#d7cfc1] bg-white p-8 text-center text-sm text-[#6a6f89]">
              <p className="text-lg font-semibold text-[#1a1b1f]">No saved projects yet.</p>
              <p className="mt-2">
                Your autosaved album pages will appear here when you start designing.
              </p>
              <button
                type="button"
                onClick={onNavigateHome}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#1a4d3a] px-6 py-2 text-sm font-semibold text-white shadow-lg hover:bg-[#123526]"
              >
                Continue designing
                <ArrowRight size={16} />
              </button>
            </div>
          )}
          {!isLoading && !error && projects.length > 0 && (
            <div className="space-y-4">
              {projects.map((project) => (
                <article key={project.id} className="rounded-3xl border border-[#e2e7e4] bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-[#6a6f89]">Album</p>
                      <p className="text-base font-semibold text-[#1a1b1f]">
                        {project.albumTitle || `#${project.albumId}`}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#f1eee6] px-3 py-1 text-xs text-[#1a4d3a]">
                      <Clock size={12} />
                      Saved {formatDate(project.createdAt)}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-[#6a6f89]">Page {project.pageNumber}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default SavedProjectPage;
