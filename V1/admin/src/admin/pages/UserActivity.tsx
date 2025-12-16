import { Activity, RefreshCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { dataApi, userApi } from '../../lib/api';
import type { ActiveUserRecord, UserActivityEntry } from '../../types/admin';

const formatMetadata = (metadata?: UserActivityEntry['metadata']) => {
  if (!metadata) {
    return null;
  }
  if (typeof metadata === 'string') {
    return metadata;
  }
  try {
    return JSON.stringify(metadata);
  } catch {
    return String(metadata);
  }
};

const formatTimestamp = (entry: UserActivityEntry) => {
  const timestamp = entry.createdAt ?? entry.created_at;
  if (!timestamp) {
    return 'Unknown time';
  }
  return new Date(timestamp).toLocaleString();
};

export default function UserActivity() {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeUsers, setActiveUsers] = useState<ActiveUserRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [activityLog, setActivityLog] = useState<UserActivityEntry[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);

  const fetchActiveUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const users = await userApi.getActiveUsers();
      setActiveUsers(users);
    } catch (error) {
      console.error('Failed to load active users:', error);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveUsers();
    if (typeof window === 'undefined') {
      return undefined;
    }
    const interval = window.setInterval(fetchActiveUsers, 20000);
    return () => window.clearInterval(interval);
  }, [fetchActiveUsers]);

  const loadActivity = useCallback(
    async (userId: string) => {
      if (!userId) {
        return;
      }
      setLoadingActivity(true);
      try {
        const events = await dataApi.getUserActivity(userId, { limit: 40 });
        setActivityLog(events);
      } catch (error) {
        console.error('Failed to load user activity:', error);
        setActivityLog([]);
      } finally {
        setLoadingActivity(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!selectedUserId) {
      setActivityLog([]);
      return undefined;
    }
    loadActivity(selectedUserId);
    if (typeof window === 'undefined') {
      return undefined;
    }
    const interval = window.setInterval(() => loadActivity(selectedUserId), 15000);
    return () => window.clearInterval(interval);
  }, [selectedUserId, loadActivity]);

  useEffect(() => {
    if (!selectedUserId && activeUsers.length) {
      setSelectedUserId(String(activeUsers[0].id));
    }
  }, [activeUsers, selectedUserId]);

  const filteredUsers = useMemo(() => {
    if (!searchTerm) {
      return activeUsers;
    }
    const normalized = searchTerm.toLowerCase();
    return activeUsers.filter((user) => {
      const name = user.full_name.toLowerCase();
      const email = (user.email || '').toLowerCase();
      return name.includes(normalized) || email.includes(normalized);
    });
  }, [activeUsers, searchTerm]);

  const selectedUser = useMemo(
    () => activeUsers.find((user) => String(user.id) === selectedUserId) ?? null,
    [activeUsers, selectedUserId]
  );

  const lastActivityTime = activityLog[0] ? formatTimestamp(activityLog[0]) : selectedUser?.last_seen_at ? new Date(selectedUser.last_seen_at).toLocaleString() : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Real-Time User Activity</h2>
        <p className="text-gray-600 mt-1">
          Monitor every action inside the album and book builders and see what users are doing right now.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Live users</p>
              <h3 className="text-lg font-semibold text-gray-900">Active viewers ({activeUsers.length})</h3>
            </div>
            <button
              type="button"
              onClick={fetchActiveUsers}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 hover:border-gray-300"
            >
              <RefreshCcw size={14} />
              Refresh
            </button>
          </div>

          <label className="block text-xs font-semibold text-gray-500">Search by name or email</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Type to filter active users..."
            className="w-full mb-4 mt-1 rounded-2xl border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />

          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {loadingUsers ? (
              <p className="text-sm text-gray-500">Loading active sessions...</p>
            ) : filteredUsers.length ? (
              filteredUsers.map((user) => {
                const matchesSelection = String(user.id) === selectedUserId;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setSelectedUserId(String(user.id))}
                    className={`w-full text-left rounded-2xl border px-4 py-3 transition ${
                      matchesSelection
                        ? 'border-blue-500 bg-blue-50 shadow-sm'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-900">{user.full_name}</p>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-500">Live</span>
                    </div>
                    <p className="text-sm text-gray-500">{user.email}</p>
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{user.device_type || 'Unknown device'}</span>
                      <span>
                        {user.location_city
                          ? `${user.location_city}${user.location_state ? `, ${user.location_state}` : ''}`
                          : 'Location unknown'}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="text-sm text-gray-500">No users active right now. Watch this space after a session begins.</p>
            )}
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Activity feed</p>
              <div className="flex items-center gap-2">
                <Activity className="text-blue-600" />
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectedUser ? selectedUser.full_name : 'Select a user to monitor'}
                </h3>
              </div>
              {lastActivityTime && (
                <p className="text-xs text-gray-500">
                  Last activity {lastActivityTime}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (selectedUserId) {
                  loadActivity(selectedUserId);
                }
              }}
              disabled={!selectedUserId}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCcw size={14} />
              Refresh
            </button>
          </div>

          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {loadingActivity ? (
              <p className="text-sm text-gray-500">Loading activity log...</p>
            ) : selectedUserId ? (
              activityLog.length ? (
                activityLog.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-2xl border-l-4 border-blue-500 bg-blue-50/40 px-4 py-3 shadow-sm"
                  >
                    <p className="text-sm font-semibold text-gray-900">{entry.activity || 'User action'}</p>
                    <p className="text-[11px] text-gray-500">{formatTimestamp(entry)}</p>
                    {entry.metadata && (
                      <p className="text-xs text-gray-600 truncate">{formatMetadata(entry.metadata)}</p>
                    )}
                  </article>
                ))
              ) : (
                <p className="text-sm text-gray-500">No activity recorded yet for this session.</p>
              )
            ) : (
              <p className="text-sm text-gray-500">Select an active user to see their timeline.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
