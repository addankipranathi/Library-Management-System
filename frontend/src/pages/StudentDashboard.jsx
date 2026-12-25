import React, { useState, useEffect } from 'react';
import api from '../api';
import { Book as BookIcon, Clock, AlertCircle } from 'lucide-react';

const StudentDashboard = () => {
  const [books, setBooks] = useState([]);
  const [myBooks, setMyBooks] = useState([]);
  const [activeTab, setActiveTab] = useState('catalog');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchBooks();
    fetchMyBooks();
  }, []);

  const fetchBooks = async () => {
    const res = await api.get('books/');
    setBooks(res.data);
  };

  const fetchMyBooks = async () => {
    const res = await api.get('transactions/');
    setMyBooks(res.data);
  };

  const formatDate = (value) => {
    if (!value) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-');
      const date = new Date(year, parseInt(month) - 1, parseInt(day));
      return date.toLocaleDateString('default', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    if (/^\d{4}-\d{2}$/.test(value)) {
      const [year, month] = value.split('-');
      const date = new Date(year, parseInt(month) - 1);
      return date.toLocaleString('default', { month: 'long', year: 'numeric' });
    }
    return value;
  };

  const requestBook = async (bookId) => {
    try {
      await api.post('transactions/request_book/', { book_id: bookId });
      alert('Request sent successfully!');
      fetchMyBooks();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to request book');
    }
  };

  const returnBook = async (id) => {
    await api.post(`transactions/${id}/return_book/`);
    fetchMyBooks();
    fetchBooks();
  };

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button onClick={() => setActiveTab('catalog')} className={`btn ${activeTab === 'catalog' ? 'btn-accent' : ''}`} style={{ background: activeTab !== 'catalog' ? 'var(--bg-card)' : '', color: 'white' }}>Catalog</button>
        <button onClick={() => setActiveTab('mybooks')} className={`btn ${activeTab === 'mybooks' ? 'btn-accent' : ''}`} style={{ background: activeTab !== 'mybooks' ? 'var(--bg-card)' : '', color: 'white' }}>My Books</button>
      </div>

      {activeTab === 'catalog' && (
        <>
          <div style={{ marginBottom: '1.5rem' }}>
            <input
              type="text"
              placeholder="Search books by category or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-group"
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border, #ccc)',
                backgroundColor: 'white',
                color: 'black',
                fontSize: '1rem'
              }}
            />
          </div>
          <div className="grid-books">
            {books.filter(book => 
              (book.category && book.category.toLowerCase().includes(searchQuery.toLowerCase())) || 
              (book.title && book.title.toLowerCase().includes(searchQuery.toLowerCase()))
            ).map(book => (
              <div key={book.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', backgroundColor: 'white' }}>
                <div style={{ height: '200px', borderRadius: '0.5rem', marginBottom: '1rem', overflow: 'hidden' }}>
                  {book.image ? <img src={book.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', }}><BookIcon size={48} /></div>}
                </div>
                <p style={{ color: 'black', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>{book.category}</p>
                {book.year && <p style={{ color: '#64748b', fontSize: '0.75rem', marginBottom: '0.25rem' }}>{formatDate(book.year)}</p>}
                <h3 style={{ color: 'var(--primary)', marginBottom: '0.25rem', fontWeight: '700' }}>{book.title}</h3>
                <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: '1rem', fontStyle: 'italic' }}>by {book.author}</p>
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`badge ${book.quantity > 0 ? 'badge-green' : 'badge-red'}`}>
                    {book.quantity > 0 ? `${book.quantity} in stock` : 'Out of stock'}
                  </span>
                  {(() => {
                    const existingTx = myBooks.find(tx => tx.book === book.id && (tx.status === 'pending' || tx.status === 'issued'));
                    if (existingTx) {
                      return (
                        <button disabled className="btn" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'white' }}>
                          {existingTx.status.charAt(0).toUpperCase() + existingTx.status.slice(1)}
                        </button>
                      );
                    }
                    return (
                      <button
                        onClick={() => requestBook(book.id)}
                        disabled={book.quantity === 0}
                        className="btn btn-accent"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                      >
                        Request
                      </button>
                    );
                  })()}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {activeTab === 'mybooks' && (
        <div className="glass-card">
          <h3>Your Transactions</h3>
          <div style={{ marginTop: '1.5rem' }}>
            {myBooks.length === 0 ? <p>No transactions found.</p> : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid black' }}>
                    <th style={{ padding: '1rem' }}>Book</th>
                    <th style={{ padding: '1rem' }}>Status</th>
                    <th style={{ padding: '1rem' }}>Due Date</th>
                    <th style={{ padding: '1rem' }}>Fine</th>
                    <th style={{ padding: '1rem' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myBooks.map(tx => (
                    <tr key={tx.id} style={{ borderBottom: '1px solid black' }}>
                      <td style={{ padding: '1rem' }}>{tx.book_title}</td>
                      <td style={{ padding: '1rem' }}>
                        <span className={`badge ${tx.status === 'issued' ? 'badge-blue' : tx.status === 'returned' ? 'badge-green' : 'badge-red'}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td style={{ padding: '1rem' }}>{tx.return_date || 'N/A'}</td>
                      <td style={{ padding: '1rem' }}>
                        {tx.fine > 0 ? <span style={{ color: 'var(--error)' }}>₹{tx.fine}</span> : '₹0'}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        {tx.status === 'issued' && (
                          <button onClick={() => returnBook(tx.id)} className="btn" style={{ background: 'pink', padding: '0.5rem' }}>Return</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
