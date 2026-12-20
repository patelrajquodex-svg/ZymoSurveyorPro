import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_BANNERS,
  INITIAL_BATCHES,
  INITIAL_FAQS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PEOPLE,
  INITIAL_REDEEM_REQUESTS,
  INITIAL_REGIONS,
  INITIAL_SURVEYS,
  INITIAL_TICKETS,
  INITIAL_WORK_TYPES,
  INITIAL_STORIES,
} from '../data/mockData';
import type {
  BannerItem,
  BatchItem,
  FaqItem,
  NotificationItem,
  PersonRecord,
  RedeemRequest,
  StoryItem,
  SupportTicket,
  SurveyItem,
  TaxonomyItem,
  UserRole,
} from '../data/mockData';

interface RewardSettings {
  pointsPerSurvey: number;
  pointsPerShopSurvey: number;
  minRedeemPoints: number;
  maxDailyRedeem: number;
  conversionRateInr: number;
}

interface AppContextType {
  role: UserRole | null;
  theme: 'light' | 'dark';
  batches: BatchItem[];
  surveys: SurveyItem[];
  tickets: SupportTicket[];
  people: PersonRecord[];
  redeemRequests: RedeemRequest[];
  banners: BannerItem[];
  stories: StoryItem[];
  faqs: FaqItem[];
  regions: TaxonomyItem[];
  workTypes: TaxonomyItem[];
  notifications: NotificationItem[];
  rewardSettings: RewardSettings;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  toast: string | null;
  showToast: (msg: string) => void;
  loginAs: (r: UserRole) => void;
  logout: () => void;
  toggleTheme: () => void;
  updateSurvey: (id: string, patch: Partial<SurveyItem>) => void;
  completeBatchReview: (batchId: string, nextStatus: BatchItem['workflowStatus'], batchStatus: BatchItem['status']) => void;
  createTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'updatedAt' | 'messages'> & { initialMessage: string }) => void;
  updateTicket: (id: string, patch: Partial<SupportTicket>) => void;
  addTicketReply: (id: string, message: string, isInternal?: boolean) => void;
  updatePerson: (id: string, patch: Partial<PersonRecord>) => void;
  updateRedeemStatus: (id: string, status: RedeemRequest['status']) => void;
  createRedeemRequest: (points: number, upiId: string) => void;
  addBanner: (banner: Omit<BannerItem, 'id' | 'createdAt'>) => void;
  toggleBanner: (id: string) => void;
  addStory: (story: Omit<StoryItem, 'id' | 'createdAt'>) => void;
  deleteStory: (id: string) => void;
  addFaq: (faq: Omit<FaqItem, 'id'>) => void;
  addRegion: (name: string, parent: string) => void;
  addWorkType: (name: string) => void;
  sendNotification: (title: string, body: string, channel: 'Push' | 'In-App', target: string) => void;
  markAllNotificationsRead: () => void;
  setRewardSettings: (s: RewardSettings) => void;
  setMaintenance: (enabled: boolean, message: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`zymo_${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole | null>(() => loadState<UserRole | null>('role', null));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadState<'light' | 'dark'>('theme', 'light'));
  const [batches, setBatches] = useState<BatchItem[]>(() => loadState('batches', INITIAL_BATCHES));
  const [surveys, setSurveys] = useState<SurveyItem[]>(() => loadState('surveys', INITIAL_SURVEYS));
  const [tickets, setTickets] = useState<SupportTicket[]>(() => loadState('tickets', INITIAL_TICKETS));
  const [people, setPeople] = useState<PersonRecord[]>(() => loadState('people', INITIAL_PEOPLE));
  const [redeemRequests, setRedeemRequests] = useState<RedeemRequest[]>(() => loadState('redeem', INITIAL_REDEEM_REQUESTS));
  const [banners, setBanners] = useState<BannerItem[]>(() => loadState('banners', INITIAL_BANNERS));
  const [stories, setStories] = useState<StoryItem[]>(() => loadState('stories', INITIAL_STORIES));
  const [faqs, setFaqs] = useState<FaqItem[]>(() => loadState('faqs', INITIAL_FAQS));
  const [regions, setRegions] = useState<TaxonomyItem[]>(() => loadState('regions', INITIAL_REGIONS));
  const [workTypes, setWorkTypes] = useState<TaxonomyItem[]>(() => loadState('workTypes', INITIAL_WORK_TYPES));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => loadState('notifications', INITIAL_NOTIFICATIONS));
  const [rewardSettings, setRewardSettingsState] = useState<RewardSettings>(() =>
    loadState('rewardSettings', {
      pointsPerSurvey: 50,
      pointsPerShopSurvey: 100,
      minRedeemPoints: 100,
      maxDailyRedeem: 5000,
      conversionRateInr: 1,
    })
  );
  const [maintenanceMode, setMaintenanceMode] = useState<boolean>(() => loadState('maintenanceMode', false));
  const [maintenanceMessage, setMaintenanceMessage] = useState<string>(() =>
    loadState('maintenanceMessage', 'Scheduled platform maintenance in progress. Please check back shortly.')
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('zymo_theme', JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('zymo_role', JSON.stringify(role));
  }, [role]);
  useEffect(() => {
    localStorage.setItem('zymo_batches', JSON.stringify(batches));
  }, [batches]);
  useEffect(() => {
    localStorage.setItem('zymo_surveys', JSON.stringify(surveys));
  }, [surveys]);
  useEffect(() => {
    localStorage.setItem('zymo_tickets', JSON.stringify(tickets));
  }, [tickets]);
  useEffect(() => {
    localStorage.setItem('zymo_people', JSON.stringify(people));
  }, [people]);
  useEffect(() => {
    localStorage.setItem('zymo_redeem', JSON.stringify(redeemRequests));
  }, [redeemRequests]);
  useEffect(() => {
    localStorage.setItem('zymo_banners', JSON.stringify(banners));
  }, [banners]);
  useEffect(() => {
    localStorage.setItem('zymo_stories', JSON.stringify(stories));
  }, [stories]);
  useEffect(() => {
    localStorage.setItem('zymo_faqs', JSON.stringify(faqs));
  }, [faqs]);
  useEffect(() => {
    localStorage.setItem('zymo_regions', JSON.stringify(regions));
  }, [regions]);
  useEffect(() => {
    localStorage.setItem('zymo_workTypes', JSON.stringify(workTypes));
  }, [workTypes]);
  useEffect(() => {
    localStorage.setItem('zymo_notifications', JSON.stringify(notifications));
  }, [notifications]);
  useEffect(() => {
    localStorage.setItem('zymo_rewardSettings', JSON.stringify(rewardSettings));
  }, [rewardSettings]);
  useEffect(() => {
    localStorage.setItem('zymo_maintenanceMode', JSON.stringify(maintenanceMode));
    localStorage.setItem('zymo_maintenanceMessage', JSON.stringify(maintenanceMessage));
  }, [maintenanceMode, maintenanceMessage]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const loginAs = (r: UserRole) => {
    setRole(r);
    showToast(`Signed in as ${r === 'super_admin' ? 'Super Admin' : r === 'admin' ? 'Admin' : 'Validator'}`);
  };

  const logout = () => {
    setRole(null);
    showToast('Signed out');
  };

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const updateSurvey = (id: string, patch: Partial<SurveyItem>) => {
    setSurveys((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    showToast(`Survey ${id} updated`);
  };

  const completeBatchReview = (
    batchId: string,
    workflowStatus: BatchItem['workflowStatus'],
    status: BatchItem['status']
  ) => {
    setBatches((prev) =>
      prev.map((b) =>
        b.id === batchId
          ? {
              ...b,
              workflowStatus,
              status,
              rewardStatus: workflowStatus === 'Completed' ? 'Ready for rewards' : b.rewardStatus,
            }
          : b
      )
    );
    showToast(`Batch ${batchId} moved to ${workflowStatus}`);
  };

  const createTicket = (
    input: Omit<SupportTicket, 'id' | 'createdAt' | 'updatedAt' | 'messages'> & { initialMessage: string }
  ) => {
    const id = `TK-${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
    const now = new Date().toLocaleString();
    const newTicket: SupportTicket = {
      id,
      subject: input.subject,
      category: input.category,
      status: input.status,
      priority: input.priority,
      assignedTo: input.assignedTo,
      requesterName: input.requesterName,
      requesterEmail: input.requesterEmail,
      zymoId: input.zymoId,
      createdAt: now,
      updatedAt: now,
      resolutionNote: input.resolutionNote,
      messages: [
        {
          id: `msg-${Date.now()}`,
          author: input.requesterName,
          role: role || 'Validator',
          message: input.initialMessage,
          timestamp: now,
        },
      ],
    };
    setTickets((prev) => [newTicket, ...prev]);
    showToast(`Support ticket ${id} created`);
  };

  const updateTicket = (id: string, patch: Partial<SupportTicket>) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toLocaleString() } : t))
    );
    showToast(`Ticket ${id} updated`);
  };

  const addTicketReply = (id: string, message: string, isInternal = false) => {
    const author =
      role === 'super_admin'
        ? 'Support team: Jose Mourinho'
        : role === 'admin'
        ? 'Support team: Gabriel Martin'
        : 'Validator: Harry Williams';
    const now = new Date().toLocaleString();
    setTickets((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              updatedAt: now,
              messages: [
                ...t.messages,
                { id: `msg-${Date.now()}`, author, role: role || 'staff', message, timestamp: now, isInternal },
              ],
            }
          : t
      )
    );
    showToast(isInternal ? 'Internal note added' : 'Reply sent');
  };

  const updatePerson = (id: string, patch: Partial<PersonRecord>) => {
    setPeople((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    showToast('User record updated');
  };

  const updateRedeemStatus = (id: string, status: RedeemRequest['status']) => {
    setRedeemRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    showToast(`Redeem request ${id} ${status.toLowerCase()}`);
  };

  const createRedeemRequest = (points: number, upiId: string) => {
    const id = `RR-${Date.now().toString().slice(-6)}`;
    const newReq: RedeemRequest = {
      id,
      userId: role === 'admin' ? 'AD-00001' : 'VD-00002',
      userName: role === 'admin' ? 'Gabriel Martin' : 'Harry Williams',
      userRole: role === 'admin' ? 'Admin' : 'Validator',
      points,
      amountInr: points * rewardSettings.conversionRateInr,
      upiId,
      status: 'Pending',
      createdAt: new Date().toLocaleString(),
    };
    setRedeemRequests((prev) => [newReq, ...prev]);
    showToast(`Redeem request ${id} submitted`);
  };

  const addBanner = (banner: Omit<BannerItem, 'id' | 'createdAt'>) => {
    setBanners((prev) => [
      { ...banner, id: `BN-${Date.now().toString().slice(-4)}`, createdAt: new Date().toLocaleDateString() },
      ...prev,
    ]);
    showToast('Home banner added');
  };

  const toggleBanner = (id: string) => {
    setBanners((prev) => prev.map((b) => (b.id === id ? { ...b, active: !b.active } : b)));
  };

  const addStory = (story: Omit<StoryItem, 'id' | 'createdAt'>) => {
    setStories((prev) => [
      { ...story, id: `ST-${Date.now().toString().slice(-4)}`, createdAt: new Date().toLocaleDateString() },
      ...prev,
    ]);
    showToast('Story published');
  };

  const deleteStory = (id: string) => {
    setStories((prev) => prev.filter((s) => s.id !== id));
    showToast('Story removed');
  };

  const addFaq = (faq: Omit<FaqItem, 'id'>) => {
    setFaqs((prev) => [{ ...faq, id: `FQ-${Date.now().toString().slice(-4)}` }, ...prev]);
    showToast('FAQ added');
  };

  const addRegion = (name: string, parent: string) => {
    setRegions((prev) => [...prev, { id: `RG-${Date.now().toString().slice(-4)}`, name, parent, active: true }]);
    showToast(`Region "${name}" added`);
  };

  const addWorkType = (name: string) => {
    setWorkTypes((prev) => [...prev, { id: `WT-${Date.now().toString().slice(-4)}`, name, active: true }]);
    showToast(`Work type "${name}" added`);
  };

  const sendNotification = (title: string, body: string, channel: 'Push' | 'In-App', target: string) => {
    setNotifications((prev) => [
      {
        id: `NT-${Date.now().toString().slice(-4)}`,
        title,
        body,
        channel,
        target,
        timestamp: new Date().toLocaleString(),
        read: false,
      },
      ...prev,
    ]);
    showToast(`${channel} notification sent`);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const setRewardSettings = (s: RewardSettings) => {
    setRewardSettingsState(s);
    showToast('Reward settings saved');
  };

  const setMaintenance = (enabled: boolean, message: string) => {
    setMaintenanceMode(enabled);
    setMaintenanceMessage(message);
    showToast(enabled ? 'Maintenance mode enabled' : 'Maintenance mode disabled');
  };

  const resetDemoData = () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('zymo_'))
      .forEach((k) => localStorage.removeItem(k));
    setBatches(INITIAL_BATCHES);
    setSurveys(INITIAL_SURVEYS);
    setTickets(INITIAL_TICKETS);
    setPeople(INITIAL_PEOPLE);
    setRedeemRequests(INITIAL_REDEEM_REQUESTS);
    setBanners(INITIAL_BANNERS);
    setStories(INITIAL_STORIES);
    setFaqs(INITIAL_FAQS);
    setRegions(INITIAL_REGIONS);
    setWorkTypes(INITIAL_WORK_TYPES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setMaintenanceMode(false);
    showToast('Demo data reset to defaults');
  };

  return (
    <AppContext.Provider
      value={{
        role,
        theme,
        batches,
        surveys,
        tickets,
        people,
        redeemRequests,
        banners,
        stories,
        faqs,
        regions,
        workTypes,
        notifications,
        rewardSettings,
        maintenanceMode,
        maintenanceMessage,
        toast,
        showToast,
        loginAs,
        logout,
        toggleTheme,
        updateSurvey,
        completeBatchReview,
        createTicket,
        updateTicket,
        addTicketReply,
        updatePerson,
        updateRedeemStatus,
        createRedeemRequest,
        addBanner,
        toggleBanner,
        addStory,
        deleteStory,
        addFaq,
        addRegion,
        addWorkType,
        sendNotification,
        markAllNotificationsRead,
        setRewardSettings,
        setMaintenance,
        resetDemoData,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-light-on-background dark:bg-dark-surface-muted text-white px-4 py-2.5 rounded-md shadow-lg border border-brand-green/40 flex items-center gap-2 text-body-sm font-medium animate-fade-in">
          <span className="material-symbols-outlined text-brand-green text-[18px]">check_circle</span>
          <span>{toast}</span>
        </div>
      )}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
