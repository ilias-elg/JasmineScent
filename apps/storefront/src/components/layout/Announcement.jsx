import { useTranslation } from 'react-i18next';

export function Announcement({ messages }) {
  const { t } = useTranslation();
  if (!messages.length) return null;
  return (
    <aside aria-label={t('announcements')} className="border-b border-charcoal/30 bg-champagne/40">
      <ul className="container-maison label flex flex-wrap gap-x-10 py-2 max-sm:tracking-[0.1em]">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </aside>
  );
}
