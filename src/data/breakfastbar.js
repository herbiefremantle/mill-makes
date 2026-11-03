import { box, panel, panelBoards, plant, BOARD_T as T } from '../lib/geometry.js'
import { prepSteps, finishStep, mm } from './prep.js'
import { prop } from './parts.js'

// Brief: content/breakfast-bar-2m.md
const LEG = 75 // leg width along the bar
const LY = 2 * T // leg depth: two 38mm strips glued together = 76
const RAIL = 50 // rails are 50 × 38 strips ripped from boards, on edge
const OH = 20 // top overhangs the front by this much
const LOW = 100 // underside of the lower side rails
const SHELF_D = 2 * 225 // two boards per shelf
const steel = { mat: 'steel' }

/** Sizes the fridge check and the drawings both need. */
export function layout(d) {
  const L = d.length, D = d.depth, fb = d.fridgeBay
  const H = d.fridgeHeight + 140 // 50mm clear above the fridge, a 50mm rail and the 38mm top
  const Df = D - OH // frame depth
  const shelfBay = (L - 4 * LEG - fb) / 2
  const fx = [0, LEG + fb, 2 * LEG + fb + shelfBay, L - LEG] // x of each frame
  const bays = [
    { x: LEG, w: fb, fridge: true },
    { x: fx[1] + LEG, w: shelfBay },
    { x: fx[2] + LEG, w: shelfBay },
  ]
  const railZ = H - T - RAIL
  const shelfZ = [LOW + RAIL, Math.round((LOW + RAIL + railZ) / 2)] // underside of each shelf
  return { L, D, H, Df, fb, shelfBay, fx, bays, railZ, shelfZ, legH: H - T, clearH: railZ, sideRail: Df - 2 * LY }
}

function stool(x, y) {
  const s = [prop('Stool seat', [x, y, 650], [330, 330, 38], [28, 40, 52])]
  for (const [dx, dy] of [[20, 20], [280, 20], [20, 280], [280, 280]]) s.push(prop('Stool leg', [x + dx, y + dy, 0], [32, 32, 650], [28, 40, 45]))
  s.push(prop('Stool rail', [x + 20, y + 20, 250], [292, 292, 15], [28, 40, 45]))
  return s
}

