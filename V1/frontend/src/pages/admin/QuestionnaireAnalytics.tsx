import { useEffect, useMemo, useState } from 'react';
import { resolveApiUrl } from '../../utils/apiBase';
import { StoredAdminSession } from '../../utils/adminSession';

type QuestionnaireSubmission = {
  id: number;
  user_id: number | null;
  occasion: string;
  answers: Record<string, string>;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

type QuestionnaireAnalyticsProps = {
  session: StoredAdminSession | null;
};

const QUESTIONNAIRE_ADMIN_URL = resolveApiUrl('/api/questionnaires/admin');

const QuestionnaireAnalytics = ({ session }: QuestionnaireAnalyticsProps) => {
  const [submissions, setSubmissions] = useState<QuestionnaireSubmission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setLoading] = useState(false);

  const hasAccess = Boolean(session);
  const tokenHeader = useMemo(
    () => (session?.token ? `Bearer ${session.token}` : undefined),
    [session?.token],
  );

  useEffect(() => {
    if (!hasAccess || !QUESTIONNAIRE_ADMIN_URL) {
      return;
    }

    const controller = new AbortController();
    const fetchSubmissions = async () => {
      setError(null);
      setLoading(true);
      try {
        const response = await fetch(QUESTIONNAIRE_ADMIN_URL, {
          method: 'GET',
          headers: {
            'x-admin-scopes': 'data:read',
            ...(tokenHeader ? { Authorization: tokenHeader } : {}),
          },
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error('Unable to load questionnaire submissions.');
        }
        const data: QuestionnaireSubmission[] = await response.json();
        setSubmissions(data);
      } catch (fetchError) {
        if (fetchError instanceof Error && fetchError.name === 'AbortError') {
          return;
        }
        setError(fetchError instanceof Error ? fetchError.message : 'Failed to load submissions.');
      } finally {
        setLoading(false);
      }
    };

    fetchSubmissions();

    return () => controller.abort();
  }, [hasAccess, tokenHeader]);

  if (!hasAccess) {
    return null;
  }

  return (
    <section className="rounded-[32px] border border-[#e2e7e4] bg-white px-6 py-8 shadow-[0_25px_80px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-[#6b7f7a]">
            Anniversary Insights
          </p>
          <h2 className="text-xl font-serif text-[#1a4d3a]">Questionnaire Submissions</h2>
        </div>
        {isLoading && (
          <p className="text-xs text-[#5f6f65]">Loading submissions…</p>
        )}
      </div>

      {error && (
        <p className="mt-4 text-sm text-rose-600">{error}</p>
      )}

      {!isLoading && !submissions.length && (
        <p className="mt-4 text-sm text-[#5f6f65]">No submissions yet.</p>
      )}

      <div className="mt-6 space-y-4">
        {submissions.map((submission) => (
          <article
            key={submission.id}
            className="rounded-2xl border border-[#dfe5e1] bg-[#f7f3eb] p-4 shadow-sm"
          >
            <div className="flex flex-col gap-1 text-sm text-[#5f6f65]">
              <span>
                <strong>Submission ID:</strong> {submission.id}
              </span>
              <span>
                <strong>Submitted:</strong> {new Date(submission.created_at).toLocaleString()}
              </span>
              <span>
                <strong>User:</strong> {submission.user_id ?? 'Guest'}
              </span>
              <span>
                <strong>Occasion:</strong> {submission.occasion}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              {Object.entries(submission.answers).map(([question, answer]) => (
                <div key={question} className="rounded-2xl border border-[#dfe5e1] bg-white p-3">
                  <p className="text-xs uppercase tracking-wide text-[#6b7f7a]">{question}</p>
                  <p className="mt-1 text-sm text-[#1a4d3a]">{answer}</p>
                </div>
              ))}
            </div>
            {submission.metadata && (
              <div className="mt-3 text-xs text-[#5f6f65]">
                Metadata: {JSON.stringify(submission.metadata)}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};

export default QuestionnaireAnalytics;
