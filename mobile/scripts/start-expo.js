/**
 * WeatherGPT Mobile - Dynamic Expo Start Launcher
 * Automatically detects the machine's active physical LAN/Wi-Fi IPv4 address
 * and sets REACT_NATIVE_PACKAGER_HOSTNAME so Metro binds cleanly on ANY network
 * (home Wi-Fi, mobile hotspot, office, college) without hardcoding any IP.
 */
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

function getActiveLanIp() {
  const ifaces = os.networkInterfaces();

  // Priority 1: Interfaces explicitly containing Wi-Fi, Wireless, or WLAN
  for (const name of Object.keys(ifaces)) {
    if (/wi-?fi|wlan|wireless/i.test(name)) {
      for (const net of ifaces[name]) {
        if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254.')) {
          return { name, ip: net.address };
        }
      }
    }
  }

  // Priority 2: Any non-virtual, non-internal IPv4
  for (const name of Object.keys(ifaces)) {
    for (const net of ifaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        // Exclude known virtual / container hypervisor networks
        if (
          !net.address.startsWith('192.168.56.') && // VirtualBox
          !net.address.startsWith('169.254.') &&   // APIPA self-assigned
          !net.address.startsWith('172.17.') &&    // Docker default
          !net.address.startsWith('172.18.')       // Docker WSL
        ) {
          return { name, ip: net.address };
        }
      }
    }
  }
  return null;
}

const active = getActiveLanIp();
const detectedIp = active ? active.ip : 'localhost';
if (active) {
  console.log(`[WeatherGPT Expo Launcher] Detected active LAN interface: ${active.name} (${active.ip})`);
  process.env.REACT_NATIVE_PACKAGER_HOSTNAME = active.ip;
  process.env.EXPO_PUBLIC_BACKEND_URL = `http://${active.ip}:8000/api/v1`;
} else {
  console.log('[WeatherGPT Expo Launcher] Using default interface detection');
}

// Generate static detectedHost.json for seamless zero-config mobile bundling
try {
  const fs = require('fs');
  const configPath = path.join(__dirname, '..', 'src', 'api', 'detectedHost.json');
  fs.writeFileSync(configPath, JSON.stringify({ host: detectedIp, url: `http://${detectedIp}:8000/api/v1` }, null, 2));
  console.log(`[WeatherGPT Expo Launcher] Generated src/api/detectedHost.json (target: http://${detectedIp}:8000/api/v1)`);
} catch (e) {
  console.warn('[WeatherGPT Expo Launcher] Notice: could not write detectedHost.json:', e.message);
}

// Locate local expo cli binary directly to avoid Windows CVE spawn EINVAL on cmd/bat
const expoCli = path.join(__dirname, '..', 'node_modules', 'expo', 'bin', 'cli');
const args = [expoCli, 'start', ...process.argv.slice(2)];

const child = spawn(process.execPath, args, {
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => process.exit(code || 0));
child.on('error', (err) => {
  console.error('[WeatherGPT Expo Launcher] Error launching Expo:', err);
  process.exit(1);
});
