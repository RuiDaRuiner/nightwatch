import {
  AABBCollider,
  CameraZone,
  InteractiveObjectDef,
  RoomId,
  Vec2,
} from '../types';

export const WORLD_BOUNDS = {
  minX: -15.5,
  maxX: 15.5,
  minZ: -7,
  maxZ: 6,
} as const;

export const PLAYER_RADIUS = 0.36;

export const OFFICE_COLLIDERS: readonly AABBCollider[] = [
  // Outer perimeter walls (West expanded to -15.5, East expanded to 15.5)
  { id: 'wall_north', minX: -15.7, maxX: 15.7, minZ: -7.25, maxZ: -6.85, blocksMovement: true },
  { id: 'wall_south', minX: -15.7, maxX: 15.7, minZ: 5.85, maxZ: 6.25, blocksMovement: true },
  { id: 'wall_west_outer', minX: -15.75, maxX: -15.35, minZ: -7.2, maxZ: 6.2, blocksMovement: true },
  { id: 'wall_east_outer', minX: 15.35, maxX: 15.75, minZ: -7.2, maxZ: 6.2, blocksMovement: true },

  // Partition between Corridor/Pantry (x < 9.0) and East Wing (x > 9.0)
  // Doorway 7 (Corridor -> Executive Suite): z [-3.4, -1.7]
  { id: 'wall_east_part_top', minX: 8.85, maxX: 9.15, minZ: -7.0, maxZ: -3.4, blocksMovement: true },
  { id: 'wall_east_part_bot', minX: 8.85, maxX: 9.15, minZ: -1.7, maxZ: 6.0, blocksMovement: true },

  // Partition between Executive Suite (z < -0.5) and Archive Lounge (z > -0.5)
  // Doorway 8: x [11.2, 13.2]
  { id: 'wall_east_wing_div_l', minX: 9.0, maxX: 11.2, minZ: -0.65, maxZ: -0.35, blocksMovement: true },
  { id: 'wall_east_wing_div_r', minX: 13.2, maxX: 15.5, minZ: -0.65, maxZ: -0.35, blocksMovement: true },

  // Partition between West Wing (x < -9.0) and SOC Floor (x > -9.0)
  // Doorway 4 (to Server Room): z [-5.1, -3.1]
  // Doorway 5 (to Meeting/Reception): z [0.9, 3.1]
  { id: 'wall_west_part_top', minX: -9.15, maxX: -8.85, minZ: -7.0, maxZ: -5.1, blocksMovement: true },
  { id: 'wall_west_part_mid', minX: -9.15, maxX: -8.85, minZ: -3.1, maxZ: 0.9, blocksMovement: true },
  { id: 'wall_west_part_bot', minX: -9.15, maxX: -8.85, minZ: 3.1, maxZ: 6.0, blocksMovement: true },

  // Partition between Server Room (z < -0.5) and Meeting Room (z > -0.5)
  // Doorway 6: x [-13.2, -11.2]
  { id: 'wall_west_wing_div_l', minX: -15.5, maxX: -13.2, minZ: -0.65, maxZ: -0.35, blocksMovement: true },
  { id: 'wall_west_wing_div_r', minX: -11.2, maxX: -9.0, minZ: -0.65, maxZ: -0.35, blocksMovement: true },

  // Partition between SOC Floor (x < 1) and Corridor/Pantry (x > 1)
  // Doorway 1 at z [-4.2, -1.6] and Doorway 2 at z [1.4, 4.0]
  { id: 'wall_soc_east_top', minX: 0.85, maxX: 1.15, minZ: -7.0, maxZ: -4.2, blocksMovement: true },
  { id: 'wall_soc_east_mid', minX: 0.85, maxX: 1.15, minZ: -1.6, maxZ: 1.4, blocksMovement: true },
  { id: 'wall_soc_east_bot', minX: 0.85, maxX: 1.15, minZ: 4.0, maxZ: 6.0, blocksMovement: true },

  // Partition between North Corridor (z < -1.5) and Pantry (z > -1.5)
  // Doorway 3 at x [3.8, 6.4]
  { id: 'wall_corridor_south_l', minX: 1.0, maxX: 3.8, minZ: -1.65, maxZ: -1.35, blocksMovement: true },
  { id: 'wall_corridor_south_r', minX: 6.4, maxX: 9.0, minZ: -1.65, maxZ: -1.35, blocksMovement: true },

  // Furniture inside SOC Floor
  { id: 'desk_player', minX: -6.55, maxX: -4.65, minZ: -4.55, maxZ: -3.55, blocksMovement: true },
  { id: 'desk_marcus', minX: -2.75, maxX: -0.85, minZ: -4.55, maxZ: -3.55, blocksMovement: true },
  { id: 'desk_supervisor', minX: -6.55, maxX: -4.65, minZ: 0.65, maxZ: 1.65, blocksMovement: true },
  { id: 'desk_aux', minX: -2.75, maxX: -0.85, minZ: 0.65, maxZ: 1.65, blocksMovement: true },
  { id: 'server_rack', minX: -8.75, maxX: -7.55, minZ: -6.65, maxZ: -5.25, blocksMovement: true },
  { id: 'soc_rack_b', minX: -7.4, maxX: -6.2, minZ: -6.65, maxZ: -5.25, blocksMovement: true },
  { id: 'break_sofa', minX: -8.35, maxX: -6.2, minZ: 3.55, maxZ: 5.05, blocksMovement: true },
  { id: 'lounge_table', minX: -5.65, maxX: -4.65, minZ: 3.9, maxZ: 4.85, blocksMovement: true },
  { id: 'soc_credenza', minX: -2.85, maxX: -0.85, minZ: 4.75, maxZ: 5.65, blocksMovement: true },

  // Furniture inside North Corridor & Pantry
  { id: 'corridor_bench', minX: 3.85, maxX: 5.75, minZ: -6.7, maxZ: -6.0, blocksMovement: true },
  { id: 'pantry_counter', minX: 7.65, maxX: 8.85, minZ: 0.15, maxZ: 5.15, blocksMovement: true },
  { id: 'pantry_table', minX: 3.65, maxX: 5.35, minZ: 2.05, maxZ: 3.45, blocksMovement: true },

  // Furniture inside Server & Evidence Room (x: -15.5..-9.0, z: -7.0..-0.5)
  { id: 'west_rack_a', minX: -14.8, maxX: -13.6, minZ: -6.45, maxZ: -5.25, blocksMovement: true },
  { id: 'west_rack_b', minX: -12.6, maxX: -11.4, minZ: -6.45, maxZ: -5.25, blocksMovement: true },
  { id: 'server_console', minX: -15.05, maxX: -13.85, minZ: -3.35, maxZ: -2.05, blocksMovement: true },

  // Furniture inside Meeting Room & Reception Wing (x: -15.5..-9.0, z: -0.5..6.0)
  { id: 'meeting_table', minX: -13.05, maxX: -10.85, minZ: 1.45, maxZ: 3.35, blocksMovement: true },
  { id: 'reception_desk', minX: -15.1, maxX: -13.9, minZ: 3.85, maxZ: 5.25, blocksMovement: true },

  // Furniture inside Executive Suite (x: 9.0..15.5, z: -7.0..-0.5)
  { id: 'exec_desk', minX: 11.4, maxX: 13.5, minZ: -5.2, maxZ: -4.1, blocksMovement: true },
  { id: 'exec_bookcase', minX: 14.3, maxX: 15.25, minZ: -6.45, maxZ: -4.95, blocksMovement: true },
  { id: 'exec_credenza', minX: 9.15, maxX: 10.0, minZ: -5.6, maxZ: -3.7, blocksMovement: true },

  // Furniture inside Archive & Quiet Lounge (x: 9.0..15.5, z: -0.5..6.0) + Far-SE Utility Restroom Core
  { id: 'archive_cabinet', minX: 14.3, maxX: 15.3, minZ: 1.0, maxZ: 3.1, blocksMovement: true },
  { id: 'archive_sofa', minX: 9.75, maxX: 11.35, minZ: 3.65, maxZ: 5.05, blocksMovement: true },
  { id: 'restroom_enclosure', minX: 13.3, maxX: 15.5, minZ: 3.7, maxZ: 6.0, blocksMovement: true },
];