function model(d) {
  const G = layout(d)
  const { L, D, H, Df, fb, fx, bays, railZ, shelfZ, legH, sideRail } = G
  const b = []
  for (const x of fx) {
    for (const y of [0, Df - LY]) {
      b.push(box('legs', 'Leg strip', [x, y, 0], [LEG, T, legH]))
      b.push(box('legs', 'Leg strip', [x, y + T, 0], [LEG, T, legH]))
    }
    b.push(box('frames', 'Top side rail', [x + (LEG - T) / 2, LY, railZ], [T, sideRail, RAIL]))
    b.push(box('frames', 'Lower side rail', [x + (LEG - T) / 2, LY, LOW], [T, sideRail, RAIL]))
  }
  for (const bay of bays) {
    b.push(box('rails', 'Front/back top rail', [bay.x, Df - T, railZ], [bay.w, T, RAIL]))
    b.push(box('rails', 'Front/back top rail', [bay.x, 0, railZ], [bay.w, T, RAIL]))
  }
  // Shelves in bays 2 and 3, each resting on a cleat screwed across the inside of each frame
  const sy = Math.round((Df - SHELF_D) / 2)
  for (const bay of bays.filter((x) => !x.fridge)) {
    for (const z of shelfZ) {
      b.push(box('shelves', 'Shelf cleat', [bay.x, 0, z - RAIL], [T, Df, RAIL]))
      b.push(box('shelves', 'Shelf cleat', [bay.x + bay.w - T, 0, z - RAIL], [T, Df, RAIL]))
      b.push(...panel('shelves', 'Shelf board', [bay.x, sy, z], bay.w, SHELF_D, 'y', { lengthAxis: 'x' }))
    }
  }
  b.push(...panel('top', 'Top board', [0, 0, H - T], L, D, 'y', { lengthAxis: 'x', reverse: true, bands: true }))
  for (const bay of bays.slice(1)) {
    b.push(box('top', 'L-bracket', [bay.x + bay.w / 2 - 10, Df - T - 3, railZ], [20, 3, RAIL], steel))
    b.push(box('top', 'L-bracket', [bay.x + bay.w / 2 - 10, T, railZ], [20, 3, RAIL], steel))
  }
  b.push(box('antitip', 'Anti-tip bracket', [bays[1].x + bays[1].w / 2 - 20, -3, railZ], [40, 3, RAIL], steel))

  // The fridge, sized to sit in its bay with 10mm each side
  const fw = fb - 20
  const fd = Math.min(Df - 10, 560)
  b.push(box('fridge', 'Fridge', [LEG + 10, Df - 10 - fd, 0], [fw, fd, d.fridgeHeight], { mat: 'prop', color: [210, 10, 95], tone: 0.5 }))
  b.push(box('fridge', 'Fridge handle', [LEG + fw - 30, Df - 10, d.fridgeHeight - 260], [18, 12, 200], { mat: 'prop', color: [210, 8, 70], tone: 0.5 }))

  // Kitchenette styling
  const [, b2, b3] = bays
  b.push(prop('Microwave', [b2.x - 20, D - 40 - 360, H], [480, 360, 280], [220, 6, 20]))
  b.push(prop('Microwave window', [b2.x + 10, D - 40, H + 40], [310, 3, 200], [210, 12, 9]))
  b.push(prop('Heat mat', [b3.x + 20, D / 2 - 140, H], [280, 280, 10], [215, 8, 26]))
  b.push(prop('Kettle', [b3.x + 70, D / 2 - 80, H + 10], [170, 160, 230], [30, 8, 88]))
  b.push(prop('Coffee machine', [b3.x + b3.w - 60, D / 2 - 150, H], [220, 300, 320], [25, 10, 18]))
  const mugs = [[160, 20, 70], [30, 40, 85], [8, 40, 50], [200, 15, 75]]
  for (let i = 0; i < 4; i++) b.push(prop('Mug', [b2.x + 40 + i * 110, sy + 120, shelfZ[1] + T], [85, 85, 95], mugs[i]))
  for (let i = 0; i < 3; i++) b.push(prop('Jar', [b3.x + 40 + i * 150, sy + 140, shelfZ[1] + T], [110, 110, 160], [38, 30, 80]))
  b.push(prop('Tray', [b2.x + 30, sy + 40, shelfZ[0] + T], [b2.w - 60, 360, 70], [28, 25, 60]))
  b.push(...plant(b3.x + b3.w / 2 - 60, sy + 120, shelfZ[0] + T, 120))
  b.push(...stool(b2.x + 60, D + 180), ...stool(b3.x + 80, D + 180))
  return { boxes: b, L: G }
}

