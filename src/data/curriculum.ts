import type { Level0StationSpec, ReferenceScreenConfig, TicketLevelSpec } from '../types';

export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, '')}`;
}

export const COURSE_META = {
  institution: 'Barstow Community College',
  courseCode: 'CBIS 15',
  courseTitle: 'Information Networking',
  moduleTitle: 'Chapter 18 — Network Troubleshooting Methodology',
  textbookRef: "Todd Lammle's CompTIA Network+ Study Guide (Ch. 18)",
  totalPoints: 100,
  baselinePkt: {
    fileName: 'Week 10 - Ch18_BASELINE.pkt',
    url: assetUrl('assets/pkt/Week 10 - Ch18_BASELINE.pkt'),
    sizeLabel: '72 KB',
  },
  allPktZip: {
    fileName: 'CBIS15_Ch18_Packet_Tracer_Files.zip',
    url: assetUrl('assets/pkt/CBIS15_Ch18_Packet_Tracer_Files.zip'),
    sizeLabel: '422 KB (All 6 .pkt files)',
  },
};

export const COMPTIA_SEVEN_STEPS = [
  {
    step: 1,
    title: 'Identify the Problem',
    shortTitle: 'Identify & Interview',
    summary:
      'Gather information, question users respectfully, identify symptoms, determine if anything changed, and duplicate the problem if possible. Establish scope (Single vs. Multiple users).',
    masteredIn: 'Levels 1–5 (Step 1 Help Desk Interviews)',
  },
  {
    step: 2,
    title: 'Establish a Theory of Probable Cause',
    shortTitle: 'Probable Cause (QTO)',
    summary:
      'Question the obvious! Consider multiple approaches: Top-Down, Bottom-Up, or Divide & Conquer across the OSI model.',
    masteredIn: 'Levels 1 & 2 (Link State & Layer 2 VLANs)',
  },
  {
    step: 3,
    title: 'Test the Theory to Determine Cause',
    shortTitle: 'Test Theory / Escalate',
    summary:
      'Once the theory is confirmed, determine the next steps to resolve. If the theory is NOT confirmed, re-establish a new theory or escalate when outside your authority.',
    masteredIn: 'Levels 2, 3 & 5 (VLAN, DNS & Routing Proofs)',
  },
  {
    step: 4,
    title: 'Establish a Plan of Action & Identify Potential Effects',
    shortTitle: 'Plan of Action',
    summary:
      'Plan the least disruptive fix and consider side effects on other users, VLANs, DHCP clients, or shared campus services before making changes.',
    masteredIn: 'Levels 3 & 4 (DNS Override & DHCP Pool Impact)',
  },
  {
    step: 5,
    title: 'Implement the Solution or Escalate as Appropriate',
    shortTitle: 'Implement or Escalate',
    summary:
      'Execute the verified fix cleanly—or escalate with thorough diagnostic documentation when the fault lies beyond Tier-1 access boundaries.',
    masteredIn: 'Levels 4 & 5 (DHCP Fix & Router Group Escalation)',
  },
  {
    step: 6,
    title: 'Verify Full System Functionality & Preventive Measures',
    shortTitle: 'Verify Full System',
    summary:
      'Confirm end-to-end service restoration (not just a partial check) and implement preventive measures so the issue does not recur.',
    masteredIn: 'Levels 1–4 (End-to-End Verification Proofs)',
  },
  {
    step: 7,
    title: 'Document Findings, Actions, and Outcomes',
    shortTitle: 'Document Everything',
    summary:
      'Record root cause, exact fix applied, verification test evidence, and preventive guidance so future technicians never face zero documentation.',
    masteredIn: 'Level 4 (Step 7 Change Log) & Level 5 (Escalation Handoff)',
  },
];

export const TROUBLESHOOTING_APPROACHES = [
  {
    name: 'Bottom-Up',
    startLayer: 'Layer 1 (Physical) -> Layer 7',
    bestWhen: 'Cables, power, link lights are red/down, or a single workstation has total loss of connectivity.',
  },
  {
    name: 'Top-Down',
    startLayer: 'Layer 7 (Application) -> Layer 1',
    bestWhen: 'Lower layers already work (e.g., IP ping succeeds) and only a specific app or name lookup fails.',
  },
  {
    name: 'Divide & Conquer',
    startLayer: 'Layer 3 (Network) -> Up or Down',
    bestWhen: 'Using ping/tracert in the middle of the OSI stack quickly eliminates half the layers at once.',
  },
];

export const DEFAULT_REFERENCE_SCREENS: ReferenceScreenConfig[] = [
  {
    screenIndex: 0,
    stationLabel: 'Screen 0 (Topology Overview)',
    title: 'BCC Branch Network Topology Overview',
    deviceName: 'Packet Tracer Logical Workspace',
    imageUrl: assetUrl('assets/reference/screen-0-topology.jpeg'),
    verified: true,
    confidence: 100,
    confirmationMessage: 'Confirmed! Saved as the Network Topology Overview (Screen 0).',
    observedDetails: [
      '2960-24TT Switch0 with green link triangles to all wired infrastructure',
      '2911 Branch Router, PC-PT Admin PC, Server-PT RADIUS Server',
      'WLC-2504 Wireless LAN Controller0 and LAP-PT Light Weight Access Point0',
      'Wireless links active to Guest Phone and Staff Laptop',
    ],
    updatedAt: '2026-11-29T23:36:00.000Z',
    source: 'archive',
  },
  {
    screenIndex: 1,
    stationLabel: 'Station 0.1',
    title: 'Switch0 — VLAN Table (`show vlan brief`)',
    deviceName: 'Switch0 (2960-24TT)',
    imageUrl: assetUrl('assets/reference/screen-1-switch0-vlan.jpeg'),
    verified: true,
    confidence: 100,
    confirmationMessage: 'Confirmed! Saved as the student target image for Station 0.1.',
    observedDetails: [
      'Switch> show vlan brief output clearly visible',
      'VLAN 1 (default) active with Fa0/1, Fa0/5, Fa0/7–Fa0/24',
      'VLAN 10 (Staff) active with Fa0/2, Fa0/3',
      'VLAN 20 (Guest) active with Fa0/4',
    ],
    updatedAt: '2026-11-29T23:39:00.000Z',
    source: 'archive',
  },
  {
    screenIndex: 2,
    stationLabel: 'Station 0.2',
    title: 'Branch Router — Gateway Subinterfaces (`show ip interface brief`)',
    deviceName: 'Branch Router (2911)',
    imageUrl: assetUrl('assets/reference/screen-2-branch-router.jpeg'),
    verified: true,
    confidence: 100,
    confirmationMessage: 'Confirmed! Saved as the student target image for Station 0.2.',
    observedDetails: [
      'BranchRTR> show ip interface brief output visible',
      'GigabitEthernet0/0.1 (192.168.1.1) — up / up',
      'GigabitEthernet0/0.10 (192.168.10.1) — up / up',
      'GigabitEthernet0/0.20 (192.168.20.1) — up / up',
    ],
    updatedAt: '2026-11-29T23:41:00.000Z',
    source: 'archive',
  },
  {
    screenIndex: 3,
    stationLabel: 'Station 0.3',
    title: 'RADIUS Server — DHCP Service & Pools',
    deviceName: 'RADIUS Server (Server-PT)',
    imageUrl: assetUrl('assets/reference/screen-3-radius-dhcp.jpeg'),
    verified: true,
    confidence: 100,
    confirmationMessage: 'Confirmed! Saved as the student target image for Station 0.3.',
    observedDetails: [
      'Services -> DHCP tab with Service toggled On',
      'guestPool (GW 192.168.20.1), staffPool (GW 192.168.10.1)',
      'serverPool (GW 192.168.1.1, DNS 192.168.1.2, WLC Address 192.168.1.11)',
    ],
    updatedAt: '2026-11-29T23:43:00.000Z',
    source: 'archive',
  },
  {
    screenIndex: 4,
    stationLabel: 'Station 0.4',
    title: 'Light Weight Access Point0 — Physical Power Adapter',
    deviceName: 'Light Weight Access Point0 (LAP-PT)',
    imageUrl: assetUrl('assets/reference/screen-4-lap-power.jpeg'),
    verified: true,
    confidence: 100,
    confirmationMessage: 'Confirmed! Saved as the student target image for Station 0.4.',
    observedDetails: [
      'Physical tab displaying Physical Device View of LAP-PT',
      'ACCESS_POINT_POWER_ADAPTER module properly seated into power jack',
    ],
    updatedAt: '2026-11-29T23:44:00.000Z',
    source: 'archive',
  },
  {
    screenIndex: 5,
    stationLabel: 'Station 0.5',
    title: 'Wireless LAN Controller0 — WLANs Dashboard',
    deviceName: 'WLC-2504 via Admin PC Browser',
    imageUrl: assetUrl('assets/reference/screen-5-wlc-wlans.jpeg'),
    verified: true,
    confidence: 100,
    confirmationMessage: 'Confirmed! Saved as the student target image for Station 0.5.',
    observedDetails: [
      'Admin PC Web Browser at https://192.168.1.11/frameWlan.html',
      'WLAN ID 1: BCC-Staff (Enabled, WPA2 802.1X)',
      'WLAN ID 2: BCC-Guest (Enabled, WPA2 PSK)',
    ],
    updatedAt: '2026-11-29T23:47:00.000Z',
    source: 'archive',
  },
  {
    screenIndex: 6,
    stationLabel: 'Station 0.6',
    title: 'Admin PC — Healthy IP & DNS Baseline',
    deviceName: 'Admin PC (PC-PT)',
    imageUrl: assetUrl('assets/reference/screen-6-admin-pc.jpeg'),
    verified: true,
    confidence: 100,
    confirmationMessage: 'Confirmed! Saved as the student target image for Station 0.6.',
    observedDetails: [
      'Admin PC Command Prompt showing ipconfig -> IPv4 192.168.1.10, Gateway 192.168.1.1',
      'ping intranet.bcc.local resolving to 192.168.1.2 with 4/4 replies (0% loss)',
    ],
    updatedAt: '2026-11-29T23:49:00.000Z',
    source: 'archive',
  },
];

export const LEVEL0_STATIONS: Level0StationSpec[] = [
  {
    stationId: 1,
    screenIndex: 1,
    code: '0.1',
    title: 'Inspect Switch0 VLAN Assignments',
    deviceName: 'Switch0',
    deviceModel: 'Cisco Catalyst 2960-24TT',
    deviceRole: 'Layer 2 Distribution Switch',
    plainEnglishBriefing:
      'Switch0 is the central traffic cop for all wired devices at the BCC Branch campus. It segments traffic into three separate virtual networks (VLANs): VLAN 1 (default / Admin & Servers), VLAN 10 (Staff), and VLAN 20 (Guest). If a computer is plugged into a port assigned to the wrong VLAN, its cable light will still glow green, but it is trapped in the wrong logical neighborhood!',
    whyItMatters:
      'Knowing which switch ports belong to which VLAN in a healthy baseline gives you an instant reference when wall jacks are unlabeled.',
    clickPath: [
      'Open `Week 10 - Ch18_BASELINE.pkt` in Cisco Packet Tracer.',
      'Click on **Switch0** (2960-24TT) on the left side of the topology.',
      'Select the **CLI** tab at the top of the device window.',
      '**Important CLI Hint:** Click inside the CLI text area and press **Enter** (or **Return**) first so the `Switch>` prompt appears before you start typing!',
      'At the `Switch>` prompt, type `show vlan brief` and press **Enter**.',
      'Capture a screenshot showing VLAN 1 (`default`), VLAN 10 (`Staff`), and VLAN 20 (`Guest`) with their ports, then press `Ctrl+V` / `⌘V` here.',
    ],
    expectedObservation: 'VLAN 1 (default) includes Fa0/10, VLAN 10 (Staff) has Fa0/2–Fa0/3, and VLAN 20 (Guest) owns Fa0/4.',
    defaultImageUrl: assetUrl('assets/reference/screen-1-switch0-vlan.jpeg'),
  },
  {
    stationId: 2,
    screenIndex: 2,
    code: '0.2',
    title: 'Verify Branch Router Gateway Subinterfaces',
    deviceName: 'Branch Router',
    deviceModel: 'Cisco 2911 ISR (BranchRTR)',
    deviceRole: 'Layer 3 Router-on-a-Stick & Campus Gateway',
    plainEnglishBriefing:
      'Branch Router connects our three VLANs together using "Router-on-a-Stick" subinterfaces on GigabitEthernet0/0. Every VLAN uses its matching subinterface IP as its Default Gateway: `192.168.1.1` (VLAN 1), `192.168.10.1` (Staff VLAN 10), and `192.168.20.1` (Guest VLAN 20). Whenever traffic leaves a local subnet, it must pass through this router.',
    whyItMatters:
      'If a workstation lacks the right Default Gateway—or if the router lacks a route to a remote campus—local pings work while cross-subnet traffic silently fails.',
    clickPath: [
      'Click on **Branch Router** (2911) below Switch0.',
      'Select the **CLI** tab and press **Enter** to reach the `BranchRTR>` prompt.',
      'Type `show ip interface brief` and press **Enter**.',
      'Confirm that `GigabitEthernet0/0.1`, `0/0.10`, and `0/0.20` all read **up / up** with their gateway IPs.',
      'Capture a screenshot of the CLI output and upload it below.',
    ],
    expectedObservation: 'Gi0/0.1 (192.168.1.1), Gi0/0.10 (192.168.10.1), and Gi0/0.20 (192.168.20.1) are all up/up.',
    defaultImageUrl: assetUrl('assets/reference/screen-2-branch-router.jpeg'),
  },
  {
    stationId: 3,
    screenIndex: 3,
    code: '0.3',
    title: 'Inspect RADIUS Server DHCP Pools',
    deviceName: 'RADIUS Server',
    deviceModel: 'Server-PT (192.168.1.2)',
    deviceRole: 'Multi-Service Core Server (DHCP, DNS, Intranet Web, RADIUS)',
    plainEnglishBriefing:
      'Don\'t let the single label fool you—RADIUS Server (`192.168.1.2`) is the Swiss Army knife of the BCC Branch Network! It hosts the internal DNS zone (`intranet.bcc.local`), the HTTP campus intranet portal, 802.1X RADIUS authentication for Staff Wi-Fi, AND the DHCP service that leases IP addresses, gateways, DNS info, and the WLC Address (`192.168.1.11`) to campus devices.',
    whyItMatters:
      'A single typo in a DHCP pool—like an empty Default Gateway—breaks cross-subnet connectivity for every client that requests a lease.',
    clickPath: [
      'Click on **RADIUS Server** (Server-PT) at the upper right of the topology.',
      'Select the **Services** tab along the top bar.',
      'In the left **SERVICES** sidebar, click **DHCP**.',
      'Verify Service is **On** and inspect `guestPool`, `staffPool`, and `serverPool` (noting WLC Address `192.168.1.11`).',
      'Capture a screenshot showing all three pools and upload it below.',
    ],
    expectedObservation: 'guestPool (192.168.20.1), staffPool (192.168.10.1), and serverPool (192.168.1.1 + WLC 192.168.1.11).',
    defaultImageUrl: assetUrl('assets/reference/screen-3-radius-dhcp.jpeg'),
  },
  {
    stationId: 4,
    screenIndex: 4,
    code: '0.4',
    title: 'Check Light Weight Access Point0 Physical Power',
    deviceName: 'Light Weight Access Point0',
    deviceModel: 'Cisco LAP-PT (Lightweight AP)',
    deviceRole: 'Thin Wireless "Antennas" (CAPWAP Access Point)',
    plainEnglishBriefing:
      'In an enterprise Cisco wireless architecture, the Lightweight Access Point (`LAP-PT`) acts strictly as the **radio "antennas"** mounted in the ceiling—it does NOT store Wi-Fi passwords or SSIDs by itself! Instead, once powered on, it fetches its configuration from the Wireless LAN Controller (`WLC-2504`) over the network so Guest Phone and Staff Laptop can connect.',
    whyItMatters:
      'Understanding the split between thin AP hardware (Layer 1 power/cabling) and centralized WLC management prevents hours of chasing wireless issues in the wrong place.',
    clickPath: [
      'Click on **Light Weight Access Point0** (`LAP-PT`) in the lower right.',
      'Make sure the **Physical** tab is selected.',
      'Look at the **Physical Device View** to confirm the black `ACCESS_POINT_POWER_ADAPTER` plug is seated securely into the DC power port next to the Ethernet jack.',
      'Capture a screenshot of the Physical tab showing the seated power adapter.',
    ],
    expectedObservation: 'Physical Device View shows the AC power adapter seated into the power port on LAP-PT.',
    defaultImageUrl: assetUrl('assets/reference/screen-4-lap-power.jpeg'),
  },
  {
    stationId: 5,
    screenIndex: 5,
    code: '0.5',
    title: 'Explore WLC-2504 Wireless LAN Dashboard',
    deviceName: 'Wireless LAN Controller0',
    deviceModel: 'Cisco WLC-2504 (192.168.1.11)',
    deviceRole: 'Centralized Wireless "Brain" (WLAN Policy Controller)',
    plainEnglishBriefing:
      'If `LAP-PT` is the wireless "antennas," then `Wireless LAN Controller0` (`WLC-2504` at `192.168.1.11`) is the **wireless "brain"**! Administrators manage it through a secure HTTPS web interface from Admin PC. It pushes two campus SSIDs down to the AP: **BCC-Staff** (enterprise WPA2 + 802.1X RADIUS) and **BCC-Guest** (WPA2 Pre-Shared Key).',
    whyItMatters:
      'In enterprise networks, you manage Wi-Fi controllers via HTTPS from an administrative workstation—requiring healthy Layer 1–3 connectivity first.',
    clickPath: [
      'Click on **Admin PC** at the top of the topology.',
      'Go to the **Desktop** tab and launch **Web Browser**.',
      'In the URL bar, enter `https://192.168.1.11` and click **Go** (log in with the lab credentials if prompted: `admin_AAA001` / `Cisco123` or `cisco`).',
      'Click the **WLANs** menu item in the blue top navigation bar.',
      'Capture a screenshot showing both **BCC-Staff** and **BCC-Guest** listed as **Enabled**.',
    ],
    expectedObservation: 'Cisco WLC GUI at https://192.168.1.11 showing BCC-Staff (802.1X) and BCC-Guest (PSK) both Enabled.',
    defaultImageUrl: assetUrl('assets/reference/screen-5-wlc-wlans.jpeg'),
  },
  {
    stationId: 6,
    screenIndex: 6,
    code: '0.6',
    title: 'Verify Admin PC Healthy Baseline',
    deviceName: 'Admin PC',
    deviceModel: 'PC-PT (192.168.1.10)',
    deviceRole: 'Primary IT Administrative Workstation',
    plainEnglishBriefing:
      'Admin PC is the exact workstation you will troubleshoot in Levels 1 through 5! Knowing what "healthy" looks like—IPv4 `192.168.1.10`, Subnet Mask `255.255.255.0`, Default Gateway `192.168.1.1`, and `ping intranet.bcc.local` resolving cleanly to `192.168.1.2` with 0% loss—gives you a rock-solid baseline for Step 6 verification.',
    whyItMatters:
      'You cannot spot abnormal behavior during a real outage unless you first know what healthy output looks like!',
    clickPath: [
      'Click on **Admin PC** -> **Desktop** tab -> **Command Prompt**.',
      'Type `ipconfig` and press **Enter** — confirm IPv4 `192.168.1.10` and Default Gateway `192.168.1.1`.',
      'Type `ping intranet.bcc.local` and press **Enter** — confirm it resolves to `192.168.1.2` with 4 replies (`0% loss`).',
      'Capture a screenshot showing BOTH `ipconfig` and the successful `ping intranet.bcc.local` output.',
    ],
    expectedObservation: 'ipconfig shows 192.168.1.10 / GW 192.168.1.1, and ping intranet.bcc.local replies from 192.168.1.2 (0% loss).',
    defaultImageUrl: assetUrl('assets/reference/screen-6-admin-pc.jpeg'),
  },
];

