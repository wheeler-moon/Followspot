import UpdateNotice from './components/UpdateNotice';
import EndingNotice from './components/EndingNotice';
import React, { useState, useEffect } from 'react';
import HomeScreen from './screens/HomeScreen';
import NewShowScreen from './screens/NewShowScreen';
import ShowDashboard from './screens/ShowDashboard';
import CueListScreen from './screens/CueListScreen';
import PrintScreen from './screens/PrintScreen';
import ScenesScreen from './screens/ScenesScreen';
import CharactersScreen from './screens/CharactersScreen';
import SpotNotesScreen from './screens/SpotNotesScreen';
import LicenseScreen from './screens/LicenseScreen';
import ExpiredScreen from './screens/ExpiredScreen';
import { getCachedLicense, licenseWorks, pastLastDay, validateLicense, setCachedLicense, lastDayText, isBetaEnd } from './license';
import { resetTips } from './components/Tips';
import { getUndoTarget, isTextBox } from './undoTarget';

export default function App() {
  const [screen, setScreen] = useState('home');
  const [currentShow, setCurrentShow] = useState(null);
  const [licenseStatus, setLicenseStatus] = useState('checking');
  const [ended, setEnded] = useState(null);   // why the license stopped (the server's answer), for the ended screen

  useEffect(() => {
    checkLicense();
  }, []);

  const checkLicense = async () => {
    const cached = getCachedLicense();
    
    if (licenseWorks(cached)) {
      setLicenseStatus('valid');
      checkWithServer(cached.license_key);
      return;
    }
    if (!cached?.license_key) { setLicenseStatus('unlicensed'); return; }
    await checkWithServer(cached.license_key);
    if (licenseWorks(getCachedLicense())) setLicenseStatus('valid');
    else if (getCachedLicense()?.valid) stopOffline(getCachedLicense());
    else if (!cached.valid) setLicenseStatus(s => (s === 'checking' ? 'unlicensed' : s));
  };

  // The server said no: expired, revoked, or this Mac would be a 3rd device on the license
  const markInvalid = (cached, result) => {
    setCachedLicense({ ...cached, valid: false, token: null });
    setEnded(result);
    setLicenseStatus(result.code === 'device_limit' ? 'device_limit' : 'expired');
  };

  // The saved license has run out and the server can't be reached: either it ended, or it needs to hear it renewed
  const stopOffline = (cached) => {
    if (pastLastDay(cached)) markInvalid(cached, { code: 'expired', plan: cached.plan, expires_at: cached.expires_at });
    else setLicenseStatus('offline');
  };

  // Asks the server and saves its answer (plan, renewal date, signature…). false: it couldn't be reached.
  const checkWithServer = async (licenseKey) => {
    const result = await validateLicense(licenseKey);
    const cached = getCachedLicense();
    if (!result || cached?.license_key !== licenseKey) return false;   // signed out while waiting
    if (result.valid) setCachedLicense({ ...cached, ...result, valid: true });
    else markInvalid(cached, result);
    return true;
  };

  // While SpotPlot is open, check in every 15 minutes so the license admin can see this Mac is in use.
  // The server is always asked before a license is ended here (it may have just renewed).
  useEffect(() => {
    if (licenseStatus !== 'valid') return;
    const timer = setInterval(async () => {
      const key = getCachedLicense()?.license_key;
      if (!key || await checkWithServer(key)) return;
      const cached = getCachedLicense();
      if (cached && !licenseWorks(cached)) stopOffline(cached);
    }, 15 * 60 * 1000);
    return () => clearInterval(timer);
  }, [licenseStatus]);

  // Help > Show Tips Again: forget which tips were seen so each screen shows its tips again
  useEffect(() => {
    const { ipcRenderer } = window.require('electron');
    ipcRenderer.on('menu-show-tips', resetTips);
    return () => ipcRenderer.removeListener('menu-show-tips', resetTips);
  }, []);

  // Edit → Undo / Redo (⌘Z / ⇧⌘Z): typing in a box undoes the typing; otherwise the screen's own undo
  // (the cue list), if it has one (src/undoTarget.js)
  useEffect(() => {
    const { ipcRenderer } = window.require('electron');
    const onUndo = (e, what) => {
      const target = getUndoTarget();
      // In an empty box there's no typing to undo, so ⌘Z undoes the screen's last step
      // (e.g. right after adding a scene, when the cursor is back in the empty name box)
      const el = document.activeElement;
      const emptyBox = isTextBox(el) && !el.isContentEditable && !el.value;
      if (target && (!isTextBox(el) || emptyBox)) target(what);
      else ipcRenderer.send('native-edit', what);
    };
    ipcRenderer.on('menu-undo', onUndo);
    return () => ipcRenderer.removeListener('menu-undo', onUndo);
  }, []);

  // View → Ask About New Characters Again: forget this show's remembered "Add to Characters?" answer
  useEffect(() => {
    const { ipcRenderer } = window.require('electron');
    ipcRenderer.send('show-open', !!currentShow);
    if (!currentShow) return;
    const reset = () => ipcRenderer.sendSync('db-update-show', { showId: currentShow.id, new_character_choice: null });
    ipcRenderer.on('menu-reset-character-choice', reset);
    return () => ipcRenderer.removeListener('menu-reset-character-choice', reset);
  }, [currentShow]);

  // File → Print… (⌘P) from anywhere in a show opens the Print screen (it opens Print Setup itself when already there)
  useEffect(() => {
    const { ipcRenderer } = window.require('electron');
    const onPrint = () => { if (screen !== 'print' && currentShow) navigate('print', currentShow); };
    ipcRenderer.on('menu-print', onPrint);
    return () => ipcRenderer.removeListener('menu-print', onPrint);
  }, [screen, currentShow]);

  // Edit → Go to Cue… (⌘G) from anywhere in a show: the cue list opens its Go to Cue box (src/cueSearch.js)
  useEffect(() => {
    const { ipcRenderer } = window.require('electron');
    const onGoTo = () => {
      if (screen === 'cue-list' || !currentShow) return;   // the cue list handles it itself
      sessionStorage.setItem(`cueGoTo_${currentShow.id}`, '1');
      navigate('cue-list', currentShow);
    };
    ipcRenderer.on('menu-go-to-cue', onGoTo);
    return () => ipcRenderer.removeListener('menu-go-to-cue', onGoTo);
  }, [screen, currentShow]);

  const navigate = (dest, data) => {
    setCurrentShow(data || null);
    setScreen(dest);
  };
  const dragStrip = <div className="window-drag-strip" />;
  if (licenseStatus === 'checking') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#1E1E1E', color: 'rgba(255,255,255,0.45)', fontSize: '14px' }}>
        {dragStrip}Loading SpotPlot...
      </div>
    );
  }

  if (licenseStatus === 'unlicensed') {
    // The very first activation on this Mac ends with the welcome (in LicenseScreen), whose button says where to go
    return <>{dragStrip}<LicenseScreen onActivated={(dest) => { if (dest) setScreen(dest); setLicenseStatus('valid'); }} /></>;
  }

  if (licenseStatus === 'device_limit') {
    return <>{dragStrip}<ExpiredScreen
      title="License in use on 2 Macs"
      message="This SpotPlot license is already active on 2 other Macs, which is the limit. A Mac that hasn't opened SpotPlot for 30 days frees its spot automatically. Otherwise, contact support to free a slot, or use a different license."
      onRetry={checkLicense}
      onNewLicense={() => {
        localStorage.removeItem('spotplot_license');
        setLicenseStatus('unlicensed');
      }}
    /></>;
  }

  if (licenseStatus === 'offline') {
    return <>{dragStrip}<ExpiredScreen
      title="Connect to the internet"
      message="SpotPlot couldn't reach the license server. Connect to the internet, then try again. Your shows are safe on this Mac."
      onRetry={checkLicense}
      onNewLicense={() => {
        localStorage.removeItem('spotplot_license');
        setLicenseStatus('unlicensed');
      }}
    /></>;
  }

  if (licenseStatus === 'expired') {
    const lastDay = lastDayText(ended?.expires_at);
    const free = ['beta', 'comped'].includes(ended?.plan);
    const words = ended?.code === 'revoked'
      ? { title: 'License turned off', message: 'This SpotPlot license has been turned off. Your shows are safe on this Mac. If you think this is a mistake, contact support at spotplotapp.com.' }
      : isBetaEnd(ended?.plan, lastDay)
        ? { title: 'The SpotPlot beta has ended', message: `Thank you for testing SpotPlot! Beta licenses ended on ${lastDay}. Your shows are safe on this Mac: get SpotPlot at spotplotapp.com to keep working on them.` }
        : { title: free ? 'Your SpotPlot license has ended' : 'Subscription ended',
            message: `${free ? 'Your free SpotPlot license' : 'Your SpotPlot subscription'} ended${lastDay ? ' on ' + lastDay : ''}. Your shows are safe on this Mac: get SpotPlot at spotplotapp.com to keep working on them.` };
    return <>{dragStrip}<ExpiredScreen
      {...words}
      onGetSpotPlot={() => window.require('electron').shell.openExternal('https://spotplotapp.com')}
      onRetry={checkLicense} 
      onNewLicense={() => {
        localStorage.removeItem('spotplot_license');
        setLicenseStatus('unlicensed');
      }}
    /></>;
  }

  return (
    <div style={{ height: '100vh', background: '#1E1E1E', color: '#FFFFFF', display: 'flex', flexDirection: 'column' }}>
      {screen === 'home' && <HomeScreen navigate={navigate} />}
      {screen === 'new-show' && <NewShowScreen navigate={navigate} />}
      {screen === 'show' && <ShowDashboard show={currentShow} navigate={navigate} />}
      {screen === 'cue-list' && <CueListScreen show={currentShow} navigate={navigate} />}
      {screen === 'print' && <PrintScreen show={currentShow} navigate={navigate} />}
      {screen === 'scenes' && <ScenesScreen show={currentShow} navigate={navigate} />}
      {screen === 'characters' && <CharactersScreen show={currentShow} navigate={navigate} />}
      {screen === 'spot-notes' && <SpotNotesScreen show={currentShow} navigate={navigate} />}
      <UpdateNotice />
      <EndingNotice />
    </div>
  );
}