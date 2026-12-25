import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { MessageSquare, Send, X, User } from 'lucide-react';

const Chat = ({ currentUser }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [users, setUsers] = useState([]); // For admin to pick a student
  const [selectedUser, setSelectedUser] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    setMessages([]); // Clear messages when switching users
    fetchUnreadCount();
    
    // Fetch immediately when state changes
    if (isOpen) {
      if (selectedUser) fetchMessages();
      if (currentUser.role === 'admin' && !selectedUser) fetchChatTargets();
    }

    const interval = setInterval(() => {
      fetchUnreadCount();
      if (isOpen) {
        if (selectedUser) fetchMessages();
        if (currentUser.role === 'admin' && !selectedUser) fetchChatTargets();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [isOpen, selectedUser]);

  useEffect(() => {
    fetchChatTargets();
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('messages/notifications/');
      setUnreadCount(res.data.unread_count);
    } catch (e) { }
  };

  const fetchChatTargets = async () => {
    try {
      const res = await api.get('users/');
      if (currentUser.role === 'admin') {
        setUsers(res.data);
      } else {
        // Student's target is the admin
        const admin = res.data.find(u => u.role === 'admin');
        if (admin) {
          setSelectedUser(admin);
        }
      }
    } catch (e) { }
  };

  const fetchMessages = async () => {
    if (!selectedUser) return;
    try {
      const res = await api.get(`messages/?other_user_id=${selectedUser.id}`);

      if (!selectedUser && currentUser.role !== 'admin') {
        await fetchChatTargets();
      }

      // TEMP: Show all messages to debug
      setMessages(res.data);
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

      // Mark as read logic
      if (selectedUser) {
        await api.post('messages/mark_read/', { sender_id: selectedUser.id });
      }
    } catch (e) {
      console.error("Error fetching messages:", e);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) {
      console.error("Cannot send message: No message text or no user selected.");
      return;
    }

    try {
      const payload = {
        message: newMessage,
        receiver_id: Number(selectedUser.id)
      };

      await api.post('messages/', payload);
      setNewMessage('');
      fetchMessages();
    } catch (err) {
      console.error("Failed to send message:", err);
      alert("Error sending message. Please try again.");
    }
  };

  if (!currentUser) return null;

  return (
    <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 1000 }}>
      {isOpen ? (
        <div className="glass-card" style={{ width: '350px', height: '500px', display: 'flex', flexDirection: 'column', padding: 0 }}>
          <div style={{ padding: '1rem', background: 'var(--primary)', borderTopLeftRadius: '1rem', borderTopRightRadius: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ color: 'white' }}>{selectedUser ? `Chat with ${selectedUser.username}` : 'Messages'}</h4>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><X size={20} /></button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
            {currentUser.role === 'admin' && !selectedUser ? (
              <div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Select a student to chat:</p>
                {users.map(u => (
                  <div key={u.id} onClick={() => setSelectedUser(u)} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span><User size={16} style={{ marginRight: '0.5rem' }} /> {u.username}</span>
                    {u.unread_count > 0 && <span className="badge badge-red">{u.unread_count}</span>}
                  </div>
                ))}
              </div>
            ) : (
              <>
                {selectedUser && currentUser.role === 'admin' && (
                  <button onClick={() => setSelectedUser(null)} style={{ fontSize: '0.8rem', color: 'var(--primary)', background: 'none', border: 'none', marginBottom: '1rem', cursor: 'pointer' }}>← Back to list</button>
                )}
                {messages.map(m => {
                  const isMe = Number(m.sender) === Number(currentUser.user_id);
                  return (
                    <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: '1rem' }}>
                      {!isMe && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '0.5rem', marginBottom: '0.2rem' }}>{m.sender_username}</span>}
                      <div style={{
                        maxWidth: '80%',
                        padding: '0.8rem 1rem',
                        borderRadius: isMe ? '1rem 1rem 0 1rem' : '1rem 1rem 1rem 0',
                        background: isMe ? 'var(--primary)' : '#334155',
                        color: 'white',
                        fontSize: '0.9rem',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                        position: 'relative'
                      }}>
                        {m.message}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </>
            )}
          </div>

          {selectedUser && (
            <form onSubmit={sendMessage} style={{ padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="Type a message..."
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                style={{ flex: 1, background: 'rgba(15,23,42,0.5)', border: '1px solid var(--border)', borderRadius: '0.5rem', padding: '0.5rem', color: 'white' }}
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem' }}><Send size={18} /></button>
            </form>
          )}
        </div>
      ) : (
        <button onClick={() => setIsOpen(true)} className="btn btn-primary" style={{ borderRadius: '50%', width: '60px', height: '60px', padding: 0, justifyContent: 'center', position: 'relative' }}>
          <MessageSquare size={24} />
          {unreadCount > 0 && (
            <span style={{ position: 'absolute', top: 0, right: 0, background: 'var(--error)', color: 'white', fontSize: '0.7rem', width: '20px', height: '20px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {unreadCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
};

export default Chat;
