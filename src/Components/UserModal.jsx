import { useState } from 'react'
import { Avatar, Icon } from './DashboardPrimitives.jsx'

function UserModal({ modal, onClose, onSave, onDelete, onLogout, isSaving, isDeleting }) {
  const isForm = modal.type === 'create' || modal.type === 'edit'
  const isBusy = isSaving || isDeleting
  const [form, setForm] = useState(() => modal.user || { name: '', email: '', role: '', team: 'Design', status: 'Active' })
  const [error, setError] = useState('')

  function updateFormField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }))
    if (error) setError('')
  }

  function submit(event) {
    event.preventDefault()
    const email = form.email.trim()
    if (!form.name.trim() || !email || !form.role.trim()) {
      setError('Please complete all required fields.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    onSave({ ...form, name: form.name.trim(), email, role: form.role.trim() })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (!isBusy && event.target === event.currentTarget) onClose() }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button type="button" className="modal-close" aria-label="Close dialog" onClick={onClose} disabled={isBusy}><Icon name="close" size={18} /></button>
        {isForm ? (
          <form onSubmit={submit}>
            <div className="modal-icon"><Icon name={modal.type === 'edit' ? 'edit' : 'users'} size={21} /></div>
            <h2 id="modal-title">{modal.type === 'edit' ? 'Edit user' : 'Add a new user'}</h2>
            <p className="modal-description">{modal.type === 'edit' ? 'Update this member’s details and workspace access.' : 'Add a new member to your workspace.'}</p>
            <label className="form-field">Full name <span>*</span><input autoFocus value={form.name} onChange={(event) => updateFormField('name', event.target.value)} placeholder="Eeswaran K" disabled={isSaving} /></label>
            <label className="form-field">Email address <span>*</span><input type="email" value={form.email} onChange={(event) => updateFormField('email', event.target.value)} placeholder="username@gmail.com" disabled={isSaving} /></label>
            <label className="form-field">Role <span>*</span><input value={form.role} onChange={(event) => updateFormField('role', event.target.value)} placeholder="e.g. Product Designer" disabled={isSaving} /></label>
            <div className="form-row">
              <label className="form-field">Team<select value={form.team} onChange={(event) => updateFormField('team', event.target.value)} disabled={isSaving}>{['Design', 'Engineering', 'Product', 'Marketing', 'Support'].map((team) => <option key={team}>{team}</option>)}</select></label>
              <label className="form-field">Status<select value={form.status} onChange={(event) => updateFormField('status', event.target.value)} disabled={isSaving}>{['Active', 'Pending', 'Inactive'].map((status) => <option key={status}>{status}</option>)}</select></label>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="button button-secondary" onClick={onClose} disabled={isSaving}>Cancel</button>
              <button type="submit" className="button button-primary" disabled={isSaving}>
                {isSaving && modal.type === 'create' && <span className="spinner" aria-hidden="true" />}
                {isSaving ? modal.type === 'create' ? 'Adding user…' : 'Saving…' : modal.type === 'edit' ? 'Save changes' : 'Add user'}
              </button>
            </div>
          </form>
        ) : modal.type === 'view' ? (
          <div className="user-detail">
            <div className="detail-avatar"><Avatar user={modal.user} /></div>
            <span className="detail-kicker">USER PROFILE</span>
            <h2 id="modal-title">{modal.user.name}</h2>
            <p className="modal-description">{modal.user.email}</p>
            <div className="detail-list">
              <div><span>Role</span><strong>{modal.user.role}</strong></div>
              <div><span>Team</span><strong>{modal.user.team}</strong></div>
              <div><span>Status</span><strong><span className={`status-badge ${modal.user.status.toLowerCase()}`}><i />{modal.user.status}</span></strong></div>
              <div><span>Date added</span><strong>{modal.user.joined}</strong></div>
            </div>
            <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Close</button><button type="button" className="button button-primary" onClick={onClose}>Done</button></div>
          </div>
        ) : modal.type === 'logout' ? (
          <div className="logout-confirm">
            <div className="modal-icon"><Icon name="logout" size={22} /></div>
            <h2 id="modal-title">Confirm logout</h2>
            <p className="modal-description">Are you sure, You want to logout?</p>
            <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>No</button><button type="button" className="button button-danger" onClick={onLogout}>Yes</button></div>
          </div>
        ) : (
          <div className="delete-confirm">
            <div className="delete-icon"><Icon name="trash" size={22} /></div>
            <h2 id="modal-title">Delete user?</h2>
            <p className="modal-description">This will permanently remove <strong>{modal.user.name}</strong> from your workspace. This action cannot be undone.</p>
            <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={isBusy}>Cancel</button><button type="button" className="button button-danger" onClick={() => onDelete(modal.user)} disabled={isBusy}>{isDeleting ? 'Deleting…' : 'Delete user'}</button></div>
          </div>
        )}
      </section>
    </div>
  )
}

export default UserModal
