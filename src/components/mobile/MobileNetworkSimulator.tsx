import React, { useEffect, useRef, useState } from 'react';
import {
  Terminal,
  Server,
  Router,
  Wifi,
  Monitor,
  Camera,
  Globe,
  Sliders,
  CornerDownLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Cpu,
} from 'lucide-react';
import { ReadAloudButton } from '../common/ReadAloudButton';

export type SimModeContext =
  | { kind: 'level0'; stationId: number }
  | { kind: 'ticket'; levelId: 1 | 2 | 3 | 4 | 5 };

interface MobileNetworkSimulatorProps {
  context: SimModeContext;
  busy?: boolean;
  busyLabel?: string;
  onCaptureScreenshot: (file: File) => void | Promise<void>;
}

type DeviceTab = 'switch0' | 'router' | 'radius' | 'lap' | 'adminpc';
type AdminAppTab = 'cmd' | 'browser' | 'ipconfig';

interface SimNetworkState {
  fa10Up: boolean; // Level 1 starts false
  fa04Vlan: 1 | 20; // Level 2 starts 20
  adminIpMode: 'static' | 'dhcp';
  adminIp: string;
  adminMask: string;
  adminGw: string; // Level 4 starts 0.0.0.0
  adminDns: string; // Level 3 starts 1.1.1.1
  dhcpServerPoolGw: string; // Level 4 starts 0.0.0.0
}

function getInitialNetworkState(ctx: SimModeContext): SimNetworkState {
  if (ctx.kind === 'level0') {
    return {
      fa10Up: true,
      fa04Vlan: 20, // Healthy baseline has Fa0/4 in VLAN 20 Guest, Admin PC on Fa0/10 (VLAN 1)
      adminIpMode: 'static',
      adminIp: '192.168.1.10',
      adminMask: '255.255.255.0',
      adminGw: '192.168.1.1',
      adminDns: '192.168.1.2',
      dhcpServerPoolGw: '192.168.1.1',
    };
  }
  switch (ctx.levelId) {
    case 1:
      return {
        fa10Up: false,
        fa04Vlan: 20,
        adminIpMode: 'static',
        adminIp: '192.168.1.10',
        adminMask: '255.255.255.0',
        adminGw: '192.168.1.1',
        adminDns: '192.168.1.2',
        dhcpServerPoolGw: '192.168.1.1',
      };
    case 2:
      return {
        fa10Up: true,
        fa04Vlan: 20, // Admin PC moved into Fa0/4 (VLAN 20 Guest)
        adminIpMode: 'static',
        adminIp: '192.168.1.10',
        adminMask: '255.255.255.0',
        adminGw: '192.168.1.1',
        adminDns: '192.168.1.2',
        dhcpServerPoolGw: '192.168.1.1',
      };
    case 3:
      return {
        fa10Up: true,
        fa04Vlan: 20,
        adminIpMode: 'static',
        adminIp: '192.168.1.10',
        adminMask: '255.255.255.0',
        adminGw: '192.168.1.1',
        adminDns: '1.1.1.1',
        dhcpServerPoolGw: '192.168.1.1',
      };
    case 4:
      return {
        fa10Up: true,
        fa04Vlan: 20,
        adminIpMode: 'dhcp',
        adminIp: '192.168.1.100',
        adminMask: '255.255.255.0',
        adminGw: '0.0.0.0',
        adminDns: '192.168.1.2',
        dhcpServerPoolGw: '0.0.0.0',
      };
    case 5:
      return {
        fa10Up: true,
        fa04Vlan: 20,
        adminIpMode: 'static',
        adminIp: '192.168.1.10',
        adminMask: '255.255.255.0',
        adminGw: '192.168.1.1',
        adminDns: '192.168.1.2',
        dhcpServerPoolGw: '192.168.1.1',
      };
  }
}

/**
 * Renders the exact current Mobile Pocket Simulator screen onto a crisp 1280x760 PNG File
 * so our real OCR Vision Grader verifies authentic student diagnostics & fixes identically to Desktop Packet Tracer.
 */
async function renderLinesToPngFile(params: {
  windowTitle: string;
  activeTab: string;
  scenarioLabel: string;
  scenarioSeed: number;
  lines: string[];
  darkTerminal?: boolean;
  fileName: string;
}): Promise<File> {
  const w = 1280;
  const h = 760;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Window frame
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, w, h);

  // Title bar with scenario context (matches desktop Packet Tracer window naming)
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, w, 48);

  // Subtle per-scenario visual status blocks on right of title bar so different levels produce distinct perceptual hashes
  const palette = ['#0284c7', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0f766e'];
  for (let i = 0; i < 6; i++) {
    const bit = ((params.scenarioSeed + 1) * (i + 3)) % 5;
    ctx.fillStyle = i === params.scenarioSeed % 6 ? palette[params.scenarioSeed % palette.length] : bit > 2 ? '#0f172a' : '#cbd5e1';
    ctx.fillRect(w - 220 + i * 32, 12, 22, 22);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 21px Inter, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${params.windowTitle}  —  ${params.scenarioLabel}`, 32, 31);

  // Tab bar
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 48, w, 40);
  ctx.fillStyle = '#0c4a6e';
  ctx.font = 'bold 18px Inter, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Physical   Config   ${params.activeTab}   Attributes`, 36, 74);

  // Content area
  const bg = params.darkTerminal ? '#000000' : '#ffffff';
  const fg = params.darkTerminal ? '#ffffff' : '#0f172a';
  ctx.fillStyle = bg;
  ctx.fillRect(28, 102, w - 56, h - 130);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 102, w - 56, h - 130);

  // Render lines crisply for OCR (sans-serif for GUI/Browser windows, monospace for CLI/CMD)
  ctx.fillStyle = fg;
  ctx.font = params.darkTerminal
    ? 'bold 21px "Courier New", monospace'
    : '22px Inter, Arial, sans-serif';
  const visible = params.lines.slice(-22);
  let y = 140;
  for (const line of visible) {
    ctx.fillText(line.slice(0, 95), 46, y);
    y += 28;
  }

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas render failed'))), 'image/png')
  );
  return new File([blob], params.fileName, { type: 'image/png' });
}

