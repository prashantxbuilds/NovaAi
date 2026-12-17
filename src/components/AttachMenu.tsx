import { IconCamera, IconFileText, IconPhoto } from '@tabler/icons-react';
import type { AttachmentType } from '../types/chat';

interface AttachMenuProps {
  id: string;
  onSelect: (type: AttachmentType) => void;
}

const ATTACH_OPTIONS: { type: AttachmentType; label: string }[] = [
  { type: 'image', label: 'Image' },
  { type: 'file', label: 'File' },
  { type: 'camera', label: 'Camera' },
];

export function AttachMenu({ id, onSelect }: AttachMenuProps) {
  const renderIcon = (type: AttachmentType) => {
    const iconProps = {
      size: 17,
      stroke: 1.75,
      className: 'text-light-muted dark:text-dark-muted shrink-0',
      'aria-hidden': true as const,
    };

    switch (type) {
      case 'image':
        return <IconPhoto {...iconProps} />;
      case 'file':
        return <IconFileText {...iconProps} />;
      case 'camera':
        return <IconCamera {...iconProps} />;
    }
  };

  return (
    <div
      id={id}
      role="menu"
      aria-label="Attachment options"
      className="absolute bottom-14 left-0 w-44 max-w-[calc(100vw-2rem)] p-xs rounded-lg bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm z-30"
    >
      {ATTACH_OPTIONS.map((option) => (
        <button
          key={option.type}
          type="button"
          role="menuitem"
          onClick={() => onSelect(option.type)}
          className="w-full flex items-center gap-sm px-sm py-sm rounded-md text-left hover:bg-light-surface dark:hover:bg-dark-bg text-light-text dark:text-dark-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
        >
          {renderIcon(option.type)}
          <span className="font-body text-body-md">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
