import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import Navbar from './components/Navbar';
import DashboardView from './components/DashboardView';
import HousesView from './components/HousesView';
import MembersView from './components/MembersView';
import WorkspaceView from './components/WorkspaceView';
import WhatsAppView from './components/WhatsAppView';
import SettingsView from './components/SettingsView';
import AuthScreen from './components/AuthScreen';
import HouseModal from './components/HouseModal';
import MemberModal from './components/MemberModal';
import AadhaarViewerModal from './components/AadhaarViewerModal';
import InstallAppBanner from './components/InstallAppBanner';
import { generateId } from './utils/helpers';
import { DEFAULT_VILLAGE_CONFIG, getInitialHouses, getInitialMembers } from './utils/sampleData';
import {
  clearAllAadhaarImages,
  deleteAadhaarImage,
  loadVillageData,
  saveAadhaarImage,
  saveVillageData,
} from './utils/storage';
import {
  clearAllVillageDataFromCloud,
  deleteAadhaarImageFromCloud,
  deleteHouseFromCloud,
  deleteMemberFromCloud,
  getCloudSyncKey,
  isCloudSyncEnabled,
  pushFullSnapshotToCloud,
  setCloudSyncEnabled,
  setCloudSyncKey,
  signOutUser,
  subscribeToAuth,
  subscribeToVillageCloud,
  syncAadhaarImageToCloud,
  syncConfigToCloud,
  syncHouseToCloud,
  syncMemberToCloud,
} from './utils/firebase';