export function MobileNetworkSimulator({
  context,
  busy = false,
  busyLabel = 'Scanning captured simulator screen...',
  onCaptureScreenshot,
}: MobileNetworkSimulatorProps) {
  const ctxKey = context.kind === 'level0' ? `l0-${context.stationId}` : `t-${context.levelId}`;

  const [net, setNet] = useState<SimNetworkState>(() => getInitialNetworkState(context));
  const [activeDevice, setActiveDevice] = useState<DeviceTab>('switch0');
  const [adminApp, setAdminApp] = useState<AdminAppTab>('cmd');

  // Switch0 CLI state
  const [swAwake, setSwAwake] = useState(false);
  const [swMode, setSwMode] = useState<'user' | 'priv' | 'config' | 'if-fa10' | 'if-fa04'>('user');
  const [swInput, setSwInput] = useState('');
  const [swLines, setSwLines] = useState<string[]>([
    'Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M)',
    '%LINK-5-CHANGED: Interface FastEthernet0/1, changed state to up',
    '%LINK-5-CHANGED: Interface GigabitEthernet0/1, changed state to up',
    'Press RETURN to get started!',
  ]);

  // Branch Router CLI state
  const [rtrAwake, setRtrAwake] = useState(false);
  const [rtrInput, setRtrInput] = useState('');
  const [rtrLines, setRtrLines] = useState<string[]>([
    'Cisco CISCO2911/K9 (revision 1.0) with 491520K/32768K bytes of memory.',
    '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0.1, changed state to up',
    '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0.10, changed state to up',
    '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0.20, changed state to up',
    'Press RETURN to get started!',
  ]);

  // RADIUS DHCP GUI state
  const [selectedPool, setSelectedPool] = useState<'serverPool' | 'staffPool' | 'guestPool'>('serverPool');
  const [editPoolGw, setEditPoolGw] = useState(() => getInitialNetworkState(context).dhcpServerPoolGw);
  const [dhcpSavedBanner, setDhcpSavedBanner] = useState<string | null>(null);

  // Admin PC Command Prompt & Browser & IP Config state
  const [cmdInput, setCmdInput] = useState('');
  const [cmdLines, setCmdLines] = useState<string[]>([
    'Cisco Packet Tracer PC Command Line 1.0',
    'Type ipconfig, ipconfig /all, ipconfig /renew, ping <host>, or tracert <ip>',
  ]);
  const [browserUrl, setBrowserUrl] = useState('https://192.168.1.11');
  const [loadedUrl, setLoadedUrl] = useState('');
  const [wlcTab, setWlcTab] = useState<'monitor' | 'wlans'>('monitor');
  const [editDns, setEditDns] = useState(() => getInitialNetworkState(context).adminDns);
  const [ipSavedBanner, setIpSavedBanner] = useState<string | null>(null);

  const termScrollRef = useRef<HTMLDivElement>(null);

  // Reset simulated state cleanly when switching levels/stations
  useEffect(() => {
    const initial = getInitialNetworkState(context);
    setNet(initial);
    setEditPoolGw(initial.dhcpServerPoolGw);
    setEditDns(initial.adminDns);
    setDhcpSavedBanner(null);
    setIpSavedBanner(null);

    setSwAwake(false);
    setSwMode('user');
    setSwInput('');
    setSwLines([
      'Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M)',
      '%LINK-5-CHANGED: Interface FastEthernet0/1, changed state to up',
      '%LINK-5-CHANGED: Interface GigabitEthernet0/1, changed state to up',
      'Press RETURN to get started!',
    ]);

    setRtrAwake(false);
    setRtrInput('');
    setRtrLines([
      'Cisco CISCO2911/K9 (revision 1.0) with 491520K/32768K bytes of memory.',
      '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0.1, changed state to up',
      '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0.10, changed state to up',
      '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0.20, changed state to up',
      'Press RETURN to get started!',
    ]);

    setCmdInput('');
    setCmdLines([
      'Cisco Packet Tracer PC Command Line 1.0',
      'Type ipconfig, ipconfig /all, ipconfig /renew, ping <host>, or tracert <ip>',
    ]);
    setLoadedUrl('');
    setWlcTab('monitor');

    // Sensible starting device for Level 0 stations vs neutral Admin PC for Tickets (no spoilers!)
    if (context.kind === 'level0') {
      if (context.stationId === 1) setActiveDevice('switch0');
      else if (context.stationId === 2) setActiveDevice('router');
      else if (context.stationId === 3) setActiveDevice('radius');
      else if (context.stationId === 4) setActiveDevice('lap');
      else if (context.stationId === 5) {
        setActiveDevice('adminpc');
        setAdminApp('browser');
        setBrowserUrl('https://192.168.1.11');
      } else {
        setActiveDevice('adminpc');
        setAdminApp('cmd');
      }
    } else {
      setActiveDevice('adminpc');
      setAdminApp('cmd');
      setBrowserUrl('http://intranet.bcc.local');
    }
  }, [ctxKey]);

  useEffect(() => {
    if (termScrollRef.current) {
      termScrollRef.current.scrollTop = termScrollRef.current.scrollHeight;
    }
  }, [swLines.length, rtrLines.length, cmdLines.length, activeDevice, adminApp]);

  const swPrompt =
    swMode === 'user'
      ? 'Switch>'
      : swMode === 'priv'
        ? 'Switch#'
        : swMode === 'config'
          ? 'Switch(config)#'
          : 'Switch(config-if)#';

  const canReachLocalLan = (): boolean => {
    if (!net.fa10Up) return false;
    if (context.kind === 'ticket' && context.levelId === 2 && net.fa04Vlan !== 1) return false;
    return true;
  };

  const canReachCrossVlan = (): boolean => {
    if (!canReachLocalLan()) return false;
    return net.adminGw === '192.168.1.1';
  };

  const canResolveInternalDns = (): boolean => {
    if (!canReachLocalLan()) return false;
    return net.adminDns === '192.168.1.2';
  };

  // Switch0 IOS Command Executor
  const runSwitchCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!swAwake) {
      setSwAwake(true);
      setSwLines((prev) => [...prev, '', 'Switch>']);
      setSwInput('');
      return;
    }

    const lower = cmd.toLowerCase();
    const out: string[] = [`${swPrompt}${cmd}`];

    if (!cmd) {
      setSwLines((prev) => [...prev, `${swPrompt}`]);
      setSwInput('');
      return;
    }

    if (/^(en|enable)$/.test(lower)) {
      setSwMode('priv');
    } else if (/^conf(ig(ure)?)?\s+t(erm(inal)?)?$/.test(lower)) {
      if (swMode === 'user') {
        out.push('% Invalid input. Enter privileged EXEC mode first using "enable".');
      } else {
        setSwMode('config');
        out.push('Enter configuration commands, one per line. End with CNTL/Z.');
      }
    } else if (/^int(erface)?\s*(fa|fastethernet)\s*0\/10$/.test(lower)) {
      if (swMode !== 'config' && swMode !== 'if-fa10' && swMode !== 'if-fa04') {
        out.push('% Enter global configuration mode first (configure terminal).');
      } else {
        setSwMode('if-fa10');
      }
    } else if (/^int(erface)?\s*(fa|fastethernet)\s*0\/4$/.test(lower)) {
      if (swMode !== 'config' && swMode !== 'if-fa10' && swMode !== 'if-fa04') {
        out.push('% Enter global configuration mode first (configure terminal).');
      } else {
        setSwMode('if-fa04');
      }
    } else if (/^no\s+shut(down)?$/.test(lower) && swMode === 'if-fa10') {
      setNet((prev) => ({ ...prev, fa10Up: true }));
      out.push('%LINK-5-CHANGED: Interface FastEthernet0/10, changed state to up');
      out.push('%LINEPROTO-5-UPDOWN: Line protocol on Interface FastEthernet0/10, changed state to up');
    } else if (/^switchport\s+access\s+vlan\s+1$/.test(lower) && swMode === 'if-fa04') {
      setNet((prev) => ({ ...prev, fa04Vlan: 1 }));
      out.push('% Updated FastEthernet0/4 access VLAN membership to VLAN 1 (default).');
    } else if (/^(end|exit)$/.test(lower)) {
      if (lower === 'end') setSwMode('priv');
      else if (swMode === 'if-fa10' || swMode === 'if-fa04') setSwMode('config');
      else if (swMode === 'config') setSwMode('priv');
      else setSwMode('user');
    } else if (/^(do\s+)?sh(ow)?\s+vlan(\s+br(ief)?)?$/.test(lower)) {
      const vlan1Ports =
        net.fa04Vlan === 1
          ? 'Fa0/1, Fa0/4, Fa0/5, Fa0/7, Fa0/8, Fa0/9, Fa0/10'
          : 'Fa0/1, Fa0/5, Fa0/7, Fa0/8, Fa0/9, Fa0/10';
      const vlan20Ports = net.fa04Vlan === 1 ? '' : 'Fa0/4';
      out.push(
        'VLAN Name                             Status    Ports',
        '---- -------------------------------- --------- -------------------------------',
        `1    default                          active    ${vlan1Ports}`,
        '                                                Fa0/11-Fa0/24, Gig0/2',
        '10   Staff                            active    Fa0/2, Fa0/3',
        `20   Guest                            active    ${vlan20Ports}`,
        '1002 fddi-default                     active',
        '1003 token-ring-default               active',
        '1004 fddinet-default                  active',
        '1005 trnet-default                    active'
      );
    } else if (/^(do\s+)?sh(ow)?\s+(ip\s+int(erface)?\s+br(ief)?|int(erfaces?)?\s+status)$/.test(lower)) {
      const fa10Status = net.fa10Up ? 'up                    up' : 'administratively down down';
      out.push(
        'Interface              IP-Address      OK? Method Status                Protocol',
        'FastEthernet0/1        unassigned      YES unset  up                    up',
        'FastEthernet0/4        unassigned      YES unset  up                    up',
        'FastEthernet0/6        unassigned      YES unset  up                    up',
        `FastEthernet0/10       unassigned      YES unset  ${fa10Status}`,
        'GigabitEthernet0/1     unassigned      YES unset  up                    up'
      );
    } else if (lower === '?') {
      out.push(
        'Available commands: enable, configure terminal, show vlan brief, show ip interface brief, interface fa0/<n>, no shutdown, switchport access vlan <id>, exit, end'
      );
    } else {
      out.push(`% Unrecognized command "${cmd}". Type "?" for available Switch0 commands.`);
    }

    setSwLines((prev) => [...prev, ...out]);
    setSwInput('');
  };

  // Branch Router IOS Command Executor
  const runRouterCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!rtrAwake) {
      setRtrAwake(true);
      setRtrLines((prev) => [...prev, '', 'BranchRTR>']);
      setRtrInput('');
      return;
    }

    const lower = cmd.toLowerCase();
    const out: string[] = [`BranchRTR>${cmd}`];

    if (!cmd) {
      setRtrLines((prev) => [...prev, 'BranchRTR>']);
      setRtrInput('');
      return;
    }

    if (/^sh(ow)?\s+ip\s+int(erface)?\s+br(ief)?$/.test(lower)) {
      out.push(
        'Interface              IP-Address      OK? Method Status                Protocol',
        'GigabitEthernet0/0     unassigned      YES unset  up                    up',
        'GigabitEthernet0/0.1   192.168.1.1     YES manual up                    up',
        'GigabitEthernet0/0.10  192.168.10.1    YES manual up                    up',
        'GigabitEthernet0/0.20  192.168.20.1    YES manual up                    up',
        'GigabitEthernet0/1     unassigned      YES unset  administratively down down',
        'GigabitEthernet0/2     unassigned      YES unset  administratively down down',
        'Vlan1                  unassigned      YES unset  administratively down down'
      );
    } else if (/^sh(ow)?\s+ip\s+route$/.test(lower)) {
      out.push(
        'Codes: L - local, C - connected, S - static, R - RIP, O - OSPF',
        'Gateway of last resort is not set',
        '      192.168.1.0/24 is variably subnetted, 2 subnets',
        'C        192.168.1.0/24 is directly connected, GigabitEthernet0/0.1',
        'L        192.168.1.1/32 is directly connected, GigabitEthernet0/0.1',
        'C        192.168.10.0/24 is directly connected, GigabitEthernet0/0.10',
        'C        192.168.20.0/24 is directly connected, GigabitEthernet0/0.20'
      );
    } else if (/^(en|enable|conf|ip route)/.test(lower)) {
      out.push(
        '% Access Denied: Tier-1 Help Desk has read-only access on BranchRTR. Enterprise WAN routing changes must be escalated to the District Router Group.'
      );
    } else if (lower === '?') {
      out.push('Available BranchRTR commands: show ip interface brief, show ip route');
    } else {
      out.push(`% Unrecognized command "${cmd}". Try "show ip interface brief" or "show ip route".`);
    }

    setRtrLines((prev) => [...prev, ...out]);
    setRtrInput('');
  };

  // Admin PC Command Prompt Executor
  const runPcCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    const lower = cmd.toLowerCase();
    const out: string[] = [`C:\\>${cmd}`];

    if (/^ipconfig(\s+\/all)?$/.test(lower)) {
      out.push(
        'FastEthernet0 Connection:(default port)',
        `   IPv4 Address....................: ${net.adminIp}`,
        `   Subnet Mask.....................: ${net.adminMask}`,
        `   Default Gateway.................: ${net.adminGw}`
      );
      if (lower.includes('/all')) {
        out.push(
          `   DHCP Enabled....................: ${net.adminIpMode === 'dhcp' ? 'Yes' : 'No'}`,
          `   DNS Servers.....................: ${net.adminDns}`
        );
      }
    } else if (/^ipconfig\s+\/renew$/.test(lower)) {
      if (net.adminIpMode !== 'dhcp') {
        out.push('Adapter FastEthernet0 is configured for Static IP (DHCP not enabled).');
      } else if (!canReachLocalLan()) {
        out.push('DHCP request failed. Unable to reach DHCP server.');
      } else {
        const nextGw = net.dhcpServerPoolGw;
        setNet((prev) => ({ ...prev, adminGw: nextGw }));
        out.push(
          'Renewing IP address from RADIUS Server DHCP (serverPool)...',
          `   IPv4 Address....................: ${net.adminIp}`,
          `   Subnet Mask.....................: ${net.adminMask}`,
          `   Default Gateway.................: ${nextGw}`,
          `   DNS Servers.....................: 192.168.1.2`
        );
      }
    } else if (lower.startsWith('ping ')) {
      const target = lower.replace(/^ping\s+/, '').trim();
      if (target === '192.168.1.2' || target === '192.168.1.1') {
        if (canReachLocalLan()) {
          out.push(
            `Pinging ${target} with 32 bytes of data:`,
            `Reply from ${target}: bytes=32 time<1ms TTL=128`,
            `Reply from ${target}: bytes=32 time<1ms TTL=128`,
            `Reply from ${target}: bytes=32 time<1ms TTL=128`,
            `Reply from ${target}: bytes=32 time<1ms TTL=128`,
            `Ping statistics for ${target}:`,
            '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),'
          );
        } else {
          out.push(
            `Pinging ${target} with 32 bytes of data:`,
            'Request timed out.',
            'Request timed out.',
            'Request timed out.',
            'Request timed out.',
            '    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),'
          );
        }
      } else if (target === 'intranet.bcc.local') {
        if (canResolveInternalDns()) {
          out.push(
            'Pinging 192.168.1.2 with 32 bytes of data:',
            'Reply from 192.168.1.2: bytes=32 time<1ms TTL=128',
            'Reply from 192.168.1.2: bytes=32 time<1ms TTL=128',
            'Reply from 192.168.1.2: bytes=32 time<1ms TTL=128',
            'Reply from 192.168.1.2: bytes=32 time<1ms TTL=128',
            'Ping statistics for 192.168.1.2:',
            '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),'
          );
        } else {
          out.push('Ping request could not find host intranet.bcc.local. Please check the name and try again.');
        }
      } else if (target === '192.168.10.5' || target === '192.168.10.1' || target === '192.168.20.1') {
        if (canReachCrossVlan()) {
          out.push(
            `Pinging ${target} with 32 bytes of data:`,
            `Reply from ${target}: bytes=32 time=1ms TTL=127`,
            `Reply from ${target}: bytes=32 time=1ms TTL=127`,
            `Reply from ${target}: bytes=32 time=1ms TTL=127`,
            `Reply from ${target}: bytes=32 time=1ms TTL=127`,
            `Ping statistics for ${target}:`,
            '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),'
          );
        } else {
          out.push(
            `Pinging ${target} with 32 bytes of data:`,
            'Request timed out.',
            'Request timed out.',
            'Request timed out.',
            'Request timed out.',
            '    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),'
          );
        }
      } else if (target === '10.50.0.10' || target === '10.50.0.1') {
        out.push(
          `Pinging ${target} with 32 bytes of data:`,
          canReachCrossVlan()
            ? 'Reply from 192.168.1.1: Destination host unreachable.'
            : 'Request timed out.',
          '    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),'
        );
      } else {
        out.push(`Pinging ${target} with 32 bytes of data:`, 'Request timed out.', '    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),');
      }
    } else if (lower.startsWith('tracert ')) {
      const target = lower.replace(/^tracert\s+/, '').trim();
      out.push(`Tracing route to ${target} over a maximum of 30 hops:`);
      if (target === '10.50.0.10' && canReachCrossVlan()) {
        out.push(
          '  1    <1 ms    <1 ms    <1 ms  192.168.1.1',
          '  2  192.168.1.1  reports: Destination host unreachable.',
          'Trace complete.'
        );
      } else {
        out.push('  1     *        *        *     Request timed out.');
      }
    } else if (lower === 'cls' || lower === 'clear') {
      setCmdLines(['Cisco Packet Tracer PC Command Line 1.0']);
      setCmdInput('');
      return;
    } else {
      out.push(`'${cmd}' is not recognized. Try: ipconfig, ipconfig /all, ipconfig /renew, ping, tracert`);
    }

    setCmdLines((prev) => [...prev, ...out]);
    setCmdInput('');
  };

  const scenarioLabel =
    context.kind === 'level0'
      ? `Ch18_BASELINE.pkt (Station 0.${context.stationId})`
      : `Ch18_Lab_Fault0${context.levelId}${
          context.levelId === 4 ? '_v4' : context.levelId === 5 ? '_v2' : ''
        }.pkt (Level ${context.levelId})`;
  const scenarioSeed = context.kind === 'level0' ? context.stationId : 10 + context.levelId;

  const activeScreenSpeech = (() => {
    if (activeDevice === 'switch0') {
      return `Switch0 CLI output: ${swLines.slice(-10).join('. ')}`;
    }
    if (activeDevice === 'router') {
      return `Branch Router CLI output: ${rtrLines.slice(-10).join('. ')}`;
    }
    if (activeDevice === 'radius') {
      return `RADIUS Server DHCP Services. Active pool ${selectedPool}. Server pool default gateway is ${net.dhcpServerPoolGw}. WLC Address is 192.168.1.11. Staff pool gateway 192.168.10.1. Guest pool gateway 192.168.20.1.`;
    }
    if (activeDevice === 'lap') {
      return 'Light Weight Access Point 0 Physical Device View. AC power adapter module is seated in the power port and powered on.';
    }
    if (adminApp === 'browser') {
      return `Admin PC Web Browser. Address bar: ${loadedUrl || browserUrl}. ${
        loadedUrl.toLowerCase().includes('192.168.1.11')
          ? wlcTab === 'wlans'
            ? 'Cisco WLC 2504 WLANs table showing BCC-Staff enabled and BCC-Guest enabled.'
            : 'Cisco WLC 2504 Monitor summary. Tap WLANs tab to view wireless SSIDs.'
          : loadedUrl.toLowerCase().includes('intranet.bcc.local')
            ? canResolveInternalDns()
              ? 'Barstow Community College Intranet Portal loaded successfully via intranet.bcc.local.'
              : 'Host Name Unresolved error.'
            : loadedUrl.toLowerCase().includes('192.168.1.2') && canReachLocalLan()
              ? 'Barstow Community College Intranet Portal loaded via IP 192.168.1.2.'
              : 'Enter a campus URL and tap Go.'
      }`;
    }
    if (adminApp === 'ipconfig') {
      return `Admin PC IP Configuration. IPv4 Address ${net.adminIp}, mode ${net.adminIpMode}. Default Gateway ${net.adminGw}. DNS Server ${net.adminDns}.`;
    }
    return `Admin PC Command Prompt output: ${cmdLines.slice(-10).join('. ')}`;
  })();

  // Capture currently visible simulated screen to crisp PNG -> feeds directly into Vision OCR Grader!
  const handleCaptureCurrentScreen = async () => {
    if (busy) return;
    let file: File;

    if (activeDevice === 'switch0') {
      file = await renderLinesToPngFile({
        windowTitle: 'Switch0',
        activeTab: 'CLI',
        scenarioLabel,
        scenarioSeed,
        lines: swLines,
        fileName: `mobile-switch0-${Date.now()}.png`,
      });
    } else if (activeDevice === 'router') {
      file = await renderLinesToPngFile({
        windowTitle: 'Branch Router',
        activeTab: 'CLI',
        scenarioLabel,
        scenarioSeed,
        lines: rtrLines,
        fileName: `mobile-branch-router-${Date.now()}.png`,
      });
    } else if (activeDevice === 'radius') {
      file = await renderLinesToPngFile({
        windowTitle: 'RADIUS Server',
        activeTab: 'Services - DHCP',
        scenarioLabel,
        scenarioSeed,
        lines: [
          'SERVICES: DHCP     Interface: FastEthernet0     Service: On',
          `Selected Pool Name: ${selectedPool}`,
          `Default Gateway: ${selectedPool === 'serverPool' ? net.dhcpServerPoolGw : selectedPool === 'staffPool' ? '192.168.10.1' : '192.168.20.1'}`,
          'DNS Server: 192.168.1.2     Subnet Mask: 255.255.255.0',
          'WLC Address: 192.168.1.11',
          '',
          'Pool Name     Default Gateway   DNS Server     Start IP         WLC Address',
          'guestPool     192.168.20.1      192.168.1.2    192.168.20.10    0.0.0.0',
          'staffPool     192.168.10.1      192.168.1.2    192.168.10.10    0.0.0.0',
          `serverPool    ${net.dhcpServerPoolGw.padEnd(17, ' ')} 192.168.1.2    192.168.1.100    192.168.1.11`,
        ],
        fileName: `mobile-radius-dhcp-${Date.now()}.png`,
      });
    } else if (activeDevice === 'lap') {
      file = await renderLinesToPngFile({
        windowTitle: 'Light Weight Access Point0',
        activeTab: 'Physical',
        scenarioLabel,
        scenarioSeed,
        lines: [
          'MODULES: ACCESS_POINT_POWER_ADAPTER',
          'Physical Device View     Zoom In   Original Size   Zoom Out',
          '',
          '[ LAP-PT Chassis ] --- PoE Ethernet Port --- [ DC Power Port: AC Power Adapter Seated ]',
          '',
          'Power Adapter: ACCESS_POINT_POWER_ADAPTER connected and powered ON.',
        ],
        fileName: `mobile-lap-physical-${Date.now()}.png`,
      });
    } else if (adminApp === 'browser') {
      const normalizedUrl = (loadedUrl || browserUrl).trim().toLowerCase();
      let lines: string[] = [`Web Browser — URL: ${loadedUrl || browserUrl}`];
      if (normalizedUrl.includes('192.168.1.11')) {
        if (wlcTab === 'wlans') {
          lines.push(
            'CISCO Wireless LAN Controller (WLC-2504)   URL https://192.168.1.11/frameWlan.html',
            'MONITOR   WLANs   CONTROLLER   WIRELESS   SECURITY   MANAGEMENT',
            'WLANs  Entries 1 - 2 of 2',
            'WLAN ID  Type   Profile Name   WLAN SSID    Admin Status   Security Policies',
            '1        WLAN   BCC-Staff      BCC-Staff    Enabled        [WPA2][Auth(802.1X)]',
            '2        WLAN   BCC-Guest      BCC-Guest    Enabled        [WPA2][Auth(PSK)]'
          );
        } else {
          lines.push(
            'CISCO Wireless LAN Controller — Monitor Summary (Tap WLANs tab to view SSIDs!)'
          );
        }
      } else if (normalizedUrl.includes('intranet.bcc.local')) {
        if (canResolveInternalDns()) {
          lines.push(
            'URL: http://intranet.bcc.local',
            'Welcome to Barstow Community College Intranet Portal (192.168.1.2)',
            'CBIS 15 Branch Network Services — Status: Online'
          );
        } else {
          lines.push('URL: http://intranet.bcc.local', 'Host Name Unresolved');
        }
      } else if (normalizedUrl.includes('192.168.1.2') && canReachLocalLan()) {
        lines.push(
          'URL: http://192.168.1.2',
          'Welcome to Barstow Community College Intranet Portal (192.168.1.2)'
        );
      } else {
        lines.push('Request Timeout — Unable to reach destination.');
      }

      file = await renderLinesToPngFile({
        windowTitle: 'Admin PC — Web Browser',
        activeTab: 'Desktop',
        scenarioLabel,
        scenarioSeed,
        lines,
        fileName: `mobile-admin-browser-${Date.now()}.png`,
      });
    } else {
      file = await renderLinesToPngFile({
        windowTitle: 'Admin PC — Command Prompt',
        activeTab: 'Desktop',
        scenarioLabel,
        scenarioSeed,
        lines: cmdLines,
        darkTerminal: true,
        fileName: `mobile-admin-cmd-${Date.now()}.png`,
      });
    }

    await onCaptureScreenshot(file);
  };

  const linkHealthy = net.fa10Up;

  return (
    <div className="noc-panel overflow-hidden rounded-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold tracking-wide text-slate-900 uppercase dark:text-white">
              Mobile Packet Tracer Pocket Lab
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tap a device below, run diagnostics/fixes, then capture for Vision verification
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
              linkHealthy
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${linkHealthy ? 'bg-emerald-500' : 'bg-red-500'}`} />
            Admin PC Link: {linkHealthy ? 'GREEN' : 'RED'}
          </span>
          <ReadAloudButton
            id={`sim-screen-${ctxKey}`}
            compact
            label="Current simulator device output"
            text={activeScreenSpeech}
          />
        </div>
      </div>

      {/* Touch Device Selector Bar */}
      <div className="grid grid-cols-5 gap-1 border-b border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-[#121a24]">
        {[
          { id: 'switch0' as const, label: 'Switch0', icon: Terminal },
          { id: 'router' as const, label: 'Router', icon: Router },
          { id: 'radius' as const, label: 'RADIUS', icon: Server },
          { id: 'lap' as const, label: 'LAP-PT', icon: Wifi },
          { id: 'adminpc' as const, label: 'Admin PC', icon: Monitor },
        ].map((d) => {
          const Icon = d.icon;
          const active = activeDevice === d.id;
          return (
            <button
              key={d.id}
              type="button"
              id={`mobile-dev-${d.id}`}
              onClick={() => setActiveDevice(d.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-bold transition ${
                active
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{d.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Device Screen */}
      <div className="space-y-3 p-3.5">
        {/* SWITCH0 CLI */}
        {activeDevice === 'switch0' && (
          <div className="space-y-2.5">
            <div
              ref={termScrollRef}
              className="h-56 overflow-y-auto rounded-xl border border-slate-300 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {swLines.map((line, i) => (
                <div key={i} className="whitespace-pre-wrap">
                  {line || '\u00A0'}
                </div>
              ))}
            </div>

            {!swAwake ? (
              <button
                type="button"
                id="mobile-sw-press-enter"
                onClick={() => runSwitchCommand('')}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                <CornerDownLeft className="h-4 w-4" />
                Press Enter to Wake Switch0 CLI Prompt
              </button>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runSwitchCommand(swInput);
                  }}
                  className="flex gap-2"
                >
                  <div className="flex flex-1 items-center rounded-lg border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-900">
                    <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                      {swPrompt}
                    </span>
                    <input
                      type="text"
                      id="mobile-sw-cli-input"
                      value={swInput}
                      onChange={(e) => setSwInput(e.target.value)}
                      autoCapitalize="none"
                      autoCorrect="off"
                      placeholder="Type Cisco IOS command..."
                      className="min-h-[40px] flex-1 bg-transparent px-2 font-mono text-xs text-slate-900 outline-none dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-sky-600 px-3.5 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    Run
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {['show vlan brief', 'show ip interface brief', 'enable', 'configure terminal', '?'].map(
                    (chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => runSwitchCommand(chip)}
                        className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {chip}
                      </button>
                    )
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* BRANCH ROUTER CLI */}
        {activeDevice === 'router' && (
          <div className="space-y-2.5">
            <div
              ref={termScrollRef}
              className="h-56 overflow-y-auto rounded-xl border border-slate-300 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {rtrLines.map((line, i) => (
                <div key={i} className="whitespace-pre-wrap">
                  {line || '\u00A0'}
                </div>
              ))}
            </div>

            {!rtrAwake ? (
              <button
                type="button"
                id="mobile-rtr-press-enter"
                onClick={() => runRouterCommand('')}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                <CornerDownLeft className="h-4 w-4" />
                Press Enter to Wake Branch Router CLI Prompt
              </button>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runRouterCommand(rtrInput);
                  }}
                  className="flex gap-2"
                >
                  <div className="flex flex-1 items-center rounded-lg border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-900">
                    <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                      BranchRTR&gt;
                    </span>
                    <input
                      type="text"
                      id="mobile-rtr-cli-input"
                      value={rtrInput}
                      onChange={(e) => setRtrInput(e.target.value)}
                      autoCapitalize="none"
                      autoCorrect="off"
                      placeholder="Type router show command..."
                      className="min-h-[40px] flex-1 bg-transparent px-2 font-mono text-xs text-slate-900 outline-none dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-sky-600 px-3.5 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    Run
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {['show ip interface brief', 'show ip route'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => runRouterCommand(chip)}
                      className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* RADIUS SERVER -> SERVICES -> DHCP */}
        {activeDevice === 'radius' && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                RADIUS Server → Services → DHCP (On)
              </span>
              <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                WLC: 192.168.1.11
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['guestPool', 'staffPool', 'serverPool'] as const).map((pool) => (
                <button
                  key={pool}
                  type="button"
                  onClick={() => {
                    setSelectedPool(pool);
                    setDhcpSavedBanner(null);
                    setEditPoolGw(
                      pool === 'serverPool'
                        ? net.dhcpServerPoolGw
                        : pool === 'staffPool'
                          ? '192.168.10.1'
                          : '192.168.20.1'
                    );
                  }}
                  className={`min-h-[38px] rounded-lg border font-mono text-xs font-bold transition ${
                    selectedPool === pool
                      ? 'border-sky-500 bg-sky-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {pool}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500">Default Gateway</label>
                <input
                  type="text"
                  value={editPoolGw}
                  disabled={selectedPool !== 'serverPool'}
                  onChange={(e) => setEditPoolGw(e.target.value)}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 disabled:opacity-65 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500">DNS / WLC Address</label>
                <div className="mt-1 flex min-h-[38px] items-center rounded-lg border border-slate-200 bg-slate-100 px-2.5 font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  192.168.1.2 / {selectedPool === 'serverPool' ? '192.168.1.11' : '0.0.0.0'}
                </div>
              </div>
            </div>

            {selectedPool === 'serverPool' && (
              <button
                type="button"
                onClick={() => {
                  setNet((prev) => ({ ...prev, dhcpServerPoolGw: editPoolGw.trim() }));
                  setDhcpSavedBanner(`Saved serverPool Default Gateway = ${editPoolGw.trim()}. Remember to run ipconfig /renew on Admin PC!`);
                }}
                className="min-h-[40px] w-full rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700"
              >
                Save DHCP Pool Settings
              </button>
            )}

            {dhcpSavedBanner && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {dhcpSavedBanner}
              </p>
            )}
          </div>
        )}

        {/* LAP-PT PHYSICAL TAB */}
        {activeDevice === 'lap' && (
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-center dark:border-slate-800 dark:bg-slate-900/60">
            <p className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
              Light Weight Access Point0 — Physical Device View
            </p>
            <div className="mx-auto flex max-w-sm items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-950/90 px-4 py-5 text-white">
              <div className="rounded border border-sky-400/50 bg-sky-800 px-3 py-2 font-mono text-[11px] font-bold">
                LAP-PT Chassis · PoE
              </div>
              <div className="h-1 w-6 bg-amber-400" />
              <div className="rounded border border-emerald-400/60 bg-slate-900 px-2.5 py-2 font-mono text-[10px] font-bold text-emerald-300">
                AC Power Adapter Seated ✓
              </div>
            </div>
            <p className="font-mono text-[11px] text-slate-500">
              Module: ACCESS_POINT_POWER_ADAPTER · Status: Powered ON
            </p>
          </div>
        )}

        {/* ADMIN PC (COMMAND PROMPT / WEB BROWSER / IP CONFIG) */}
        {activeDevice === 'adminpc' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'cmd' as const, label: 'Cmd Prompt', icon: Terminal },
                { id: 'browser' as const, label: 'Web Browser', icon: Globe },
                { id: 'ipconfig' as const, label: 'IP Config', icon: Sliders },
              ].map((app) => {
                const Icon = app.icon;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setAdminApp(app.id)}
                    className={`flex min-h-[38px] items-center justify-center gap-1 rounded-lg border px-1.5 text-[11px] font-bold transition sm:gap-1.5 sm:text-xs ${
                      adminApp === app.id
                        ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{app.label}</span>
                  </button>
                );
              })}
            </div>

            {adminApp === 'cmd' && (
              <>
                <div
                  ref={termScrollRef}
                  className="h-52 overflow-y-auto rounded-xl border border-slate-700 bg-black p-3 font-mono text-[11px] leading-relaxed text-slate-100"
                >
                  {cmdLines.map((line, i) => (
                    <div key={i} className="whitespace-pre-wrap">
                      {line}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runPcCommand(cmdInput);
                  }}
                  className="flex gap-2"
                >
                  <div className="flex flex-1 items-center rounded-lg border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-900">
                    <span className="font-mono text-xs font-bold text-slate-500">C:\&gt;</span>
                    <input
                      type="text"
                      id="mobile-pc-cmd-input"
                      value={cmdInput}
                      onChange={(e) => setCmdInput(e.target.value)}
                      autoCapitalize="none"
                      autoCorrect="off"
                      placeholder="ipconfig, ping ..., tracert ..."
                      className="min-h-[40px] flex-1 bg-transparent px-2 font-mono text-xs text-slate-900 outline-none dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-sky-600 px-3.5 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    Run
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'ipconfig',
                    'ipconfig /all',
                    'ipconfig /renew',
                    'ping 192.168.1.2',
                    'ping intranet.bcc.local',
                    'ping 192.168.10.1',
                    'ping 192.168.20.1',
                    'tracert 10.50.0.10',
                    'cls',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => runPcCommand(chip)}
                      className="rounded-md border border-slate-200 bg-slate-100 px-2 py-1 font-mono text-[10px] font-medium text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </>
            )}

            {adminApp === 'browser' && (
              <div className="space-y-2.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setLoadedUrl(browserUrl.trim());
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={browserUrl}
                    onChange={(e) => setBrowserUrl(e.target.value)}
                    autoCapitalize="none"
                    className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-sky-600 px-3.5 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    Go
                  </button>
                </form>

                <div className="min-h-[160px] rounded-xl border border-slate-300 bg-white p-3.5 text-xs text-slate-900 dark:border-slate-700">
                  {!loadedUrl ? (
                    <p className="text-slate-500">
                      Enter a campus URL (e.g., <code>https://192.168.1.11</code>,{' '}
                      <code>http://192.168.1.2</code>, or <code>http://intranet.bcc.local</code>) and tap{' '}
                      <strong>Go</strong>.
                    </p>
                  ) : loadedUrl.toLowerCase().includes('192.168.1.11') && canReachLocalLan() ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between rounded bg-sky-800 px-3 py-2 text-white">
                        <span className="font-bold">CISCO WLC-2504</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setWlcTab('monitor')}
                            className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                              wlcTab === 'monitor' ? 'bg-amber-400 text-slate-950' : 'text-sky-100'
                            }`}
                          >
                            MONITOR
                          </button>
                          <button
                            type="button"
                            onClick={() => setWlcTab('wlans')}
                            className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                              wlcTab === 'wlans' ? 'bg-amber-400 text-slate-950' : 'text-sky-100'
                            }`}
                          >
                            WLANs
                          </button>
                        </div>
                      </div>
                      {wlcTab === 'wlans' ? (
                        <table className="w-full text-left font-mono text-[11px]">
                          <thead>
                            <tr className="border-b text-slate-500">
                              <th className="py-1">ID</th>
                              <th>SSID</th>
                              <th>Status</th>
                              <th>Security</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b bg-amber-50/70">
                              <td className="py-1">1</td>
                              <td className="font-bold">BCC-Staff</td>
                              <td className="text-emerald-700">Enabled</td>
                              <td>WPA2 802.1X</td>
                            </tr>
                            <tr className="bg-amber-50/70">
                              <td className="py-1">2</td>
                              <td className="font-bold">BCC-Guest</td>
                              <td className="text-emerald-700">Enabled</td>
                              <td>WPA2 PSK</td>
                            </tr>
                          </tbody>
                        </table>
                      ) : (
                        <p className="text-slate-600">
                          Controller Summary loaded. Tap <strong>WLANs</strong> above to inspect campus Wi-Fi SSIDs!
                        </p>
                      )}
                    </div>
                  ) : loadedUrl.toLowerCase().includes('intranet.bcc.local') ? (
                    canResolveInternalDns() ? (
                      <div className="space-y-1">
                        <p className="text-sm font-extrabold text-sky-900">
                          Barstow Community College Intranet Portal
                        </p>
                        <p className="text-emerald-700">
                          Connected via <code>http://intranet.bcc.local</code> (192.168.1.2) — Healthy!
                        </p>
                      </div>
                    ) : (
                      <p className="flex items-center gap-1.5 font-mono font-bold text-red-700">
                        <AlertCircle className="h-4 w-4" />
                        Host Name Unresolved
                      </p>
                    )
                  ) : loadedUrl.toLowerCase().includes('192.168.1.2') && canReachLocalLan() ? (
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-sky-900">
                        Barstow Community College Intranet Portal
                      </p>
                      <p className="text-slate-600">Loaded directly via IP 192.168.1.2.</p>
                    </div>
                  ) : (
                    <p className="font-mono text-red-700">Request Timeout — Host unreachable.</p>
                  )}
                </div>
              </div>
            )}

            {adminApp === 'ipconfig' && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">IPv4 Address</label>
                    <div className="mt-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 font-mono text-xs dark:border-slate-800 dark:bg-slate-950">
                      {net.adminIp} ({net.adminIpMode.toUpperCase()})
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">Default Gateway</label>
                    <div className="mt-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 font-mono text-xs dark:border-slate-800 dark:bg-slate-950">
                      {net.adminGw}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">DNS Server</label>
                  <input
                    type="text"
                    id="mobile-pc-dns-input"
                    value={editDns}
                    onChange={(e) => setEditDns(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNet((prev) => ({ ...prev, adminDns: editDns.trim() }));
                    setIpSavedBanner(`Saved Admin PC DNS Server = ${editDns.trim()}`);
                  }}
                  className="min-h-[40px] w-full rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700"
                >
                  Save IP Configuration
                </button>
                {ipSavedBanner && (
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {ipSavedBanner}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Capture & Verify Action Button */}
        <button
          type="button"
          id="mobile-capture-verify-btn"
          disabled={busy}
          onClick={handleCaptureCurrentScreen}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{busyLabel}</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              <span>Capture &amp; Verify This Simulator Screen</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
