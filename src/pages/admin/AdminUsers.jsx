import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { adminGetUsers } from '../../services/api';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    setStatus('loading');
    adminGetUsers()
      .then((list) => {
        setUsers(list);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  }, []);

  return (
    <AdminLayout title="Registered Users" subtitle="Read-only directory of tourist and administrator accounts.">
      {status === 'loading' && (
        <div className="state">
          <div className="spinner" />
          Loading users…
        </div>
      )}

      {status === 'error' && <div className="state">Couldn’t load user accounts.</div>}

      {status === 'ok' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Preferred Language</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`chip ${u.role === 'admin' ? 'emerald' : ''}`}>{u.role}</span>
                  </td>
                  <td>{u.preferredLang}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
