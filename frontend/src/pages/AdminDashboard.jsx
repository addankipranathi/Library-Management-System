import React, { useState, useEffect } from 'react';
import api from '../api';
import { Plus, Edit, Trash2, Check, X, BookOpen, Users, Bookmark } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ total_books: 0, total_students: 0, total_issued_books: 0 });
  const [books, setBooks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [students, setStudents] = useState([]);
  const [issuedBooks, setIssuedBooks] = useState([]);
  const [activeTab, setActiveTab] = useState('records');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [newBook, setNewBook] = useState({ title: '', author: '', category: '', year: '', quantity: 1 });

  useEffect(() => {
    fetchStats();
    fetchBooks();
    fetchRequests();
    fetchStudents();
    fetchIssuedBooks();
  }, []);

  const fetchStats = async () => {
    const res = await api.get('stats/');
    setStats(res.data);
  };

  const fetchBooks = async () => {
    const res = await api.get('books/');
    setBooks(res.data);
  };

  const fetchRequests = async () => {
    const res = await api.get('transactions/');
    setRequests(res.data.filter(r => r.status === 'pending'));
  };

  const fetchStudents = async () => {
    const res = await api.get('users/');
    setStudents(res.data.filter(u => u.role === 'student'));
  };

  const fetchIssuedBooks = async () => {
    const res = await api.get('transactions/');
    setIssuedBooks(res.data.filter(r => r.status === 'issued'));
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', newBook.title);
    formData.append('author', newBook.author);
    formData.append('category', newBook.category);
    formData.append('year', newBook.year);
    formData.append('quantity', newBook.quantity);
    if (newBook.image) formData.append('image', newBook.image);

    if (editingBook) {
      await api.patch(`books/${editingBook.id}/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    } else {
      await api.post('books/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    }

    setShowAddModal(false);
    setEditingBook(null);
    setNewBook({ title: '', author: '', category: '', year: '', quantity: 1 });
    fetchBooks();
    fetchStats();
  };

  const handleAction = async (id, action) => {
    if (action === 'approve') await api.post(`transactions/${id}/issue_book/`);
    else await api.post(`transactions/${id}/reject_request/`);
    fetchRequests();
    fetchStats();
  };

  const deleteBook = async (id) => {
    if (window.confirm('Delete this book?')) {
      await api.delete(`books/${id}/`);
      fetchBooks();
    }
  };

  const formatYear = (value) => {
    if (!value) return 'N/A';
    // Handle YYYY-MM-DD format from date input
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-');
      const date = new Date(year, parseInt(month) - 1, parseInt(day));
      return date.toLocaleDateString('default', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    // Handle YYYY-MM format (legacy month input)
    if (/^\d{4}-\d{2}$/.test(value)) {
      const [year, month] = value.split('-');
      const date = new Date(year, parseInt(month) - 1);
      return date.toLocaleString('default', { month: 'long', year: 'numeric' });
    }
    return value;
  };

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button onClick={() => setActiveTab('records')} className={`btn ${activeTab === 'records' ? '' : 'btn-primary'}`} style={{ 'var(--bg-card)': '', backgroundColor: 'black', color: 'white' }}>Records</button>
        <button onClick={() => setActiveTab('books')} className={`btn ${activeTab === 'books' ? '' : 'btn-primary'}`} style={{ 'var(--bg-card)': '', backgroundColor: 'blue', color: 'white' }}>Books</button>
        <button onClick={() => setActiveTab('students')} className={`btn ${activeTab === 'students' ? '' : 'btn-primary'}`} style={{ 'var(--bg-card)': '', backgroundColor: 'orange', color: 'white' }}>Students</button>
        <button onClick={() => setActiveTab('issued')} className={`btn ${activeTab === 'issued' ? '' : 'btn-primary'}`} style={{ 'var(--bg-card)': '', backgroundColor: 'red', color: 'white' }}>Issued</button>
        <button onClick={() => setActiveTab('requests')} className={`btn ${activeTab === 'requests' ? '' : 'btn-primary'}`} style={{ 'var(--bg-card)': '', backgroundColor: 'green', color: 'white' }}>Requests ({requests.length})</button>
      </div>

      {
        activeTab === 'records' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', backgroundColor: 'white', color: 'black', gap: '1rem' }}>
              <div style={{ background: 'rgba(241, 99, 227, 0.2)', padding: '1rem', borderRadius: '1rem', color: 'var(--primary)' }}><BookOpen size={32} /></div>
              <div><p style={{ color: 'black' }}>Total Books</p><h3>{stats.total_books}</h3></div>
            </div>
            <div className="glass-card" onClick={() => setActiveTab('students')} style={{ display: 'flex', alignItems: 'center', backgroundColor: 'white', color: 'black', gap: '1rem', cursor: 'pointer', transition: '0.3s transform' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '1rem', borderRadius: '1rem', color: 'var(--success)' }}><Users size={32} /></div>
              <div><p style={{ color: 'black' }}>Students</p><h3>{stats.total_students}</h3></div>
            </div>
            <div className="glass-card" onClick={() => setActiveTab('issued')} style={{ display: 'flex', alignItems: 'center', backgroundColor: 'white', color: 'black', gap: '1rem', cursor: 'pointer', transition: '0.3s transform' }}>
              <div style={{ background: 'rgba(245, 158, 11, 0.2)', padding: '1rem', borderRadius: '1rem', color: 'var(--warning)' }}><Bookmark size={32} /></div>
              <div><p style={{ color: 'black' }}>Issued</p><h3>{stats.total_issued_books}</h3></div>
            </div>
          </div>
        )
      }

      {
        activeTab === 'students' && (
          <div className="glass-card">
            <h3 style={{ textAlign: 'center', color: 'white', marginBottom: '0.5rem' }}>Registered Students</h3>
            <div style={{ borderRadius: '0.75rem', overflow: 'hidden', border: '1px solid var(--border)' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>S.No</th>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Name</th>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Username</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => (
                    <tr key={student.id} className="issued-row">
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontWeight: '600', fontSize: '0.875rem' }}>{index + 1}</td>
                      <td style={{ padding: '1rem 1.25rem', color: '#f1f5f9', fontWeight: '500' }}>{student.name || 'N/A'}</td>
                      <td style={{ padding: '1rem 1.25rem', color: 'var(--accent)', fontWeight: '500' }}>{student.username}</td>
                    </tr>
                  ))}
                  {students.length === 0 && <tr><td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No students registered yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )
      }

      {
        activeTab === 'issued' && (
          <div className="glass-card">
            <h3 style={{ textAlign: 'center', color: 'var(--text-main)', marginBottom: '1.5rem' }}>Issued Books</h3>
            <div style={{ borderRadius: '0.75rem', overflow: 'hidden', border: '1px solid black' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>S.No</th>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Book Title</th>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Student Name</th>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Issue Date</th>
                    <th style={{ padding: '1rem 1.25rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Return Date</th>
                  </tr>
                </thead>
                <tbody>
                  {issuedBooks.map((item, index) => (
                    <tr key={item.id} className="issued-row">
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontWeight: '600', fontSize: '0.875rem' }}>{index + 1}</td>
                      <td style={{ padding: '1rem 1.25rem', color: '#f1f5f9', fontWeight: '500' }}>{item.book_title}</td>
                      <td style={{ padding: '1rem 1.25rem', color: 'var(--accent)', fontWeight: '500' }}>{item.user_name}</td>
                      <td style={{ padding: '1rem 1.25rem', color: '#10b981', fontWeight: '500' }}>{item.issue_date}</td>
                      <td style={{ padding: '1rem 1.25rem', color: '#f59e0b', fontWeight: '500' }}>{item.return_date}</td>
                    </tr>
                  ))}
                  {issuedBooks.length === 0 && <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No books currently issued.</td></tr>}
                </tbody>
              </table>
            </div>
          </div >
        )
      }

      {
        activeTab === 'books' && (
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ color: 'white' }}>Book Inventory</h3>
              <button onClick={() => setShowAddModal(true)} className="btn btn-accent"><Plus size={18} /> Add Book</button>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Image</th>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Category</th>
                    <th>Published</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {books.map((book, index) => (
                    <tr key={book.id}>
                      <td>{index + 1}</td>
                      <td>
                        {book.image ? <img src={book.image} style={{ width: '50px', height: '70px', objectFit: 'cover', borderRadius: '6px', boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }} /> : <span>No Image</span>}
                      </td>
                      <td>{book.title}</td>
                      <td>{book.author}</td>
                      <td><span>{book.category}</span></td>
                      <td>{formatYear(book.year)}</td>
                      <td><span>{book.quantity}</span></td>
                      <td>
                        <button
                          onClick={() => {
                            setEditingBook(book);
                            setNewBook({ title: book.title, author: book.author, category: book.category, year: book.year || '', quantity: book.quantity });
                            setShowAddModal(true);
                          }}
                          style={{ color: 'yellow', background: 'none', border: 'none', cursor: 'pointer', marginRight: '1rem' }}
                        >
                          <Edit size={18} />
                        </button>
                        <button onClick={() => deleteBook(book.id)} style={{ color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer' }}><Trash2 size={18} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }

      {
        activeTab === 'requests' && (
          <div className="glass-card" style={{ background: 'orange' }}>
            <h3 style={{ textAlign: 'center', color: 'white' }}>Pending Requests</h3>
            <div style={{ marginTop: '1rem' }}>
              {requests.length === 0 ? <p>No pending requests</p> : requests.map(req => (
                <div key={req.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', background: 'var(--bg-card)' }}>
                  <div>
                    <h4 style={{ color: 'var(--primary)' }}>{req.book_title}</h4>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Requested by: <strong>{req.user_name}</strong></p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={() => handleAction(req.id, 'approve')} className="btn" style={{ background: 'var(--success)', color: 'white' }}><Check size={18} /> Approve</button>
                    <button onClick={() => handleAction(req.id, 'reject')} className="btn" style={{ background: 'var(--error)', color: 'white' }}><X size={18} /> Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      }

      {
        showAddModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '500px', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}>
              <h3>{editingBook ? 'Update Book' : 'Add New Book'}</h3>
              <form onSubmit={handleAddBook} style={{ marginTop: '1.5rem' }}>
                <div className="input-group"><label>Title</label><input type="text" color='white' required value={newBook.title} onChange={e => setNewBook({ ...newBook, title: e.target.value })} style={{ color: 'white' }} /></div>
                <div className="input-group"><label>Author</label><input type="text" color='white' required value={newBook.author} onChange={e => setNewBook({ ...newBook, author: e.target.value })} style={{ color: 'white' }} /></div>
                <div className="input-group"><label>Category</label><input type="text" color='white' required value={newBook.category} onChange={e => setNewBook({ ...newBook, category: e.target.value })} style={{ color: 'white' }} /></div>
                <div className="input-group"><label>Publication Date</label><input type="date" color='white' value={newBook.year} onChange={e => setNewBook({ ...newBook, year: e.target.value })} style={{ color: 'white' }} /></div>
                <div className="input-group"><label>Quantity</label><input type="number" color='white' required value={newBook.quantity} onChange={e => setNewBook({ ...newBook, quantity: e.target.value })} style={{ color: 'white' }} /></div>
                <div className="input-group"><label>Image</label><input type="file" color='white' onChange={e => setNewBook({ ...newBook, image: e.target.files[0] })} /></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
                  <button type="button" onClick={() => { setShowAddModal(false); setEditingBook(null); setNewBook({ title: '', author: '', category: '', year: '', quantity: 1 }); }} style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: '0.5rem' }}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 2rem' }}>{editingBook ? 'Update' : 'Add'} Book</button>
                </div>
              </form>
            </div>
          </div>
        )
      }
    </div >
  );
};

export default AdminDashboard;
