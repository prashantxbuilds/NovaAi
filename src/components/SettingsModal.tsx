import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  IconAdjustmentsHorizontal,
  IconBell,
  IconCamera,
  IconCheck,
  IconChevronDown,
  IconDownload,
  IconHelpCircle,
  IconLayoutGrid,
  IconLock,
  IconLogout,
  IconMoon,
  IconSearch,
  IconShieldCheck,
  IconSun,
  IconTrash,
  IconUser,
  IconX,
} from '@tabler/icons-react';
import type { AppSettings, ResolvedTheme, UserProfile } from '../types/chat';

type SettingsTabId = 'account' | 'preferences' | 'capabilities' | 'notifications' | 'privacy';

interface SettingsModalProps {
  isOpen: boolean;
  user: UserProfile;
  appSettings: AppSettings;
  dictationLanguage: 'en-US' | 'hi-IN';
  chatCount: number;
  resolvedTheme: ResolvedTheme;
  onClose: () => void;
  onSaveProfile: (updates: Partial<UserProfile>) => void;
  onUpdateAppSettings: (updates: Partial<AppSettings>) => void;
  onChangeDictationLanguage: (lang: 'en-US' | 'hi-IN') => void;
  onToggleTheme: () => void;
  onTestAlert: () => void;
  onExportChats: () => void;
  onClearAllChats: () => void;
  onSignOut: () => void;
}

const SETTINGS_TABS: {
  id: SettingsTabId;
  label: string;
  keywords: string;
  icon: 'user' | 'sliders' | 'grid' | 'bell' | 'lock';
}[] = [
  { id: 'account', label: 'Account', keywords: 'profile photo name nickname greet sign out dark theme', icon: 'user' },
  { id: 'preferences', label: 'Preferences', keywords: 'enter send language greeting dictation', icon: 'sliders' },
  { id: 'capabilities', label: 'Capabilities', keywords: 'voice mode dictation microphone', icon: 'grid' },
  { id: 'notifications', label: 'Notifications', keywords: 'alerts response completion sound chime', icon: 'bell' },
  { id: 'privacy', label: 'Privacy', keywords: 'storage export clear history local zip download project', icon: 'lock' },
];