function steps(d, { L: G }) {
  const { L, D, H, fb, shelfBay, legH, sideRail } = G
  const nb = panelBoards(D).length
  return [
    {
      title: 'Check every board',
      body: [
        'Reject any board with rot, big splits or live nails. Pull every nail and screw, or punch snapped ones well below the surface.',
        'Scrub the keepers with a wire brush and soapy water and let them dry for a couple of days (a moisture meter should read under 15%).',
      ],
      why: 'Hidden metal wrecks saw blades and can kick the saw back at you.',
      check: 'A magnet finds nothing along any cut line, and the boards are dry.',
      scene: { prep: 'denail' },
    },
    {
      title: 'Fridge check: measure before you cut',
      body: [
        'Measure your actual fridge: width, height and depth, at the widest points including the door handle and hinges. Enter them below.',
        `The fridge bay must be at least the fridge width + 10mm each side, and have at least 50mm clear above it. A freestanding fridge also needs an open back, and its manual may ask for bigger gaps.`,
      ],
      why: 'Everything else is sized around the fridge. Measuring now saves recutting the whole frame.',
      check: 'The fridge check shows no warnings for your fridge.',
      widget: 'fridgeCheck',
      scene: { adds: ['fridge'] },
    },
    ...prepSteps({
      pick: 'the top',
      cut: [
        `Rip boards into 75mm leg strips (16 at ${mm(legH)}) and 50mm rail strips: 4 top and 4 lower side rails at ${mm(sideRail)}, front and back top rails (2 at ${mm(fb)}, 4 at ${mm(shelfBay)}) and 8 shelf cleats.`,
        `Cut ${nb} top boards at ${mm(L)} and 8 shelf boards at ${mm(shelfBay)}. Plane or sand the ripped edges smooth.`,
      ],
      rip: `Rip the leg strips to 75mm, the rails and cleats to 50mm, and the back top board to ${panelBoards(D).at(-1)}mm. Or buy 75 × 75mm timber for the legs and skip that ripping.`,
    }).slice(2),
    {
      title: 'Make 8 legs',
      body: ['Spread glue over one face of a leg strip, press a second strip on with the ends flush, clamp, and drive four 4.0 × 60mm screws from the face that will be hidden.'],
      why: 'Two glued strips make a 75 × 76mm leg that’s straighter and stiffer than a single piece of reclaimed timber.',
      check: 'Each leg is square: hold a combination square to every face.',
      fix: '32 screws 4.0 × 60mm, glue.',
      joint: 'lamleg',
      scene: { adds: ['legs'] },
    },
    {
      title: 'Build four frames',
      body: [
        'Drill two pocket holes in each end of every side rail. Lay two legs flat and glue and pocket-screw a top side rail flush with their tops and a lower side rail 100mm off the floor.',
        'Make four frames the same way.',
      ],
      why: 'Four identical frames are the skeleton: the bays will only be square if the frames are.',
      check: 'Each frame’s diagonals are equal, and all four frames match when stacked.',
      fix: '63mm pocket screws, glue.',
      joint: 'railleg',
      scene: { adds: ['frames'], move: { frames: [0, 0, 120] } },
    },
    {
      title: 'Stand the frames and join the bays',
      body: [
        `Stand the frames up with clear gaps of ${mm(fb)} (fridge bay), ${mm(shelfBay)} and ${mm(shelfBay)}. Use offcuts cut to those lengths as spacers.`,
        'Pocket-screw the front and back top rails between the frames at the top. Leave the fridge bay open at the back below the rail.',
      ],
      why: 'The open back lets the fridge breathe and its plug reach the socket.',
      check: `Each bay measures the same at the top and bottom: ${mm(fb)}, ${mm(shelfBay)}, ${mm(shelfBay)}.`,
      fix: '63mm pocket screws, glue.',
      scene: { adds: ['rails'], move: { rails: [0, 0, 160] } },
    },
    {
      title: 'Dry-fit the fridge',
      body: ['Slide the fridge into its bay before going any further. Check the gaps at both sides and above it, and that the door opens fully.'],
      why: 'It’s much easier to fix a bay now than after the shelves and top are on.',
      check: 'At least 10mm each side, at least 50mm above, and the door swings fully open.',
      scene: { adds: [], focusOnly: ['fridge'] },
    },
    {
      title: 'Fit the shelves in bays 2 and 3',
      body: [
        'Screw a shelf cleat across the inside of each frame at each shelf height, into the front and back legs, with 4.0 × 60mm screws.',
        'Lay two shelf boards on each pair of cleats and screw down into the cleats.',
      ],
      why: 'Cleats carry the shelves without any notching, and screwing them down stops them rocking.',
      check: 'A spirit level reads level across every shelf.',
      fix: '4.0 × 60mm screws.',
      joint: 'cleat',
      scene: { adds: ['shelves'], move: { shelves: [0, 240, 0] } },
    },
    {
      title: 'Assemble the top',
      body: [`Glue the ${nb} top boards edge to edge, full-width boards at the front. Clamp, alternating above and below, and leave overnight. Sand the joints flat.`],
      why: 'A flat, tightly glued top is easy to wipe and keeps spills out of the joints.',
      check: 'A straight edge laid across the joints shows no steps.',
      fix: 'Glue, 4 long clamps.',
      scene: { prep: 'glue' },
    },
    {
      title: 'Fix the top',
      body: [
        `Lay the top on, flush at the back and ends, overhanging the front by ${OH}mm.`,
        'Screw up through the top rails into the top with 5.0 × 80mm screws, then add the four L-brackets inside the shelf bays.',
      ],
      why: 'Fixing from underneath keeps the worktop surface clean.',
      check: 'No screw tips poking through the top. Front overhang equal along the length.',
      fix: '5.0 × 80mm screws, 4 L-brackets, 4.0 × 30mm screws.',
      joint: 'bracket',
      scene: { adds: ['top'], move: { top: [0, 0, 260] } },
    },
    {
      title: 'Fix it to the wall',
      body: ['Scan the wall for cables and pipes. Fix an anti-tip bracket from the back top rail into the wall with a plug that suits the wall.'],
      why: 'With a fridge door swinging and people leaning on the bar, it must not tip.',
      check: 'Push and pull the front of the top: nothing moves.',
      fix: 'Anti-tip bracket, wall plugs.',
      joint: 'antitip',
      scene: { adds: ['antitip'] },
    },
    finishStep('Sand 80, 120, then 180 grit and wipe with a damp cloth. Seal the top with 3 coats of worktop oil (or a hard-wearing polyurethane rated for kitchen use); two coats of hard-wax oil on the rest.'),
    {
      title: 'Set up the kitchenette',
      body: [
        'Plug the kettle and microwave into separate wall sockets, never one extension lead. Put the kettle on a heat mat.',
        'Leave the fridge’s air gaps and the microwave vents clear. Keep the bar out of fire escape routes.',
      ],
      why: 'A kettle draws about 3 kW and a microwave up to 1.5 kW. Together on one lead they can overheat it.',
      check: 'Each appliance on its own wall socket, fridge gaps clear, heat mat under the kettle.',
      scene: { adds: ['props'] },
    },
  ]
}

