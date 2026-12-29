import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Archivo and Azeret Mono are open source fonts (SIL OFL), both listed on Fontshare.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/azeret-mono/wght.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './index.css';
import App from './App.tsx';
import { watchElastic } from './components/Live';
import { watchMagnets } from './components/Motion';
import { spinOnRefresh } from './feel';

document.addEventListener('click', spinOnRefresh);
watchElastic();
watchMagnets();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
