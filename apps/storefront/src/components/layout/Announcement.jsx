import { useTranslation } from 'react-i18next';

export function Announcement({ messages }) {
  const { t } = useTranslation();
  if (!messages.length) return null;
  return (
    <aside aria-label={t('announcements')} className="bg-charcoal text-ivory">
      <ul className="container-maison label flex flex-wrap justify-center gap-x-10 py-2.5 text-center">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </aside>
  );
}
