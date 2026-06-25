import React from 'react';

interface UserAvatarProps {
  name: string;
  avatar?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-xl',
};

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export const UserAvatar: React.FC<UserAvatarProps> = ({ name, avatar, size = 'md', className = '' }) => {
  const sizeClass = SIZE_MAP[size];
  const base = `${sizeClass} rounded-full flex-shrink-0 ${className}`;

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`${base} object-cover`}
      />
    );
  }

  return (
    <div className={`${base} bg-primary-100 text-primary-600 flex items-center justify-center font-bold`}>
      {getInitials(name)}
    </div>
  );
};
