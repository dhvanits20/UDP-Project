import React, { useState, useEffect } from 'react';
import { resolveAssetUrl } from '../utils/gameHelpers';

export const PRESET_AVATARS = [
  { id: 'cyber-ninja', label: 'Cyber Ninja', url: '/assets/avatars/cyber-ninja.svg' },
  { id: 'neon-bot', label: 'Neon Bot', url: '/assets/avatars/neon-bot.svg' },
  { id: 'pixel-knight', label: 'Pixel Knight', url: '/assets/avatars/pixel-knight.svg' },
  { id: 'astro-pilot', label: 'Astro Pilot', url: '/assets/avatars/astro-pilot.svg' },
  { id: 'shadow-mage', label: 'Shadow Mage', url: '/assets/avatars/shadow-mage.svg' },
  { id: 'mecha-wolf', label: 'Mecha Wolf', url: '/assets/avatars/mecha-wolf.svg' },
  { id: 'dragon-ace', label: 'Dragon Ace', url: '/assets/avatars/dragon-ace.svg' },
  { id: 'retro-ghost', label: 'Retro Ghost', url: '/assets/avatars/retro-ghost.svg' }
];

const ROLE_GRADIENTS = {
  admin: 'linear-gradient(135deg, #ef4444 0%, #b01ba5 100%)',
  developer: 'linear-gradient(135deg, #b01ba5 0%, #771680 100%)',
  player: 'linear-gradient(135deg, #b01ba5 0%, #4c1d95 100%)'
};

/**
 * Displays a user's selected/uploaded avatar image, falling back to styled initials.
 */
const UserAvatar = ({
  user,
  name,
  avatar,
  role,
  activeBorder,
  size = 38,
  radius = '50%',
  fontSize,
  className = '',
  style = {}
}) => {
  const displayName = user?.name || name || 'Player';
  const avatarPath = avatar !== undefined ? avatar : (user?.avatar || '');
  const userRole = role || user?.role || 'player';
  const hasNeonBorder = activeBorder !== undefined ? activeBorder : Boolean(user?.active_avatar_border);

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarPath]);

  const initials = displayName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'GM';

  const resolvedSrc = avatarPath ? resolveAssetUrl(avatarPath) : '';
  const showImage = Boolean(resolvedSrc && !imgError);

  const computedFontSize = fontSize || `${Math.max(11, Math.round(size * 0.36))}px`;

  return (
    <div
      className={className}
      title={displayName}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: radius,
        overflow: 'hidden',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        background: showImage ? '#120420' : (ROLE_GRADIENTS[userRole] || ROLE_GRADIENTS.player),
        color: '#ffffff',
        fontWeight: 800,
        fontFamily: "'Orbitron', 'Outfit', sans-serif",
        fontSize: computedFontSize,
        border: hasNeonBorder ? '2px solid #38bdf8' : '2px solid rgba(255, 255, 255, 0.22)',
        boxShadow: hasNeonBorder
          ? '0 0 18px rgba(217, 70, 239, 0.8), 0 0 10px rgba(56, 189, 248, 0.65)'
          : '0 4px 12px rgba(0, 0, 0, 0.35)',
        userSelect: 'none',
        ...style
      }}
    >
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={displayName}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block'
          }}
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

export default UserAvatar;
