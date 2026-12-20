import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const AppHomeBannerPage: React.FC = () => {
  const { banners, addBanner, toggleBanner } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [targetUrl, setTargetUrl] = useState('');

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">App Home Banner</h1>
          <p className="text-body-sm text-light-on-surface-muted mt-0.5">
            Manage promotional banners displayed on the Zymo SurveyPRO mobile app home screen
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
        >
          + Add Home Banner
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {banners.map((b) => (
          <div
            key={b.id}
            className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline overflow-hidden"
          >
            <img src={b.imageUrl} alt={b.title} className="w-full h-44 object-cover" />
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-title-md">{b.title}</h3>
                <p className="text-body-sm text-light-on-surface-muted">{b.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleBanner(b.id)}
                className={`px-3 py-1 rounded-full text-label-sm font-semibold ${
                  b.active
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'bg-light-surface-muted text-light-on-surface-muted'
                }`}
              >
                {b.active ? 'Active' : 'Inactive'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addBanner({
                title,
                subtitle,
                imageUrl: '/stitch-images/super_admin_media_library/images/image_1.png',
                targetUrl,
                active: true,
              });
              setTitle('');
              setSubtitle('');
              setTargetUrl('');
              setModalOpen(false);
            }}
            className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-headline text-title-lg font-bold">Add Home Banner</h3>
            <div className="space-y-3 text-body-sm">
              <input
                type="text"
                required
                placeholder="Banner Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
              />
              <input
                type="text"
                required
                placeholder="Subtitle"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
              />
              <input
                type="url"
                placeholder="Target URL (optional)"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-strong text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
              >
                Save Banner
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const StoriesPage: React.FC = () => {
  const { stories, addStory, deleteStory } = useApp();
  const [title, setTitle] = useState('');
  const [audience, setAudience] = useState<'All' | 'Surveyors' | 'Validators'>('Surveyors');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Stories</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Publish short announcement stories to the mobile app
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          addStory({ title: title.trim(), mediaType: 'Image', audience, durationSec: 15, active: true });
          setTitle('');
        }}
        className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline flex flex-wrap gap-3 items-end text-body-sm"
      >
        <div className="flex-1 min-w-[220px]">
          <label className="block text-label-md mb-1">Story Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter story title..."
            className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-label-md mb-1">Audience</label>
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value as typeof audience)}
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
          >
            <option value="All">All</option>
            <option value="Surveyors">Surveyors</option>
            <option value="Validators">Validators</option>
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
        >
          Add Story
        </button>
      </form>

      <div className="space-y-2.5">
        {stories.map((s) => (
          <div
            key={s.id}
            className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline flex items-center justify-between"
          >
            <div>
              <p className="font-semibold">{s.title}</p>
              <p className="text-body-sm text-light-on-surface-muted">
                {s.mediaType} · Audience: {s.audience} · {s.durationSec}s · {s.createdAt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => deleteStory(s.id)}
              className="px-3 py-1 rounded bg-danger-red text-white text-label-sm"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SuperAdminNotificationsPage: React.FC = () => {
  const { notifications, sendNotification } = useApp();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [channel, setChannel] = useState<'Push' | 'In-App'>('Push');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Notifications</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Send global push notifications or internal app announcements
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !body.trim()) return;
          sendNotification(title.trim(), body.trim(), channel, 'All Users');
          setTitle('');
          setBody('');
        }}
        className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-3 text-body-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Notification title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-2 rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
          />
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as 'Push' | 'In-App')}
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
          >
            <option value="Push">Global Push Notification</option>
            <option value="In-App">Internal App Notification</option>
          </select>
        </div>
        <textarea
          rows={2}
          placeholder="Message body..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
        >
          Send Notification
        </button>
      </form>

      <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Message</th>
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Sent At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {notifications.map((n) => (
              <tr key={n.id}>
                <td className="px-4 py-3 font-semibold">{n.title}</td>
                <td className="px-4 py-3">{n.body}</td>
                <td className="px-4 py-3">{n.channel}</td>
                <td className="px-4 py-3">{n.target}</td>
                <td className="px-4 py-3 text-light-on-surface-muted">{n.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const { faqs, addFaq } = useApp();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">FAQ</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Manage help articles shown in the Zymo app
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!question.trim() || !answer.trim()) return;
          addFaq({ question: question.trim(), answer: answer.trim(), category: 'General', active: true });
          setQuestion('');
          setAnswer('');
        }}
        className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-3 text-body-sm"
      >
        <input
          type="text"
          placeholder="Question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
        />
        <textarea
          rows={2}
          placeholder="Answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
        >
          Add FAQ
        </button>
      </form>

      <div className="space-y-2.5">
        {faqs.map((f) => (
          <div
            key={f.id}
            className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline"
          >
            <p className="font-semibold">{f.question}</p>
            <p className="text-body-sm text-light-on-surface-muted mt-1">{f.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const MediaLibraryPage: React.FC = () => {
  const { showToast } = useApp();
  const files = [
    { name: 'diwali-banner-hero.png', size: '1.4 MB', type: 'Image', linked: 'App Home Banner' },
    { name: 'survey-shopfront-01.jpg', size: '420 KB', type: 'Image', linked: 'SV-90124' },
    { name: 'ticket-attachment-99.jpg', size: '310 KB', type: 'Image', linked: 'TK-MVRNFPGCXYUF' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Media Library</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Inspect uploaded images and attachments across surveys, banners, and support tickets
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {files.map((f) => (
          <div
            key={f.name}
            className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline overflow-hidden"
          >
            <img
              src="/stitch-images/super_admin_media_library/images/image_1.png"
              alt={f.name}
              className="w-full h-36 object-cover"
            />
            <div className="p-3.5 text-body-sm flex items-center justify-between">
              <div>
                <p className="font-semibold truncate">{f.name}</p>
                <p className="text-[11px] text-light-on-surface-muted">
                  {f.size} · {f.linked}
                </p>
              </div>
              <button
                type="button"
                onClick={() => showToast(`Opened preview for ${f.name}`)}
                className="text-info-blue text-label-sm hover:underline"
              >
                View
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