export default {
  id: 'breakfast-bar-2m',
  name: 'Breakfast Bar & Kitchenette (2m)',
  short: 'Breakfast bar',
  tagline: 'A 2 metre bar with a fridge bay, open shelves and room for a kettle and microwave.',
  intro:
    'A long breakfast bar and kitchenette for a shared common area: four leg-and-rail frames make three bays (one for an undercounter fridge and two with open shelves), all under a sealed scaffold-board worktop with room for a microwave, kettle and coffee machine. Measure your fridge first: the fridge check in the build steps sizes the bay for you.',
  seed: 83,
  difficulty: 'Moderate',
  level: 2,
  time: '2 weekends',
  defaultStock: 'short', // boards over 2.4m need a van, so plan on 2.4m lengths
  defaults: { length: 2000, depth: 600, fridgeHeight: 850, fridgeBay: 610 },
  limits: { length: [1600, 2300], depth: [450, 675], fridgeHeight: [800, 900], fridgeBay: [560, 700] },
  dimMeta: {
    length: { label: 'Overall length', unit: 'mm' },
    depth: { label: 'Depth', unit: 'mm' },
    fridgeHeight: { label: 'Fridge height', unit: 'mm' },
    fridgeBay: { label: 'Fridge bay (clear width)', unit: 'mm' },
  },
  size: (d) => ({ width: d.length, depth: d.depth, height: layout(d).H }),
  fridgeInfo: (d) => {
    const G = layout(d)
    return { bay: G.fb, clearH: G.clearH, frameDepth: G.Df }
  },
  features: ['Fridge bay sized to your fridge', 'Two bays of open shelves', 'Sealed worktop for kettle and microwave', 'Legs fixed at 75mm square'],
  model,
  explode: { fridge: [0, 0, 0], legs: [0, 0, 0], frames: [0, 0, 60], rails: [0, 0, 160], shelves: [0, 360, 0], top: [0, 0, 420], antitip: [0, -200, 0], props: [0, 0, 1600] },
  steps,
  topArea: (d) => (d.length * d.depth + 2 * (d.length + d.depth) * T) / 1e6,
  orthoDims: (d) => {
    const G = layout(d)
    return {
      front: G.bays.map((bay) => ({ axis: 'u', from: bay.x, to: bay.x + bay.w, level: 1 })),
      side: [],
      top: [],
    }
  },
  fixings: () => ({ screw60: 32 + 32 + 16, screw80: 24, pocket: 16 + 12, screw30: 16, bracket: 4, glue: 400, antitip: 1, slate: 1, felt: 8 }),
  tools: {
    must: ['tape', 'pencil', 'square', 'circsaw', 'drill', 'bits', 'pocket', 'clamps', 'barclamps', 'sander', 'level', 'denail', 'brush', 'detector', 'ppe'],
    nice: ['mitre', 'moisture', 'plane', 'impact'],
  },
  joints: [
    { kind: 'lamleg', title: 'Glued leg', text: 'Two 75 × 38mm strips glued and screwed into one 75 × 76mm leg.' },
    { kind: 'railleg', title: 'Rail into leg', text: 'Pocket-hole screws and glue, from the inside.' },
    { kind: 'cleat', title: 'Shelf on cleat', text: 'A 50 × 38mm cleat across each frame carries the shelf.' },
    { kind: 'bracket', title: 'Top fixing', text: 'Screws up through the rails plus L-brackets.' },
    { kind: 'antitip', title: 'Anti-tip bracket', text: 'From the back rail into the wall.' },
  ],
  finish: [
    'Worktop: 3 coats of worktop oil, or a hard-wearing polyurethane rated for kitchen use. Check your product’s instructions for spills and heat.',
    'Always use a heat mat under the kettle and microwave.',
    'Re-oil the worktop once or twice a year: it’s a shared kitchen surface and gets heavy use.',
  ],
  safety: [
    {
      title: 'Electrics',
      text: 'A kettle (about 3 kW) and a microwave (about 1.2–1.5 kW) must each be on a proper wall socket, never an extension lead or one double adaptor. Because tenants use them, have the sockets checked by an electrician and the appliances PAT tested, and keep cables away from the kettle and fridge vents.',
    },
    {
      title: 'Fridge ventilation',
      text: 'A freestanding undercounter fridge gets rid of heat through its sides, top and back. Keep at least 10mm each side (about 50mm is better), at least 50mm above, and leave the back of the bay open. Only a “built-under” fridge can be boxed in. Follow your fridge’s manual if it asks for more.',
    },
    { title: 'Load', text: 'The worktop takes a microwave, kettle and coffee machine easily. Shelves hold about 20kg each. Don’t sit or stand on the bar.' },
    { title: 'Anti-tip', text: 'Fix it to the wall. A fridge door swinging open and people leaning on the front can tip an unfixed unit.' },
  ],
  images: [
    { file: 'hero.jpg', title: 'Breakfast bar in the mill common area', prompt: 'Photorealistic interior photograph of a long 2 metre rustic industrial breakfast bar and kitchenette made from reclaimed scaffold boards in a converted mill common area, fridge in the left bay, open shelves in two right bays, microwave, kettle, coffee machine on top, two wooden stools, white walls, exposed dark oak beams, grey carpet, warm natural light.' },
    { file: 'joint-closeup.jpg', joint: 'railleg', title: 'Pocket-hole joint close-up', prompt: 'Workshop close-up of a pocket-hole screw joint between a square leg and a side rail on a half-built scaffold-board end frame, glue squeeze-out, clamps and jig beside it.' },
    { file: 'fridge-bay.jpg', title: 'Fridge bay with ventilation gaps', prompt: 'Close-up of a white undercounter fridge in an open bay beneath a scaffold-board worktop with visible ventilation gaps at the sides and top.' },
    { file: 'finishing.jpg', prep: 'oil', title: 'Sealing the worktop', prompt: 'Hand applying hard-wax oil with a cloth to a sanded scaffold-board worktop, heat mat and kettle on the finished end.' },
  ],
}