export const CAMERA_ZONES: readonly CameraZone[] = [
  {
    id: 'soc_floor',
    label: 'SOC Operations Floor',
    bounds: { minX: -9.0, maxX: 1.0, minZ: -7.5, maxZ: 6.5 },
    cameraPosition: { x: -3.2, y: 7.8, z: 7.8 },
    lookAt: { x: -4.2, y: 0.9, z: -1.6 },
    followFactor: 0.38,
  },
  {
    id: 'corridor',
    label: 'North Corridor',
    bounds: { minX: 1.0, maxX: 9.0, minZ: -7.5, maxZ: -1.5 },
    cameraPosition: { x: 4.9, y: 7.1, z: 1.9 },
    lookAt: { x: 5.0, y: 0.8, z: -4.2 },
    followFactor: 0.25,
  },
  {
    id: 'pantry',
    label: 'Pantry & Break Area',
    bounds: { minX: 1.0, maxX: 9.0, minZ: -1.5, maxZ: 6.5 },
    cameraPosition: { x: 3.4, y: 7.2, z: 8.8 },
    lookAt: { x: 5.4, y: 0.9, z: 2.1 },
    followFactor: 0.3,
  },
  {
    id: 'server_room',
    label: 'Server & Evidence Vault',
    bounds: { minX: -16.0, maxX: -9.0, minZ: -7.5, maxZ: -0.5 },
    cameraPosition: { x: -11.5, y: 7.0, z: 1.2 },
    lookAt: { x: -12.4, y: 0.8, z: -3.8 },
    followFactor: 0.24,
  },
  {
    id: 'meeting_room',
    label: 'Briefing Room & Lobby',
    bounds: { minX: -16.0, maxX: -9.0, minZ: -0.5, maxZ: 6.5 },
    cameraPosition: { x: -11.4, y: 7.4, z: 9.1 },
    lookAt: { x: -12.2, y: 0.9, z: 2.4 },
    followFactor: 0.28,
  },
  {
    id: 'executive_suite',
    label: 'Executive Security Suite',
    bounds: { minX: 9.0, maxX: 16.0, minZ: -7.5, maxZ: -0.5 },
    cameraPosition: { x: 11.9, y: 7.2, z: 1.3 },
    lookAt: { x: 12.6, y: 0.8, z: -3.9 },
    followFactor: 0.24,
  },
  {
    id: 'archive_lounge',
    label: 'Operations Archive & Lounge',
    bounds: { minX: 9.0, maxX: 16.0, minZ: -0.5, maxZ: 6.5 },
    cameraPosition: { x: 11.4, y: 7.4, z: 9.0 },
    lookAt: { x: 12.3, y: 0.9, z: 2.4 },
    followFactor: 0.28,
  },
];

