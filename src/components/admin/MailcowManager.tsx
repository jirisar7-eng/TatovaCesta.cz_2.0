import React from 'react';
import { useMailcowManager } from './mailcow/useMailcowManager';
import { MailcowHeader } from './mailcow/MailcowHeader';
import { CreateMailboxCard } from './mailcow/CreateMailboxCard';
import { MailboxesListCard } from './mailcow/MailboxesListCard';
import { MailcowModals } from './mailcow/MailcowModals';

export const MailcowManager: React.FC<{ initialName?: string }> = ({ initialName = '' }) => {
  const mailcow = useMailcowManager(initialName);

  return (
    <div className="space-y-6" id="mailcow-management-module">
      <MailcowHeader mailcow={mailcow} />
      <CreateMailboxCard mailcow={mailcow} />
      <MailboxesListCard mailcow={mailcow} />
      <MailcowModals mailcow={mailcow} />
    </div>
  );
};
