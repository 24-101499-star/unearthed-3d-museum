// Emulated Meta Quest 3 (IWER). forceInstall replaces Chromium's native, device-less navigator.xr.
import { XRDevice, metaQuest3 } from 'iwer';
const device = new XRDevice(metaQuest3);
device.installRuntime({ forceInstall: true });
device.stereoEnabled = false;   // mono halves software-rendering cost; stereo is renderer-side, not game logic
window.__XRDEV__ = device;