export function getRoomForPosition(pos: Vec2): RoomId {
  if (pos.x < -9.0) {
    return pos.z < -0.5 ? 'server_room' : 'meeting_room';
  }
  if (pos.x > 9.0) {
    return pos.z < -0.5 ? 'executive_suite' : 'archive_lounge';
  }
  if (pos.x < 1.0) return 'soc_floor';
  if (pos.z < -1.5) return 'corridor';
  return 'pantry';
}

export function getCameraZone(roomId: RoomId): CameraZone {
  return CAMERA_ZONES.find((z) => z.id === roomId) ?? CAMERA_ZONES[0];
}

export const INTERACTIVE_OBJECTS: readonly InteractiveObjectDef[] = [
  {
    id: 'player_workstation',
    type: 'workstation',
    displayName: 'SOC Workstation #01',
    promptLabel: 'Sit at NIGHTWATCH Workstation',
    position: { x: -5.6, z: -3.1 },
    range: 1.85,
    usePosition: { x: -5.6, z: -2.85 },
    useFacing: Math.PI,
    timeCostMinutes: 0,
  },
  {
    id: 'supervisor_desk',
    type: 'supervisor_desk',
    displayName: 'Lead Desk & Shift Roster',
    promptLabel: 'Review Shift Schedule & Roster',
    position: { x: -6.35, z: 1.15 },
    range: 1.15,
    usePosition: { x: -6.95, z: 1.15 },
    useFacing: Math.PI / 2,
    timeCostMinutes: 1,
  },
  {
    id: 'coffee_machine',
    type: 'coffee_machine',
    displayName: 'Espresso & Drip Brewer',
    promptLabel: 'Brew & Drink Coffee',
    position: { x: 7.75, z: 1.05 },
    range: 1.25,
    usePosition: { x: 7.0, z: 1.05 },
    useFacing: Math.PI / 2,
    timeCostMinutes: 5,
  },
  {
    id: 'tea_station',
    type: 'tea_station',
    displayName: 'Herbal Tea Kettle',
    promptLabel: 'Steep Calm Herbal Tea',
    position: { x: 7.75, z: 1.9 },
    range: 1.1,
    usePosition: { x: 7.0, z: 1.9 },
    useFacing: Math.PI / 2,
    timeCostMinutes: 4,
  },
  {
    id: 'water_dispenser',
    type: 'water_dispenser',
    displayName: 'Chilled Water Dispenser',
    promptLabel: 'Drink Water',
    position: { x: 7.75, z: 2.75 },
    range: 1.25,
    usePosition: { x: 7.0, z: 2.75 },
    useFacing: Math.PI / 2,
    timeCostMinutes: 2,
  },
  {
    id: 'pantry_fridge',
    type: 'pantry_snack',
    displayName: 'Pantry Cooler',
    promptLabel: 'Grab Light Meal / Snack',
    position: { x: 7.75, z: 4.4 },
    range: 1.4,
    usePosition: { x: 7.0, z: 4.4 },
    useFacing: Math.PI / 2,
    timeCostMinutes: 6,
  },
  {
    id: 'restroom_door',
    type: 'restroom_door',
    displayName: 'Restroom',
    promptLabel: 'Use Restroom',
    position: { x: 13.15, z: 4.82 },
    range: 2.2,
    usePosition: { x: 12.5, z: 4.82 },
    useFacing: Math.PI / 2,
    timeCostMinutes: 4,
  },
  {
    id: 'north_window',
    type: 'window_view',
    displayName: 'North Observation Glass',
    promptLabel: 'Observe Weather & Skyline',
    position: { x: 4.8, z: -6.35 },
    range: 1.65,
    usePosition: { x: 4.8, z: -5.5 },
    useFacing: Math.PI,
    timeCostMinutes: 1,
  },
  {
    id: 'break_sofa',
    type: 'break_sofa',
    displayName: 'Lounge Sofa',
    promptLabel: 'Take Short Break (15m)',
    position: { x: -6.2, z: 4.3 },
    range: 1.55,
    usePosition: { x: -5.8, z: 4.3 },
    useFacing: -Math.PI / 2,
    timeCostMinutes: 15,
  },
  {
    id: 'shift_whiteboard',
    type: 'whiteboard',
    displayName: 'Shift Briefing Board',
    promptLabel: 'Read Shift Notes',
    position: { x: -8.6, z: -0.9 },
    range: 1.5,
    usePosition: { x: -8.0, z: -0.9 },
    useFacing: -Math.PI / 2,
    timeCostMinutes: 1,
  },
  {
    id: 'meeting_table',
    type: 'meeting_table',
    displayName: 'Briefing Table',
    promptLabel: 'Review Operations Briefing',
    position: { x: -10.8, z: 2.35 },
    range: 1.6,
    usePosition: { x: -10.1, z: 2.35 },
    useFacing: -Math.PI / 2,
    timeCostMinutes: 5,
  },
  {
    id: 'server_terminal',
    type: 'server_terminal',
    displayName: 'Rack Diagnostics Terminal',
    promptLabel: 'Inspect Server & Backup Racks',
    position: { x: -13.5, z: -2.7 },
    range: 1.6,
    usePosition: { x: -13.1, z: -2.7 },
    useFacing: -Math.PI / 2,
    timeCostMinutes: 3,
  },
  {
    id: 'entrance_desk',
    type: 'entrance_desk',
    displayName: 'Lobby Security Desk',
    promptLabel: 'Check Lobby & Badge Log',
    position: { x: -13.7, z: 4.5 },
    range: 1.6,
    usePosition: { x: -13.3, z: 4.5 },
    useFacing: -Math.PI / 2,
    timeCostMinutes: 1,
  },
  {
    id: 'executive_terminal',
    type: 'executive_terminal',
    displayName: 'Executive Strategy Terminal',
    promptLabel: 'Review Enterprise Governance & Posture',
    position: { x: 12.45, z: -4.0 },
    range: 1.55,
    usePosition: { x: 12.45, z: -3.5 },
    useFacing: Math.PI,
    timeCostMinutes: 2,
  },
  {
    id: 'archive_cabinet',
    type: 'archive_cabinet',
    displayName: 'Operations Archive & Night Ledger',
    promptLabel: 'Inspect Archive, NPC Notes & Optional Ledger',
    position: { x: 14.1, z: 2.05 },
    range: 1.6,
    usePosition: { x: 13.55, z: 2.05 },
    useFacing: Math.PI / 2,
    timeCostMinutes: 1,
  },
];

