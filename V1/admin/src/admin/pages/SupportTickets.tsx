import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import { supportApi } from '../../lib/api';

export default function SupportTickets() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    loadTickets();
  }, [statusFilter]);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const data = await supportApi.getTickets({ status: statusFilter });
      setTickets(data);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewTicket = async (ticket: any) => {
    setSelectedTicket(ticket);
    const msgs = await supportApi.getTicketMessages(ticket.id);
    setMessages(msgs);
    setShowTicketModal(true);
  };

  const handleSendMessage = async () => {
    if (newMessage.trim() && selectedTicket) {
      await supportApi.sendMessage(selectedTicket.id, 'admin-id', newMessage, 'admin');
      setNewMessage('');
      const msgs = await supportApi.getTicketMessages(selectedTicket.id);
      setMessages(msgs);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (selectedTicket) {
      await supportApi.updateTicketStatus(selectedTicket.id, status);
      loadTickets();
      setShowTicketModal(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      open: 'warning',
      in_progress: 'info',
      resolved: 'success',
      closed: 'default',
    };
    return <Badge text={status.replace('_', ' ').toUpperCase()} variant={variants[status] || 'default'} />;
  };

  const getPriorityBadge = (priority: string) => {
    const variants: any = {
      low: 'default',
      medium: 'info',
      high: 'warning',
      urgent: 'error',
    };
    return <Badge text={priority.toUpperCase()} variant={variants[priority] || 'default'} size="sm" />;
  };

  const columns = [
    {
      header: 'Ticket #',
      accessor: (row: any) => (
        <span className="font-medium text-gray-900">{row.ticket_number}</span>
      ),
    },
    {
      header: 'Subject',
      accessor: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{row.subject}</p>
          <p className="text-sm text-gray-500">{row.category}</p>
        </div>
      ),
    },
    {
      header: 'Customer',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">{row.users?.full_name}</span>
      ),
    },
    {
      header: 'Priority',
      accessor: (row: any) => getPriorityBadge(row.priority),
    },
    {
      header: 'Status',
      accessor: (row: any) => getStatusBadge(row.status),
    },
    {
      header: 'Created',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: (row: any) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleViewTicket(row);
          }}
          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
        >
          View
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Support Tickets</h2>
        <p className="text-gray-600 mt-1">Manage customer support requests</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex gap-4 mb-6">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading tickets...</div>
        ) : (
          <Table columns={columns} data={tickets} onRowClick={handleViewTicket} />
        )}
      </div>

      <Modal
        isOpen={showTicketModal}
        onClose={() => setShowTicketModal(false)}
        title={`Ticket #${selectedTicket?.ticket_number}`}
        size="xl"
      >
        {selectedTicket && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 pb-4 border-b">
              <div>
                <p className="text-sm text-gray-600">Subject</p>
                <p className="font-medium text-gray-900">{selectedTicket.subject}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <div className="mt-1">{getStatusBadge(selectedTicket.status)}</div>
              </div>
              <div>
                <p className="text-sm text-gray-600">Priority</p>
                <div className="mt-1">{getPriorityBadge(selectedTicket.priority)}</div>
              </div>
              <div>
                <p className="text-sm text-gray-600">Customer</p>
                <p className="font-medium text-gray-900">{selectedTicket.users?.full_name}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Conversation</h4>
              <div className="space-y-3 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4">
                {messages.map((msg: any) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg ${
                      msg.sender_type === 'admin' ? 'bg-blue-50 ml-12' : 'bg-gray-50 mr-12'
                    }`}
                  >
                    <p className="text-sm text-gray-900">{msg.message}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {msg.sender_type === 'admin' ? 'Admin' : 'Customer'} •{' '}
                      {new Date(msg.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleSendMessage}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Send size={16} />
                Send
              </button>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              {selectedTicket.status === 'open' && (
                <button
                  onClick={() => handleUpdateStatus('in_progress')}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Start Working
                </button>
              )}
              {['open', 'in_progress'].includes(selectedTicket.status) && (
                <button
                  onClick={() => handleUpdateStatus('resolved')}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Mark Resolved
                </button>
              )}
              {selectedTicket.status === 'resolved' && (
                <button
                  onClick={() => handleUpdateStatus('closed')}
                  className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Close Ticket
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