export default function App() {
  const [data, setData] = useState(() => loadVillageData());
  const { config, houses, members } = data;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [role, setRole] = useState('panchayat');
  const [memberPreset, setMemberPreset] = useState('all');
  const [waPreset, setWaPreset] = useState('age_13_20');
  const [waSelectedIds, setWaSelectedIds] = useState([]);

  // Modals
  const [houseModalOpen, setHouseModalOpen] = useState(false);
  const [editingHouse, setEditingHouse] = useState(null);

  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [defaultHouseForMember, setDefaultHouseForMember] = useState('');

  const [aadhaarViewTarget, setAadhaarViewTarget] = useState(null);

  // Auth state
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [offlineGuest, setOfflineGuest] = useState(() => localStorage.getItem('meragav_guest_mode_v1') === 'true');

  // Firebase Cloud Sync state
  const [cloudEnabled, setCloudEnabled] = useState(() => isCloudSyncEnabled());
  const [cloudKey, setCloudKey] = useState(() => getCloudSyncKey());
  const [cloudStatus, setCloudStatus] = useState('offline'); // 'offline' | 'connecting' | 'online' | 'cached'
  const [cloudError, setCloudError] = useState('');

  // Toast feedback
  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    saveVillageData(data);
  }, [data]);

  useEffect(() => {
    const unsub = subscribeToAuth((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        const savedRole = localStorage.getItem('meragav_user_role_v1');
        if (savedRole) setRole(savedRole);
        setOfflineGuest(false);
        localStorage.removeItem('meragav_guest_mode_v1');
      }
    });
    return () => unsub();
  }, []);

  // Live Firebase Firestore subscription
  useEffect(() => {
    if (!cloudEnabled || !authUser) {
      return;
    }

    const unsub = subscribeToVillageCloud(cloudKey, {
      onStatus: (status) => {
        setCloudStatus(status);
        if (status === 'online') setCloudError('');
      },
      onConfig: (remoteConfig) => {
        setData((prev) => ({ ...prev, config: { ...DEFAULT_VILLAGE_CONFIG, ...remoteConfig } }));
      },
      onHouses: (remoteHouses) => {
        setData((prev) => ({ ...prev, houses: remoteHouses }));
      },
      onMembers: (remoteMembers) => {
        setData((prev) => ({ ...prev, members: remoteMembers }));
      },
      onError: (err) => {
        setCloudStatus('offline');
        setCloudError(
          err?.code === 'permission-denied'
            ? 'Firestore permission denied. Check Security Rules in Firebase Console.'
            : err?.message || 'Unable to reach Firestore. Using local offline copy.'
        );
      },
    });

    return () => {
      unsub();
    };
  }, [cloudEnabled, cloudKey, authUser]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  const handleQuickFilter = (preset) => {
    setMemberPreset(preset);
    setActiveTab('members');
  };

  const handleOpenWhatsAppWithPreset = (preset) => {
    setWaSelectedIds([]);
    setWaPreset(preset);
    setActiveTab('whatsapp');
  };

  const handleSendSelectedToWhatsApp = (ids) => {
    setWaSelectedIds(ids);
    setActiveTab('whatsapp');
  };

  // House CRUD
  const handleSaveHouse = (housePayload, headPayload) => {
    if (editingHouse) {
      const updatedHouse = { ...editingHouse, ...housePayload };
      setData((prev) => ({
        ...prev,
        houses: prev.houses.map((h) => (h.id === editingHouse.id ? updatedHouse : h)),
      }));
      if (cloudEnabled) {
        syncHouseToCloud(cloudKey, updatedHouse).catch(() => {});
      }
      showToast(`Updated House ${housePayload.houseNo}`);
    } else {
      const newHouseId = generateId('h');
      const newHouse = { id: newHouseId, ...housePayload };
      const newHead = headPayload ? { id: generateId('m'), houseId: newHouseId, ...headPayload } : null;
      const newMembers = newHead ? [newHead] : [];
      setData((prev) => ({
        ...prev,
        houses: [...prev.houses, newHouse],
        members: [...prev.members, ...newMembers],
      }));
      if (cloudEnabled) {
        syncHouseToCloud(cloudKey, newHouse).catch(() => {});
        if (newHead) syncMemberToCloud(cloudKey, newHead).catch(() => {});
      }
      showToast(`Added House ${housePayload.houseNo}`);
    }
    setHouseModalOpen(false);
    setEditingHouse(null);
  };

  const handleDeleteHouse = async (houseId) => {
    const house = houses.find((h) => h.id === houseId);
    const family = members.filter((m) => m.houseId === houseId);
    if (
      !window.confirm(
        `Delete House ${house?.houseNo || ''} and all ${family.length} family member(s)?`
      )
    ) {
      return;
    }
    for (const m of family) {
      if (m.hasAadhaarImage) await deleteAadhaarImage(m.id);
    }
    setData((prev) => ({
      ...prev,
      houses: prev.houses.filter((h) => h.id !== houseId),
      members: prev.members.filter((m) => m.houseId !== houseId),
    }));
    if (cloudEnabled && authUser) {
      try {
        await deleteHouseFromCloud(
          cloudKey,
          houseId,
          family.map((m) => m.id)
        );
      } catch (err) {
        setCloudError(err?.message || 'Could not delete house from cloud.');
      }
    }
    showToast(`Deleted House ${house?.houseNo || ''}`);
  };

  // Member CRUD
  const handleSaveMember = async (payload, { imageAction, imageData }) => {
    const targetId = editingMember ? editingMember.id : generateId('m');
    let hasAadhaarImage = editingMember?.hasAadhaarImage || false;

    if (imageAction === 'replace' && imageData) {
      const saved = await saveAadhaarImage(targetId, imageData);
      hasAadhaarImage = Boolean(saved);
      if (cloudEnabled) {
        syncAadhaarImageToCloud(cloudKey, targetId, imageData).catch(() => {});
      }
    } else if (imageAction === 'remove') {
      await deleteAadhaarImage(targetId);
      hasAadhaarImage = false;
      if (cloudEnabled) {
        deleteAadhaarImageFromCloud(cloudKey, targetId).catch(() => {});
      }
    }

    if (editingMember) {
      const updatedMember = { ...editingMember, ...payload, hasAadhaarImage };
      setData((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === editingMember.id ? updatedMember : m)),
      }));
      if (cloudEnabled) {
        syncMemberToCloud(cloudKey, updatedMember).catch(() => {});
      }
      showToast(`Updated ${payload.name}`);
    } else {
      const newMember = { id: targetId, ...payload, hasAadhaarImage };
      setData((prev) => ({
        ...prev,
        members: [...prev.members, newMember],
      }));
      if (cloudEnabled) {
        syncMemberToCloud(cloudKey, newMember).catch(() => {});
      }
      showToast(`Added ${payload.name}`);
    }

    setMemberModalOpen(false);
    setEditingMember(null);
    setDefaultHouseForMember('');
  };

  const handleDeleteMember = async (memberId) => {
    const member = members.find((m) => m.id === memberId);
    if (!window.confirm(`Delete ${member?.name || 'this villager'} from the register?`)) {
      return;
    }
    if (member?.hasAadhaarImage) await deleteAadhaarImage(memberId);
    setData((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
    }));
    if (cloudEnabled && authUser) {
      try {
        await deleteMemberFromCloud(cloudKey, memberId);
      } catch (err) {
        setCloudError(err?.message || 'Could not delete villager from cloud.');
      }
    }
    showToast(`Deleted ${member?.name || 'member'}`);
  };

  // Settings / Backup
  const handleSaveConfig = (newConfig) => {
    setData((prev) => {
      const oldVillage = (prev.config.villageName || '').trim();
      const updatedVillage = (newConfig.villageName || '').trim();
      const syncedHouses =
        updatedVillage && updatedVillage !== oldVillage
          ? prev.houses.map((h) =>
              !h.ward || h.ward === oldVillage || /^Ward\s+\d+$/i.test(h.ward)
                ? { ...h, ward: updatedVillage }
                : h
            )
          : prev.houses;
      if (cloudEnabled) {
        syncConfigToCloud(cloudKey, newConfig).catch(() => {});
        syncedHouses.forEach((h) => {
          if (h.ward === updatedVillage) syncHouseToCloud(cloudKey, h).catch(() => {});
        });
      }
      return { ...prev, config: newConfig, houses: syncedHouses };
    });
    showToast('Village settings saved & synced');
  };

  const handleToggleCloudSync = (enabled) => {
    setCloudSyncEnabled(enabled);
    setCloudEnabled(enabled);
    if (!enabled) {
      setCloudStatus('offline');
      setCloudError('');
    }
    showToast(enabled ? 'Online Cloud Sync enabled' : 'Switched to Local Offline Mode');
  };

  const handleChangeCloudSyncKey = (rawKey) => {
    const clean = setCloudSyncKey(rawKey);
    setCloudKey(clean);
    showToast(`Sync code set to: ${clean}`);
  };

  const handlePushLocalToCloud = async (rawKey) => {
    const clean = setCloudSyncKey(rawKey || cloudKey);
    setCloudKey(clean);
    try {
      await pushFullSnapshotToCloud(clean, data);
      setCloudStatus('online');
      setCloudError('');
      showToast(`Uploaded ${houses.length} houses & ${members.length} villagers to Firebase!`);
    } catch (err) {
      setCloudError(err?.message || 'Upload failed. Check Firestore setup & internet.');
      showToast('Cloud upload failed — check Settings notice');
    }
  };

  const handleChangeLanguage = (lang) => {
    setData((prev) => ({
      ...prev,
      config: { ...prev.config, language: lang },
    }));
    const label = lang === 'hi' ? 'हिंदी' : lang === 'mr' ? 'मराठी' : 'English';
    showToast(`Language changed to ${label}`);
  };

  const handleRestoreBackup = (parsed) => {
    setData({
      config: parsed.config ? { ...DEFAULT_VILLAGE_CONFIG, ...parsed.config } : config,
      houses: parsed.houses,
      members: parsed.members,
    });
    showToast(`Restored ${parsed.houses.length} houses & ${parsed.members.length} villagers`);
  };

  const handleResetSampleData = async () => {
    if (!window.confirm('Reload demo sample data? Current records will be replaced.')) return;
    await clearAllAadhaarImages();
    setData({
      config: DEFAULT_VILLAGE_CONFIG,
      houses: getInitialHouses(),
      members: getInitialMembers(),
    });
    showToast('Demo sample data loaded');
  };

  const handleClearAllData = async () => {
    if (!window.confirm('Delete ALL houses and villagers permanently (from this device AND Firebase Cloud)?')) return;
    await clearAllAadhaarImages();
    setData((prev) => ({ ...prev, houses: [], members: [] }));
    if (cloudEnabled && authUser) {
      try {
        await clearAllVillageDataFromCloud(cloudKey);
        showToast('All records deleted from device & Firebase Cloud!');
      } catch (err) {
        setCloudError(err?.message || 'Failed to clear cloud records.');
        showToast('Cleared locally, but cloud delete failed.');
      }
    } else {
      showToast('All local records cleared');
    }
  };

  const openAddHouse = () => {
    setEditingHouse(null);
    setHouseModalOpen(true);
  };

  const openAddMember = (houseId = '') => {
    if (houses.length === 0) {
      alert('Please add a House first before adding villagers.');
      openAddHouse();
      return;
    }
    setEditingMember(null);
    setDefaultHouseForMember(houseId || houses[0].id);
    setMemberModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
    } catch {
      // ignore
    }
    setAuthUser(null);
    setCloudStatus('offline');
    setOfflineGuest(false);
    localStorage.removeItem('meragav_guest_mode_v1');
    showToast('Logged out safely');
  };

  const handleOpenLogin = () => {
    setOfflineGuest(false);
    localStorage.removeItem('meragav_guest_mode_v1');
  };

  const handleContinueOffline = () => {
    setOfflineGuest(true);
    localStorage.setItem('meragav_guest_mode_v1', 'true');
  };

  // Show loading shimmer while checking Firebase auth session
  if (!authReady) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
          <p className="text-xs font-semibold text-slate-500">Loading MeraGav...</p>
        </div>
      </div>
    );
  }

  // Auth Gate: show Login / Sign Up unless signed in or explicitly in Offline Mode
  if (!authUser && !offlineGuest) {
    return (
      <AuthScreen
        onAuthenticated={(user, pickedRole) => {
          setAuthUser(user);
          if (pickedRole) setRole(pickedRole);
          setOfflineGuest(false);
          localStorage.removeItem('meragav_guest_mode_v1');
          showToast(`Welcome, ${user.displayName || user.email}!`);
        }}
        onContinueOffline={handleContinueOffline}
      />
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-stone-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        role={role}
        setRole={setRole}
        villageName={config.villageName}
        whatsappCount={waSelectedIds.length}
        lang={config.language}
        cloudStatus={cloudEnabled ? cloudStatus : 'offline'}
      />

      <main className="mx-auto max-w-7xl px-3 py-3 pb-24 sm:px-5 md:py-5 md:pb-6 lg:px-6 print-card-shadow-none">
        <div key={activeTab} className="page-enter">
        {activeTab === 'dashboard' && (
          <DashboardView
            config={config}
            houses={houses}
            members={members}
            role={role}
            onQuickFilter={handleQuickFilter}
            onOpenAddHouse={openAddHouse}
            onOpenAddMember={() => openAddMember('')}
            onOpenWhatsAppWithPreset={handleOpenWhatsAppWithPreset}
          />
        )}

        {activeTab === 'houses' && (
          <HousesView
            houses={houses}
            members={members}
            villageName={config.villageName}
            onAddHouse={openAddHouse}
            onEditHouse={(h) => {
              setEditingHouse(h);
              setHouseModalOpen(true);
            }}
            onDeleteHouse={handleDeleteHouse}
            onAddMemberToHouse={(hId) => openAddMember(hId)}
            onEditMember={(m) => {
              setEditingMember(m);
              setDefaultHouseForMember(m.houseId);
              setMemberModalOpen(true);
            }}
            onDeleteMember={handleDeleteMember}
            onViewAadhaar={(m, h) => setAadhaarViewTarget({ member: m, house: h })}
            lang={config.language}
          />
        )}

        {activeTab === 'members' && (
          <MembersView
            config={config}
            houses={houses}
            members={members}
            role={role}
            activePreset={memberPreset}
            setActivePreset={setMemberPreset}
            onAddMember={() => openAddMember('')}
            onEditMember={(m) => {
              setEditingMember(m);
              setDefaultHouseForMember(m.houseId);
              setMemberModalOpen(true);
            }}
            onDeleteMember={handleDeleteMember}
            onViewAadhaar={(m, h) => setAadhaarViewTarget({ member: m, house: h })}
            onSendSelectedToWhatsApp={handleSendSelectedToWhatsApp}
          />
        )}

        {activeTab === 'workspace' && (
          <WorkspaceView
            config={config}
            houses={houses}
            members={members}
            onSendSelectedToWhatsApp={handleSendSelectedToWhatsApp}
          />
        )}

        {activeTab === 'whatsapp' && (
          <WhatsAppView
            config={config}
            houses={houses}
            members={members}
            presetAudience={waPreset}
            selectedMemberIds={waSelectedIds}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            config={config}
            houses={houses}
            members={members}
            currentUser={authUser}
            onLogout={handleLogout}
            onOpenLogin={handleOpenLogin}
            cloudSyncEnabled={cloudEnabled}
            cloudSyncKey={cloudKey}
            cloudStatus={cloudEnabled ? cloudStatus : 'offline'}
            cloudError={cloudError}
            onToggleCloudSync={handleToggleCloudSync}
            onChangeCloudSyncKey={handleChangeCloudSyncKey}
            onPushLocalToCloud={handlePushLocalToCloud}
            onSaveConfig={handleSaveConfig}
            onChangeLanguage={handleChangeLanguage}
            onRestoreBackup={handleRestoreBackup}
            onResetSampleData={handleResetSampleData}
            onClearAllData={handleClearAllData}
          />
        )}
        </div>
      </main>

      {/* Footer (desktop only; mobile uses bottom tab bar) */}
      <footer className="no-print hidden border-t border-stone-200 bg-white py-5 text-center text-xs text-slate-400 md:block">
        MeraGav Digital Village Register • Auto-saved locally on this device • Built for Gram Panchayat, ASHA Workers &amp; Ration Centres
      </footer>

      {/* Modals */}
      <HouseModal
        isOpen={houseModalOpen}
        onClose={() => {
          setHouseModalOpen(false);
          setEditingHouse(null);
        }}
        initialHouse={editingHouse}
        defaultVillageName={config.villageName}
        onSave={handleSaveHouse}
      />

      <MemberModal
        isOpen={memberModalOpen}
        onClose={() => {
          setMemberModalOpen(false);
          setEditingMember(null);
        }}
        houses={houses}
        defaultHouseId={defaultHouseForMember}
        initialMember={editingMember}
        onSave={handleSaveMember}
      />

      <AadhaarViewerModal
        member={aadhaarViewTarget?.member || null}
        house={aadhaarViewTarget?.house || null}
        onClose={() => setAadhaarViewTarget(null)}
      />

      {/* Smart PWA Install Popup (Blogger -> GitHub PWA, Hosting -> Native Prompt) */}
      <InstallAppBanner />

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-20 left-4 right-4 z-50 flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg md:bottom-5 md:left-auto md:right-5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