export function SettingsModal({
  isOpen,
  user,
  appSettings,
  dictationLanguage,
  chatCount,
  resolvedTheme,
  onClose,
  onSaveProfile,
  onUpdateAppSettings,
  onChangeDictationLanguage,
  onToggleTheme,
  onTestAlert,
  onExportChats,
  onClearAllChats,
  onSignOut,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>('account');
  const [tabSearch, setTabSearch] = useState('');
  const [draftName, setDraftName] = useState(user.name);
  const [draftNickname, setDraftNickname] = useState(
    user.nickname ?? (user.name.trim().split(/\s+/)[0] || user.name),
  );
  const [draftAvatar, setDraftAvatar] = useState<string | undefined>(user.avatarUrl);
  const [greetByName, setGreetByName] = useState(user.greetByName ?? true);
  const [confirmClearChats, setConfirmClearChats] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftName(user.name);
    setDraftNickname(user.nickname ?? (user.name.trim().split(/\s+/)[0] || user.name));
    setDraftAvatar(user.avatarUrl);
    setGreetByName(user.greetByName ?? true);
    setTabSearch('');
    setConfirmClearChats(false);
    setSavedNotice(false);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, user, onClose]);

  if (!isOpen) return null;

  const flashSaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  };

  const commitName = (nextName: string) => {
    const trimmed = nextName.trim();
    if (trimmed.length < 2) {
      setDraftName(user.name);
      return;
    }
    if (trimmed !== user.name) {
      onSaveProfile({ name: trimmed });
      flashSaved();
    }
  };

  const commitNickname = (nextNickname: string) => {
    const trimmed = nextNickname.trim();
    const fallback = user.name.trim().split(/\s+/)[0] || user.name;
    const finalNick = trimmed || fallback;
    setDraftNickname(finalNick);
    if (finalNick !== (user.nickname ?? fallback)) {
      onSaveProfile({ nickname: finalNick });
      flashSaved();
    }
  };

  const handlePhotoSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftAvatar(reader.result);
        onSaveProfile({ avatarUrl: reader.result });
        flashSaved();
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleRemovePhoto = () => {
    setDraftAvatar(undefined);
    onSaveProfile({ avatarUrl: undefined });
    flashSaved();
  };

  const query = tabSearch.trim().toLowerCase();
  const filteredTabs = query
    ? SETTINGS_TABS.filter(
        (tab) =>
          tab.label.toLowerCase().includes(query) || tab.keywords.toLowerCase().includes(query),
      )
    : SETTINGS_TABS;

  const renderTabIcon = (icon: (typeof SETTINGS_TABS)[number]['icon']) => {
    const props = { size: 15, stroke: 1.75, className: 'shrink-0', 'aria-hidden': true as const };
    switch (icon) {
      case 'user':
        return <IconUser {...props} />;
      case 'sliders':
        return <IconAdjustmentsHorizontal {...props} />;
      case 'grid':
        return <IconLayoutGrid {...props} />;
      case 'bell':
        return <IconBell {...props} />;
      case 'lock':
        return <IconLock {...props} />;
    }
  };

  const renderSwitch = (
    checked: boolean,
    label: string,
    onToggle: () => void,
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        onToggle();
        flashSaved();
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green ${
        checked ? 'border-transparent bg-light-green' : 'border-light-border bg-light-surface'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 translate-y-[1px] rounded-full transition-transform duration-state-change ${
          checked ? 'translate-x-4 bg-light-bg' : 'translate-x-0.5 bg-light-muted'
        }`}
      />
    </button>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-md bg-light-text/30 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="animate-fade-up w-full max-w-[920px] h-[min(680px,92dvh)] sm:h-[min(680px,88dvh)] min-h-0 rounded-xl bg-light-bg border border-light-border shadow-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-md sm:px-lg py-3 border-b border-light-border flex items-center justify-between shrink-0 bg-light-bg">
          <div className="flex items-center gap-sm">
            <h2 id="settings-modal-title" className="text-[15px] font-semibold text-light-text">
              Settings
            </h2>
            {savedNotice && (
              <span
                role="status"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-light-green"
              >
                <IconCheck size={13} stroke={2} aria-hidden="true" />
                <span>Saved</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
          >
            <IconX size={17} stroke={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Two-Pane Body */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Left Navigation Column */}
          <aside className="md:w-[220px] shrink-0 p-sm border-b md:border-b-0 md:border-r border-light-border bg-light-bg flex flex-col gap-sm">
            <label className="relative flex items-center">
              <IconSearch
                size={14}
                stroke={1.75}
                className="text-light-muted absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={tabSearch}
                onChange={(event) => {
                  const val = event.target.value;
                  setTabSearch(val);
                  const lower = val.trim().toLowerCase();
                  if (lower) {
                    const match = SETTINGS_TABS.find(
                      (t) =>
                        t.label.toLowerCase().includes(lower) ||
                        t.keywords.toLowerCase().includes(lower),
                    );
                    if (match) setActiveTab(match.id);
                  }
                }}
                placeholder="Search"
                aria-label="Search settings"
                className="w-full pl-8 pr-sm h-9 sm:h-8 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green"
              />
            </label>

            <nav aria-label="Settings sections" className="flex md:flex-col gap-1 md:gap-0.5 overflow-x-auto pb-0.5 md:pb-0">
              {filteredTabs.length > 0 ? (
                filteredTabs.map((tab) => {
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`shrink-0 flex items-center gap-sm px-sm py-2 md:py-1.5 rounded-md text-[13px] whitespace-nowrap transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green ${
                        isSelected
                          ? 'bg-light-surface text-light-text font-medium'
                          : 'text-light-muted hover:text-light-text hover:bg-light-surface/60'
                      }`}
                    >
                      {renderTabIcon(tab.icon)}
                      <span>{tab.label}</span>
                    </button>
                  );
                })
              ) : (
                <p className="px-sm py-2 text-[12px] text-light-muted">No matching section</p>
              )}
            </nav>
          </aside>

          {/* Right Content Pane */}
          <div className="flex-1 overflow-y-auto px-md sm:px-xl py-md sm:py-lg">
            {activeTab === 'account' && (
              <div className="flex flex-col">
                <h3 className="text-[14px] font-semibold text-light-text mb-2">Profile</h3>

                {/* Profile photo */}
                <div className="py-3 border-b border-light-border flex items-center justify-between gap-md">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] text-light-text">Profile photo</span>
                    <span title="Click avatar to upload or change your photo" className="inline-flex">
                      <IconHelpCircle
                        size={14}
                        stroke={1.75}
                        className="text-light-muted"
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  <div className="flex items-center gap-sm">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                      aria-label="Upload profile photo"
                    />
                    {draftAvatar && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        aria-label="Remove profile photo"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-light-border text-[12px] text-light-red hover:bg-light-surface transition-colors duration-state-change"
                      >
                        <IconTrash size={13} stroke={1.75} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label={draftAvatar ? 'Change profile photo' : 'Upload profile photo'}
                      title={draftAvatar ? 'Change profile photo' : 'Upload profile photo'}
                      className="group relative w-9 h-9 rounded-full bg-light-surface border border-light-border flex items-center justify-center overflow-hidden shrink-0 hover:border-light-muted transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
                    >
                      {draftAvatar ? (
                        <img
                          src={draftAvatar}
                          alt={user.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[13px] font-medium text-light-text">
                          {user.initials}
                        </span>
                      )}
                      <span className="absolute inset-0 bg-light-text/40 text-light-on-primary opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-state-change">
                        <IconCamera size={14} stroke={1.75} aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                </div>

                {/* Full name */}
                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <div className="min-w-0">
                    <label htmlFor="settings-full-name" className="text-[13px] text-light-text block">
                      Full name
                    </label>
                    <p className="text-[12px] text-light-muted truncate">{user.email}</p>
                  </div>
                  <input
                    id="settings-full-name"
                    type="text"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    onBlur={() => commitName(draftName)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.currentTarget.blur();
                      }
                    }}
                    className="w-full sm:w-[260px] h-9 sm:h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text focus:outline-none focus:ring-1 focus:ring-light-green focus:border-light-green transition-colors duration-state-change"
                  />
                </div>

                {/* What should Nova call you? */}
                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <label htmlFor="settings-nickname" className="text-[13px] text-light-text">
                    What should Nova call you?
                  </label>
                  <input
                    id="settings-nickname"
                    type="text"
                    value={draftNickname}
                    onChange={(event) => setDraftNickname(event.target.value)}
                    onBlur={() => commitNickname(draftNickname)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.currentTarget.blur();
                      }
                    }}
                    className="w-full sm:w-[260px] h-9 sm:h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text focus:outline-none focus:ring-1 focus:ring-light-green focus:border-light-green transition-colors duration-state-change"
                  />
                </div>

                {/* Greet you by name */}
                <div className="py-3 border-b border-light-border flex items-center justify-between gap-md">
                  <div>
                    <span className="text-[13px] text-light-text block">
                      Greet you by name in this app
                    </span>
                    <p className="text-[12px] text-light-muted">
                      Show your nickname on the empty conversation screen.
                    </p>
                  </div>
                  {renderSwitch(greetByName, 'Greet you by name in this app', () => {
                    const next = !greetByName;
                    setGreetByName(next);
                    onSaveProfile({ greetByName: next });
                  })}
                </div>

                {/* Session */}
                <div className="mt-lg pt-xs">
                  <h4 className="text-[14px] font-semibold text-light-text mb-2">Session</h4>
                  <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                    <div>
                      <p className="text-[13px] text-light-text">Sign out of Nova</p>
                      <p className="text-[12px] text-light-muted">
                        Return to the sign-in screen on this browser.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSignOut();
                      }}
                      className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-red hover:border-light-red/40 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
                    >
                      <IconLogout size={14} stroke={1.75} aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>

                {/* Theme below Session */}
                <div className="mt-lg pt-xs">
                  <h4 className="text-[14px] font-semibold text-light-text mb-2">Appearance</h4>
                  <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                    <div>
                      <p className="text-[13px] text-light-text">Dark theme</p>
                      <p className="text-[12px] text-light-muted">
                        Switch between light and dark workspace theme.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleTheme();
                        flashSaved();
                      }}
                      aria-pressed={resolvedTheme === 'dark'}
                      className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
                    >
                      {resolvedTheme === 'dark' ? (
                        <>
                          <IconSun size={14} stroke={1.75} className="text-light-green" aria-hidden="true" />
                          <span>Switch to light</span>
                        </>
                      ) : (
                        <>
                          <IconMoon size={14} stroke={1.75} aria-hidden="true" />
                          <span>Enable dark theme</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div className="flex flex-col">
                <h3 className="text-[14px] font-semibold text-light-text mb-2">Preferences</h3>

                <div className="py-3 border-b border-light-border flex items-center justify-between gap-md">
                  <div>
                    <p className="text-[13px] text-light-text">Greet you by name in this app</p>
                    <p className="text-[12px] text-light-muted">
                      Display your name on the New chat welcome header.
                    </p>
                  </div>
                  {renderSwitch(greetByName, 'Greet you by name in this app', () => {
                    const next = !greetByName;
                    setGreetByName(next);
                    onSaveProfile({ greetByName: next });
                  })}
                </div>

                <div className="py-3 border-b border-light-border flex items-center justify-between gap-md">
                  <div>
                    <p className="text-[13px] text-light-text">Press Enter to send messages</p>
                    <p className="text-[12px] text-light-muted">
                      {appSettings.enterToSend
                        ? 'Enter sends your message; Shift+Enter inserts a new line.'
                        : 'Enter inserts a new line; use Ctrl/Cmd+Enter or Send button.'}
                    </p>
                  </div>
                  {renderSwitch(appSettings.enterToSend, 'Press Enter to send messages', () => {
                    onUpdateAppSettings({ enterToSend: !appSettings.enterToSend });
                  })}
                </div>

                <div className="py-3 border-b border-light-border flex items-center justify-between gap-md">
                  <div>
                    <label
                      htmlFor="settings-dictation-lang"
                      className="text-[13px] text-light-text block"
                    >
                      Voice dictation language
                    </label>
                    <p className="text-[12px] text-light-muted">
                      Used by microphone dictation and Voice Mode.
                    </p>
                  </div>
                  <div className="relative">
                    <select
                      id="settings-dictation-lang"
                      value={dictationLanguage}
                      onChange={(event) => {
                        onChangeDictationLanguage(event.target.value as 'en-US' | 'hi-IN');
                        flashSaved();
                      }}
                      className="appearance-none pr-7 pl-2.5 h-8 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text hover:border-light-muted focus:outline-none focus:ring-1 focus:ring-light-green cursor-pointer"
                    >
                      <option value="en-US">English</option>
                      <option value="hi-IN">Hindi / Hinglish</option>
                    </select>
                    <IconChevronDown
                      size={14}
                      stroke={1.75}
                      className="text-light-muted absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'capabilities' && (
              <div className="flex flex-col">
                <h3 className="text-[14px] font-semibold text-light-text mb-2">Capabilities</h3>

                <div className="py-3 border-b border-light-border flex items-center justify-between gap-md">
                  <div>
                    <p className="text-[13px] text-light-text">Voice mode &amp; dictation</p>
                    <p className="text-[12px] text-light-muted">
                      Show microphone dictation and interactive Voice Mode controls in the composer.
                    </p>
                  </div>
                  {renderSwitch(appSettings.enableVoiceMode, 'Voice mode and dictation', () => {
                    onUpdateAppSettings({ enableVoiceMode: !appSettings.enableVoiceMode });
                  })}
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="flex flex-col">
                <h3 className="text-[14px] font-semibold text-light-text mb-2">Notifications</h3>

                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <div>
                    <p className="text-[13px] text-light-text">Response completion alerts</p>
                    <p className="text-[12px] text-light-muted">
                      Show a subtle toast and soft audio chime when Nova finishes a reply.
                    </p>
                  </div>
                  <div className="flex items-center gap-sm shrink-0">
                    <button
                      type="button"
                      onClick={onTestAlert}
                      className="px-2.5 py-1 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
                    >
                      Test alert
                    </button>
                    {renderSwitch(
                      appSettings.responseAlerts,
                      'Response completion alerts',
                      () => {
                        onUpdateAppSettings({ responseAlerts: !appSettings.responseAlerts });
                      },
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="flex flex-col">
                <h3 className="text-[14px] font-semibold text-light-text mb-2">Privacy</h3>

                <div className="py-3 border-b border-light-border flex items-center justify-between gap-md">
                  <div className="flex items-start gap-sm">
                    <IconShieldCheck
                      size={16}
                      stroke={1.75}
                      className="text-light-green mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[13px] text-light-text">Save chats &amp; projects locally</p>
                      <p className="text-[12px] text-light-muted">
                        Persist your chats, projects, and saved library items in this workspace.
                      </p>
                    </div>
                  </div>
                  {renderSwitch(
                    appSettings.saveChatsLocally,
                    'Save chats and projects locally',
                    () => {
                      onUpdateAppSettings({ saveChatsLocally: !appSettings.saveChatsLocally });
                    },
                  )}
                </div>

                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <div>
                    <p className="text-[13px] text-light-text">Export conversation history</p>
                    <p className="text-[12px] text-light-muted">
                      Download all {chatCount} conversation{chatCount === 1 ? '' : 's'} as a JSON file.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onExportChats}
                    disabled={chatCount === 0}
                    className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted disabled:opacity-40 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
                  >
                    <IconDownload size={14} stroke={1.75} aria-hidden="true" />
                    <span>Export JSON</span>
                  </button>
                </div>

                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <div>
                    <p className="text-[13px] text-light-text">Clear all conversations</p>
                    <p className="text-[12px] text-light-muted">
                      Permanently delete all chat threads from this workspace.
                    </p>
                  </div>
                  {confirmClearChats ? (
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmClearChats(false)}
                        className="px-2.5 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] text-light-text hover:border-light-muted"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllChats();
                          setConfirmClearChats(false);
                          flashSaved();
                        }}
                        className="px-2.5 py-1.5 rounded-md bg-light-red text-light-on-primary text-[12px] font-medium hover:opacity-90"
                      >
                        Confirm delete
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearChats(true)}
                      disabled={chatCount === 0}
                      className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-red hover:border-light-red/40 disabled:opacity-40 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
                    >
                      <IconTrash size={14} stroke={1.75} aria-hidden="true" />
                      <span>Clear all</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