export const OFFICE_NAV_WAYPOINTS: readonly Vec2[] = [
  // SOC Floor
  { x: -1.8, z: -2.85 }, // 0: Desk #02 (Marcus / Priya)
  { x: -1.8, z: -2.1 },  // 1: Desk #02 aisle
  { x: -5.6, z: 2.28 },  // 2: Supervisor Desk #03 (Elena)
  { x: -4.1, z: 2.28 },  // 3: Lower SOC aisle
  { x: -4.1, z: -1.8 },  // 4: Central SOC hub
  { x: -7.9, z: -4.1 },  // 5: Doorway 4 East (SOC side)
  { x: -7.9, z: 2.0 },   // 6: Doorway 5 East (SOC side)

  // West Wing: Server Room & Meeting / Lobby
  { x: -10.1, z: -4.1 }, // 7: Doorway 4 West (Server room)
  { x: -12.4, z: -3.6 }, // 8: Server Room Rack inspection spot (Devon)
  { x: -12.2, z: -1.5 }, // 9: Doorway 6 North (Server side)
  { x: -12.2, z: 0.45 }, // 10: Doorway 6 South (Meeting side)
  { x: -10.1, z: 2.1 },  // 11: Doorway 5 West (Meeting room / briefing table east)
  { x: -13.8, z: 0.8 },  // 12: Meeting room NW aisle
  { x: -14.5, z: 2.2 },  // 13: Reception Entrance / Exit Door threshold

  // East Corridor & Pantry
  { x: 0.1, z: -2.85 },  // 14: Doorway 1 West (SOC side)
  { x: 2.1, z: -2.85 },  // 15: Doorway 1 East (Corridor side)
  { x: 4.8, z: -5.3 },   // 16: Corridor North Window
  { x: 7.75, z: -4.2 },  // 17: Restroom approach
  { x: 5.1, z: -2.5 },   // 18: Doorway 3 North (Corridor side)
  { x: 5.1, z: -0.2 },   // 19: Doorway 3 South (Pantry side)
  { x: 6.85, z: 1.05 },  // 20: Coffee machine spot
  { x: 6.85, z: 1.9 },   // 21: Tea station spot
  { x: 6.85, z: 2.75 },  // 22: Water dispenser spot
  { x: 6.85, z: 4.4 },   // 23: Pantry fridge spot
  { x: 2.1, z: 2.7 },    // 24: Doorway 2 East (Pantry side)
  { x: -0.1, z: 2.7 },   // 25: Doorway 2 West (SOC side)

  // East Wing: Executive Suite & Archive Lounge + Far-SE Restroom Hall
  { x: 7.8, z: -2.55 },  // 26: Doorway 7 West (Corridor side)
  { x: 10.1, z: -2.55 }, // 27: Doorway 7 East (Executive Suite)
  { x: 12.2, z: -3.2 },  // 28: Executive Suite center
  { x: 12.2, z: -1.5 },  // 29: Doorway 8 North (Executive Suite side)
  { x: 12.2, z: 0.5 },   // 30: Doorway 8 South (Archive Lounge side)
  { x: 13.4, z: 2.05 },  // 31: Archive Cabinet approach
  { x: 12.45, z: 4.82 }, // 32: Far-SE Restroom alcove approach
];

// Backward-compatible export alias for tests/modules
export const MARCUS_NAV_WAYPOINTS = OFFICE_NAV_WAYPOINTS;

export const INITIAL_PLAYER_SPAWN: { position: Vec2; facing: number } = {
  position: { x: -4.2, z: -1.5 },
  facing: Math.PI * 0.85,
};