export const TICKET_LEVELS: TicketLevelSpec[] = [
  {
    levelId: 1,
    ticketNumber: 'INC-CBIS15-101',
    title: 'The Silent Workstation',
    subtitle: 'Steps 1 & 2 — Establish Scope (SSS) & Question the Obvious',
    pktFileName: 'Week 10 - Ch18_Lab_Fault01.pkt',
    pktPath: assetUrl('assets/pkt/Week 10 - Ch18_Lab_Fault01.pkt'),
    estimatedMinutes: '5–8 min',
    priority: 'P1 - Critical',
    lammleStepsLabel: 'Steps 1 & 2 (SSS)',
    primarySteps: [1, 2],
    recommendedApproach: 'Bottom-Up',
    osiFocus: 'Layer 1 — Physical / Interface State',
    callerName: 'Marcus',
    callerRole: 'Administrative Coordinator',
    callerInitials: 'MC',
    callerDepartment: 'Records Office',
    openingMessage:
      "Hi IT Help Desk?! Nothing works on my Admin PC—no intranet, no server, nothing! Did the whole campus network just crash?!",
    ticketSummary:
      'User reports complete loss of network connectivity on Admin PC and suspects a campus-wide outage. Interview Marcus to determine scope and inspect the Packet Tracer lab file.',
    quickInterviewPrompts: [
      'Are any coworkers or Wi-Fi devices affected, or just your PC?',
      'Are the Ethernet cable and link lights showing green on your PC?',
      'Did anything change recently in your office or wiring closet?',
    ],
    visionCheckSummary:
      'Upload a Packet Tracer screenshot showing Admin PC `ping 192.168.1.2` (0% loss) OR `Switch0` `Fa0/10` showing `up / up` with green link triangles.',
    badgeTitle: 'Physical Layer Detective',
    badgeIcon: 'Cable',
    hints: {
      tier1:
        'CompTIA Methodology Check (Steps 1 & 2): Before declaring a campus-wide outage, determine scope (Single vs. Multiple users). When one wired desktop loses all connectivity, which approach fits best—Bottom-Up (starting at Layer 1), Top-Down, or Divide & Conquer—and why?',
      tier2:
        'OSI Layer & Scope Narrowing: Other users on Staff and Guest Wi-Fi work fine, isolating this to Admin PC alone at OSI Layer 1 (Physical). Look at the Packet Tracer topology link indicators between Admin PC and Switch0—what color are the triangles and what does that mean?',
      tier3:
        'Diagnostic Command / Tool Category: Open `Switch0` CLI and use the Cisco IOS `show` command family that lists all interfaces with their Status and Protocol (`show ip interface brief` or `show interfaces status`). Look closely at the interface connected to Admin PC—never guess before checking status!',
      tier4:
        'Specific Device & Parameter Focus: In your `Switch0` output, inspect the port connected to Admin PC (`Fa0/10`) and compare its administrative state against active ports. Once you determine why that interface is down, restore it in Packet Tracer and capture your verification screenshot.',
    },
  },
  {
    levelId: 2,
    ticketNumber: 'INC-CBIS15-102',
    title: 'The Mystery Wall Jack',
    subtitle: 'Steps 2 & 3 — Troubleshooting With Zero Documentation',
    pktFileName: 'Week 10 - Ch18_Lab_Fault02.pkt',
    pktPath: assetUrl('assets/pkt/Week 10 - Ch18_Lab_Fault02.pkt'),
    estimatedMinutes: '6–9 min',
    priority: 'P2 - High',
    lammleStepsLabel: 'Steps 2 & 3 (Zero Docs)',
    primarySteps: [2, 3],
    recommendedApproach: 'Bottom-Up',
    osiFocus: 'Layer 2 — Data Link / VLAN Segmentation',
    callerName: 'Elena',
    callerRole: 'Student Services Specialist',
    callerInitials: 'EL',
    callerDepartment: 'Student Services',
    openingMessage:
      "Hey there! I just rearranged my desk and moved Admin PC to another wall jack by the window. The link lights are green, so the cable works, right? Why can't I reach the intranet server anymore?",
    ticketSummary:
      'Admin PC was relocated to an unlabeled wall jack. Physical link lights are green, yet communication to the local server fails. Zero port documentation exists in the office.',
    quickInterviewPrompts: [
      'Are there any port labels on the new wall jack or a wiring diagram?',
      'Are the link lights glowing green on both the PC and switch?',
      'Did the workstation work right before moving to the new jack?',
    ],
    visionCheckSummary:
      'Upload a Packet Tracer screenshot showing `ping 192.168.1.2` (0% loss) OR `Switch0` `show vlan brief` showing `Fa0/4` moved into `VLAN 1`.',
    badgeTitle: 'VLAN Tracer',
    badgeIcon: 'Network',
    hints: {
      tier1:
        'CompTIA Methodology Check (Steps 2 & 3): Remember Lammle\'s rule—"What changed?" Layer 1 link lights are green, so the cable and port are up, yet the PC moved to an undocumented jack. Which troubleshooting approach lets you start at Layer 2 and map the unknown port?',
      tier2:
        'OSI Layer & Scope Narrowing: Physical link is UP, yet Admin PC (`192.168.1.10`) cannot reach `RADIUS Server` (`192.168.1.2`) on the very same switch. Which OSI layer controls logical broadcast-domain isolation (VLANs) on a managed Cisco switch?',
      tier3:
        'Diagnostic Command / Tool Category: Hover over the link in Packet Tracer (or inspect `Switch0` MAC/port tables) to identify which physical switch port Admin PC is plugged into, then run the `show vlan` command family on `Switch0` to check its membership.',
      tier4:
        'Specific Device & Parameter Focus: Compare the port connected to Admin PC (`Fa0/4`) in your `show vlan brief` output against the VLAN where `RADIUS Server` and healthy Admin ports live. Notice which VLAN name `Fa0/4` is currently assigned to, correct the switch port assignment in Packet Tracer, and verify with a screenshot.',
    },
  },
  {
    levelId: 3,
    ticketNumber: 'INC-CBIS15-103',
    title: 'IP Works, Name Fails',
    subtitle: 'Steps 3 & 4 — Isolate Name Resolution & Plan Action',
    pktFileName: 'Week 10 - Ch18_Lab_Fault03.pkt',
    pktPath: assetUrl('assets/pkt/Week 10 - Ch18_Lab_Fault03.pkt'),
    estimatedMinutes: '5–8 min',
    priority: 'P2 - High',
    lammleStepsLabel: 'Steps 3 & 4 (DNS)',
    primarySteps: [3, 4],
    recommendedApproach: 'Top-Down',
    osiFocus: 'Layer 7 — Application / DNS Name Resolution',
    callerName: 'Devon',
    callerRole: 'Financial Aid Analyst',
    callerInitials: 'DV',
    callerDepartment: 'Financial Aid',
    openingMessage:
      "Hi Help Desk! Something weird is going on with Admin PC. When I type http://192.168.1.2 in the browser, the BCC intranet loads fine—but when I type http://intranet.bcc.local, I get 'Host Name Unresolved'!",
    ticketSummary:
      'Direct IP access to http://192.168.1.2 succeeds, while http://intranet.bcc.local fails with "Host Name Unresolved". Determine what changed and restore internal name resolution.',
    quickInterviewPrompts: [
      'Did you change any network or internet settings on Admin PC today?',
      'What exact error message shows up when opening intranet.bcc.local?',
      'Can other computers on campus open http://intranet.bcc.local?',
    ],
    visionCheckSummary:
      'Upload a Packet Tracer screenshot showing `http://intranet.bcc.local` loading in the PT Web Browser OR `ping intranet.bcc.local` resolving to `192.168.1.2`.',
    badgeTitle: 'DNS Resolver',
    badgeIcon: 'Globe',
    hints: {
      tier1:
        'CompTIA Methodology Check (Steps 3 & 4): Since `http://192.168.1.2` already works in the browser, Layers 1–4 and the web server are proven healthy! Which approach—Top-Down, Bottom-Up, or Divide & Conquer—avoids wasting time checking cables and targets the upper layers immediately?',
      tier2:
        'OSI Layer & Scope Narrowing: IP reachability works (`192.168.1.2`), yet the domain name `intranet.bcc.local` gives "Host Name Unresolved." Which OSI layer and TCP/UDP service translates domain names into IP addresses?',
      tier3:
        'Diagnostic Command / Tool Category: Inspect the full IP configuration on `Admin PC` (`ipconfig /all` in Command Prompt or Desktop -> IP Configuration) and compare the configured name server against your Level 0 Baseline (`RADIUS Server`).',
      tier4:
        'Specific Device & Parameter Focus: Look at the `DNS Server` entry in your `Admin PC` output. Ask yourself: can an external public resolver resolve BCC\'s private internal `.bcc.local` domain, or does it need the internal campus DNS server from Station 0.3? Fix it in Packet Tracer and upload verification.',
    },
  },
  {
    levelId: 4,
    ticketNumber: 'INC-CBIS15-104',
    title: 'The Vanishing Gateway',
    subtitle: 'Steps 5, 6 & 7 — Fix, Verify Full System & Document Change',
    pktFileName: 'Week 10 - Ch18_Lab_Fault04_v4.pkt',
    pktPath: assetUrl('assets/pkt/Week 10 - Ch18_Lab_Fault04_v4.pkt'),
    estimatedMinutes: '7–10 min',
    priority: 'P2 - High',
    lammleStepsLabel: 'Steps 5, 6 & 7 (Docs Required)',
    primarySteps: [5, 6, 7],
    recommendedApproach: 'Divide & Conquer',
    osiFocus: 'Layer 3 — Network / DHCP Default Gateway',
    callerName: 'Priya',
    callerRole: 'Operations & Scheduling Lead',
    callerInitials: 'PR',
    callerDepartment: 'Campus Operations',
    openingMessage:
      "Hello! I switched Admin PC over to DHCP per the new IT policy. Now I can still ping 192.168.1.2 locally, but I can't ping 192.168.10.1 (the Staff VLAN gateway) or 192.168.20.1 (the Guest VLAN gateway) anymore!",
    ticketSummary:
      'After switching Admin PC to DHCP, local subnet connectivity works (192.168.1.2), but all cross-subnet/inter-VLAN pings (192.168.10.1, 192.168.20.1) fail. Fix the root cause, verify full functionality, and complete the Step 7 Change Documentation Form.',
    quickInterviewPrompts: [
      'When did cross-subnet pings stop working—right after switching to DHCP?',
      'Which IP addresses still reply versus which ones time out?',
      'Are other devices on the Staff Wi-Fi working normally?',
    ],
    visionCheckSummary:
      'Upload an Admin PC Command Prompt screenshot showing BOTH `ipconfig` with `Default Gateway: 192.168.1.1` AND successful `ping 192.168.10.1` (or `192.168.20.1`) (0% loss), plus submit the AI-graded Step 7 Change Documentation Form.',
    requiresStep7Doc: true,
    badgeTitle: 'Change Control Steward',
    badgeIcon: 'FileCheck',
    hints: {
      tier1:
        'CompTIA Methodology Check (Steps 2, 5, 6 & 7): Local subnet pings succeed (`192.168.1.2`), while remote subnet pings (`192.168.10.1` or `192.168.20.1`) fail right after enabling DHCP. Using Divide & Conquer at Layer 3, what separates local delivery from routed inter-VLAN delivery?',
      tier2:
        'OSI Layer & Scope Narrowing: Reaching `192.168.1.2` proves Layer 1 & Layer 2 work on VLAN 1, while failing to reach `192.168.10.1` or `192.168.20.1` points straight to OSI Layer 3 (Network). Which TCP/IP parameter tells a workstation where to send packets bound for OTHER subnets?',
      tier3:
        'Diagnostic Command / Tool Category: Run `ipconfig` on `Admin PC` to inspect the dynamic lease parameters it received, then check `RADIUS Server` -> Services -> DHCP to inspect what options are configured for the `192.168.1.0/24` pool.',
      tier4:
        'Specific Device & Parameter Focus: Compare the `Default Gateway` setting inside `RADIUS Server` DHCP `serverPool` against the `Branch Router` `Gi0/0.1` gateway from Station 0.2. Remember Step 6: after saving the DHCP server pool, renew Admin PC\'s DHCP lease and verify both `ipconfig` and `ping 192.168.10.1` (or `192.168.20.1`)!',
    },
  },
  {
    levelId: 5,
    ticketNumber: 'INC-CBIS15-105',
    title: 'The Unreachable HQ',
    subtitle: 'Steps 3 & 5 — Prove Scope & Escalate to District Router Group',
    pktFileName: 'Week 10 - Ch18_Lab_Fault05_v2.pkt',
    pktPath: assetUrl('assets/pkt/Week 10 - Ch18_Lab_Fault05_v2.pkt'),
    estimatedMinutes: '6–10 min',
    priority: 'P1 - Critical',
    lammleStepsLabel: 'Steps 3 & 5 (Escalate)',
    primarySteps: [3, 5],
    recommendedApproach: 'Divide & Conquer',
    osiFocus: 'Layer 3 — WAN Routing Table & Tier-1 Escalation',
    callerName: 'Director Vance',
    callerRole: 'Campus Technology Director',
    callerInitials: 'DV',
    callerDepartment: 'Executive Administration',
    openingMessage:
      "Help Desk, this is Director Vance. I urgently need to reach the District Headquarters reporting server at 10.50.0.10. I can ping 192.168.1.1 and 192.168.1.2 locally without any issue, yet 10.50.0.10 is completely unreachable.",
    ticketSummary:
      'Local gateway (192.168.1.1) and intranet server (192.168.1.2) reply normally, while District HQ (10.50.0.10) is unreachable. Gather Layer 3 routing evidence and take the proper CompTIA Step 3/5 action.',
    quickInterviewPrompts: [
      'Can you reach local campus systems like 192.168.1.1 and 192.168.1.2?',
      'Did District HQ recently migrate or change the 10.50.0.10 server subnet?',
      'Does anyone else at the Barstow branch have access to 10.50.0.10 or WAN router credentials?',
    ],
    visionCheckSummary:
      'Upload a Packet Tracer screenshot showing `Branch Router` `show ip route` (proving no route to `10.50.0.10`) OR `Admin PC` `tracert 10.50.0.10` stopping at `192.168.1.1`, then submit a complete "Escalate to Router Group" handoff.',
    requiresEscalation: true,
    badgeTitle: 'Escalation Specialist',
    badgeIcon: 'ShieldAlert',
    hints: {
      tier1:
        'CompTIA Methodology Check (Steps 3 & 5): Both local server (`192.168.1.2`) and default gateway (`192.168.1.1`) respond, ruling out workstation, switch, and local link issues. Using Divide & Conquer at Layer 3, how do you verify exactly where packets stop?',
      tier2:
        'OSI Layer & Scope Narrowing: Packets reach the Branch Router (`192.168.1.1`), so the fault lies at OSI Layer 3 (Network) routing beyond our LAN. What data structure does a router consult to decide where to forward packets destined for `10.50.0.0/24`?',
      tier3:
        'Diagnostic Command / Tool Category: Run `tracert` from `Admin PC` to `10.50.0.10` to observe the exact stopping hop, and run the `show ip route` command family on `Branch Router` to inspect every known destination network and gateway of last resort.',
      tier4:
        'Specific Device & Parameter Focus: Examine your `Branch Router` `show ip route` output—does ANY entry exist for `10.50.0.0/24` or a default route (`0.0.0.0/0`)? Next, think about CompTIA Step 3 & Step 5: when a fault requires enterprise WAN routing credentials beyond Tier-1 Help Desk permissions, what is the right professional action?',
    },
  },
];

export const RANK_TIERS = [
  { minScore: 0, title: 'Apprentice Tech', color: 'slate' },
  { minScore: 10, title: 'Tier-1 Trainee', color: 'sky' },
  { minScore: 28, title: 'Junior NetOps Analyst', color: 'cyan' },
  { minScore: 55, title: 'Field Troubleshooting Specialist', color: 'amber' },
  { minScore: 80, title: 'Senior Help Desk Analyst', color: 'emerald' },
  { minScore: 95, title: 'CompTIA Ch. 18 Master', color: 'emerald' },
];

export function getRankForScore(score: number) {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (score >= tier.minScore) current = tier;
  }
  return current;
}
