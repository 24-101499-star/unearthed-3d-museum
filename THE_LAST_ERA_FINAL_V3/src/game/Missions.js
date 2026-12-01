/**
 * The five missions of one connected story. Objectives are completed by
 * gameplay events (see Game.js), never by a timer or a fake progress bar.
 */
export const MISSIONS = [
  {
    id: 'wake',
    title: 'Wake up',
    summary: 'The camp is empty. Find out what happened to the expedition.',
    objectives: [
      { id: 'read-log', text: 'Read the expedition log in the tent' },
      { id: 'take-scanner', text: 'Take the field scanner from the crate' },
      { id: 'take-revolver', text: 'Take the revolver from the table' },
      { id: 'take-flashlight', text: 'Take the flashlight from the table' },
      { id: 'check-radio', text: 'Check the radio' },
    ],
  },
  {
    id: 'investigate',
    title: 'Investigate',
    summary: 'Something enormous walked through here. Follow the trail.',
    objectives: [
      { id: 'scan-trex-trail', text: 'Scan the large footprints north of camp (hold scan)' },
      { id: 'classify', text: 'Classify a creature with the scanner' },
      { id: 'reach-station', text: 'Reach the abandoned research station' },
      { id: 'scan-station-evidence', text: 'Scan the damaged equipment at the station' },
    ],
  },
  {
    id: 'survive',
    title: 'Survive',
    summary: 'The team’s cache is south, past the tyrant’s patrol route.',
    objectives: [
      { id: 'evade-trex', text: 'Get away from the tyrannosaur after it notices you' },
      { id: 'reach-cache', text: 'Open the lost cache at the southern ridge' },
    ],
  },
  {
    id: 'restore',
    title: 'Restore communication',
    summary: 'The beacon needs three signal components.',
    objectives: [
      { id: 'components', text: 'Recover the three signal components' },
      { id: 'repair-radio', text: 'Repair the beacon at the camp radio' },
    ],
  },
  {
    id: 'extract',
    title: 'Extraction',
    summary: 'Rescue is inbound. Hold the landing zone until it lands.',
    objectives: [
      { id: 'transmit', text: 'Transmit the distress signal from the radio' },
      { id: 'reach-lz', text: 'Reach the extraction clearing (south-west)' },
      { id: 'hold-lz', text: 'Hold the landing zone until rescue arrives' },
    ],
  },
];

export const COMPONENT_IDS = ['station', 'cache', 'ravine'];
