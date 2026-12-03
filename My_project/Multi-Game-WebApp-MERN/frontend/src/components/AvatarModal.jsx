import React, { useState, useEffect } from 'react';
import axios from 'axios';
import UserAvatar, { PRESET_AVATARS } from './UserAvatar';
import { API_BASE, getStoredUser } from '../utils/gameHelpers';

/**
 * Reusable modal allowing any logged-in user (Player, Developer, Admin)
 * to choose a preset gaming avatar, upload a custom image, or reset to initials.
 */
const AvatarModal = ({ isOpen, onClose, user, onAvatarUpdated }) => {
  const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (isOpen) {
      setSelectedAvatar(user?.avatar || '');
      setFeedback({ type: '', text: '' });
    }
  }, [isOpen, user?.avatar]);

  if (!isOpen) return null;

  const syncLocalStorageUser = (updatedFields) => {
    const stored = getStoredUser() || {};
    localStorage.setItem('user', JSON.stringify({ ...stored, ...updatedFields }));
    window.dispatchEvent(new Event('auth-change'));
  };

  const handleSavePreset = async (avatarUrl) => {
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const res = await axios.put(
        `${API_BASE}/api/users/profile`,
        { avatar: avatarUrl },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedAvatar(res.data.avatar || '');
      syncLocalStorageUser({ avatar: res.data.avatar || '' });
      if (onAvatarUpdated) onAvatarUpdated(res.data.avatar || '');
      setFeedback({ type: 'success', text: 'Avatar updated!' });
      setTimeout(() => onClose(), 700);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save avatar' });
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Image must be smaller than 5MB.' });
      return;
    }

    setUploading(true);
    setFeedback({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await axios.post(`${API_BASE}/api/users/avatar`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      const nextAvatar = res.data.avatar || '';
      setSelectedAvatar(nextAvatar);
      syncLocalStorageUser({ avatar: nextAvatar });
      if (onAvatarUpdated) onAvatarUpdated(nextAvatar);
      setFeedback({ type: 'success', text: 'Custom avatar uploaded!' });
      setTimeout(() => onClose(), 700);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to upload image' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.78)', backdropFilter: 'blur(8px)', padding: '20px' }}>
      <div style={{ background: '#1c0933', border: '1px solid rgba(176, 27, 165, 0.5)', borderRadius: '20px', padding: '28px', width: '100%', maxWidth: '480px', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0, color: '#fff' }}>Choose Your Avatar</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '14px', borderRadius: '14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '18px' }}>
          <UserAvatar user={{ ...user, avatar: selectedAvatar }} size={64} radius="16px" />
          <div style={{ flex: 1 }}>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: '15px' }}>{user?.name}</div>
            <div style={{ color: '#94a3b8', fontSize: '12px', marginTop: '2px' }}>Select a gaming preset below or upload your own photo.</div>
          </div>
        </div>

        {feedback.text && (
          <div style={{
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '14px',
            fontSize: '13px',
            fontWeight: 600,
            background: feedback.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            color: feedback.type === 'success' ? '#34d399' : '#f87171',
            border: `1px solid ${feedback.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
          }}>
            {feedback.text}
          </div>
        )}

        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>
            Gaming Avatars
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
            {PRESET_AVATARS.map((preset) => {
              const isSelected = selectedAvatar === preset.url;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedAvatar(preset.url)}
                  style={{
                    padding: '8px 6px',
                    borderRadius: '12px',
                    background: isSelected ? 'rgba(217, 70, 239, 0.22)' : 'rgba(255, 255, 255, 0.04)',
                    border: isSelected ? '2px solid #d946ef' : '1px solid rgba(255, 255, 255, 0.1)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#e2e8f0'
                  }}
                >
                  <img src={preset.url} alt={preset.label} style={{ width: '48px', height: '48px', borderRadius: '10px', objectFit: 'cover' }} />
                  <span style={{ fontSize: '10px', fontWeight: 600 }}>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '18px' }}>
          <label
            style={{
              flex: 1,
              textAlign: 'center',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(56, 189, 248, 0.14)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              color: '#38bdf8',
              fontSize: '13px',
              fontWeight: 700,
              cursor: uploading ? 'wait' : 'pointer',
              margin: 0
            }}
          >
            {uploading ? 'Uploading...' : '📁 Upload Custom Image'}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleFileUpload} disabled={uploading} style={{ display: 'none' }} />
          </label>
          <button
            type="button"
            onClick={() => setSelectedAvatar('')}
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#cbd5e1',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Use Initials
          </button>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => handleSavePreset(selectedAvatar)}
            className="dash-btn-primary"
            style={{ flex: 1 }}
          >
            {saving ? 'Saving...' : 'Save Avatar'}
          </button>
          <button type="button" onClick={onClose} className="dash-btn-secondary">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default AvatarModal;
