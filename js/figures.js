// Animierte Figuren für Home- und Mobilitätsübungen: Bewegungen aus mehreren Schlüsselposen,
// von der Seite (S) oder von vorn (F).
import { athlete, athleteFront, G } from './athlete.js';
import { esc } from './util.js';
import { exerciseLevels } from './anatomy.js';
import { ik, solve, dir, add } from './moves.js';

/* ---------- Seitenansicht ---------- */
const ST = { hip: [50, 61], torso: 0, ankle: [51, 99], ankle2: [49, 99], hand: [51, 59], hand2: [50, 59], knee: [1, 0], knee2: [1, 0], elbow: [0, 1], bend: 0, headA: 0 };
const st = (o) => ({ ...ST, ...o });
const QU = { hip: [38, 79], torso: 73, ankle: [18.6, 98], ankle2: [18.6, 98], hand: [67, 98.5], hand2: [67, 98.5], knee: [0.3, 1], knee2: [0.3, 1], elbow: [-1, 0], bend: 0, headA: 0 };
const qu = (o) => ({ ...QU, ...o });
const HP = { hip: [47, 85], torso: 67, ankle: [14, 99], ankle2: [14, 99], hand: [75, 99], hand2: [75, 99], knee: [0, -1], knee2: [0, -1], elbow: [-1, 0], bend: 0, headA: 0 };
const hp = (o) => ({ ...HP, ...o });
const LY = { hip: [56, 95], torso: -90, ankle: [78, 99], ankle2: [78, 99], hand: [54, 98], hand2: [54, 98], knee: [0, -1], knee2: [0, -1], elbow: [0, 1], bend: 0, headA: 0 };
const ly = (o) => ({ ...LY, ...o });
const PR = { hip: [45, 95], torso: 88, ankle: [7, 97], ankle2: [7, 97], hand: [101, 97], hand2: [101, 97], knee: [0, -1], knee2: [0, -1], elbow: [0, -1], bend: 0, headA: 0 };
const pr = (o) => ({ ...PR, ...o });
const HK = { hip: [46, 79], torso: 0, ankle: [66, 99], ankle2: [17, 98], hand: [58, 70], hand2: [56, 72], knee: [1, -1], knee2: [0, 1], elbow: [-1, 0.4], bend: 0, headA: 0 };
const hk = (o) => ({ ...HK, ...o });
const SQ = { hip: [36, 81], torso: 38, ankle: [52, 99], ankle2: [51, 99], hand: [79, 50], hand2: [78, 51], knee: [1, -0.2], knee2: [1, -0.2], elbow: [0, 1], bend: 0, headA: 0 };

const S = {
  // Beine & Po
  squat: { f: [st({ hand: [74, 44], hand2: [73, 45] }), SQ] },
  squatHold: { f: [SQ, { ...SQ, hip: [36, 82] }], t: 1.4 },
  squatPulse: { f: [SQ, { ...SQ, hip: [38, 75], torso: 32, hand: [78, 47], hand2: [77, 48] }], t: 0.55 },
  squatJump: { f: [st({ hand: [40, 56], hand2: [40, 56] }), SQ, st({ hip: [50, 48], ankle: [50, 87], ankle2: [48, 87], hand: [44, 45], hand2: [44, 45] })], t: 0.5 },
  wallsit: { gear: 'wallL', f: [{ ...SQ, hip: [42, 80], torso: 0, ankle: [61, 99], ankle2: [60, 99], hand: [60, 74], hand2: [60, 74] }, { ...SQ, hip: [42, 80.4], torso: 0, ankle: [61, 99], ankle2: [60, 99], hand: [60, 74], hand2: [60, 74] }], t: 1.6 },
  chairSquat: { gear: 'chair', f: [st({ hip: [50, 61], ankle: [54, 99], ankle2: [53, 99], hand: [74, 42], hand2: [73, 43] }), { ...SQ, hip: [34, 74], torso: 12, ankle: [54, 99], ankle2: [53, 99], hand: [66, 48], hand2: [66, 49] }], t: 1.2 },
  lunge: { f: [st({ ankle: [56, 99], ankle2: [44, 99], hand: [54, 52], hand2: [52, 52], elbow: [-1, 0] }), { ...ST, hip: [46, 79], ankle: [66, 99], ankle2: [25, 99], hand: [52, 68], hand2: [50, 68], knee: [1, -0.5], knee2: [0, 1], elbow: [-1, 0] }] },
  lungeBack: { f: [st({ hand: [54, 52], hand2: [52, 52], elbow: [-1, 0] }), { ...ST, hip: [44, 79], ankle: [58, 99], ankle2: [17, 98], hand: [50, 66], hand2: [48, 66], knee: [1, -0.5], knee2: [0, 1], elbow: [-1, 0] }] },
  stepUp: { gear: 'boxL', f: [st({ hip: [48, 63], ankle: [66, 79], ankle2: [46, 99], knee: [1, -0.6], hand: [50, 60] }), st({ hip: [64, 42], ankle: [66, 79], ankle2: [58, 79], hand: [70, 44], hand2: [58, 60] })] },
  calf: { f: [st({}), st({ hip: [50, 56], ankle: [51, 94], ankle2: [49, 94], hand: [51, 54], hand2: [50, 54] })], t: 0.8 },
  hinge: { f: [st({ hand: [52, 56] }), st({ hip: [38, 64], torso: 72, ankle: [52, 99], ankle2: [51, 99], hand: [66, 83], hand2: [65, 83] })] },
  hinge1: { f: [st({}), st({ hip: [47, 61], torso: 76, ankle: [51, 99], ankle2: [10, 54], hand: [76, 82], hand2: [75, 82], knee2: [0, 1] })], t: 1.3 },
  march: { f: [st({ ankle2: [69, 80], knee2: [1, -0.4], hand: [66, 42], hand2: [38, 52] }), st({ ankle: [69, 80], knee: [1, -0.4], ankle2: [50, 99], hand: [38, 52], hand2: [66, 42] })], t: 0.7 },
  highKnees: { f: [st({ hip: [50, 58], ankle: [50, 96], ankle2: [69, 74], knee2: [1, -0.5], hand: [66, 40], hand2: [38, 50] }), st({ hip: [50, 58], ankle: [69, 74], knee: [1, -0.5], ankle2: [50, 96], hand: [38, 50], hand2: [66, 40] })], t: 0.3 },
  buttKick: { f: [st({ ankle2: [35, 74], knee2: [1, 0.4], hand: [62, 46], hand2: [42, 54] }), st({ ankle: [35, 74], knee: [1, 0.4], ankle2: [50, 99], hand: [42, 54], hand2: [62, 46] })], t: 0.35 },
  balance: { f: [st({ ankle2: [66, 82], knee2: [1, -0.4], hand: [74, 40], hand2: [28, 42] }), st({ hip: [50.6, 61], ankle2: [67, 81], knee2: [1, -0.4], hand: [74, 38], hand2: [28, 44] })], t: 1.4 },
  legSwing: { f: [st({ ankle2: [24, 88], hand: [66, 48], hand2: [40, 58] }), st({ ankle2: [82, 80], knee2: [0, 1], hand: [42, 56], hand2: [66, 48] })], t: 0.8 },
  bridge: { mat: 1, lie: 1, f: [ly({ hip: [52, 95], ankle: [72, 99], ankle2: [71, 99], hand: [50, 98], hand2: [50, 98] }), ly({ hip: [48, 80], torso: -120, ankle: [72, 99], ankle2: [71, 99], hand: [50, 98], hand2: [50, 98] })], t: 1 },
  bridge1: { mat: 1, lie: 1, f: [ly({ hip: [52, 95], ankle: [72, 99], ankle2: [86, 76], hand: [50, 98], hand2: [50, 98] }), ly({ hip: [48, 80], torso: -120, ankle: [72, 99], ankle2: [82, 61], hand: [50, 98], hand2: [50, 98] })], t: 1 },
  bridgeHold: { mat: 1, lie: 1, f: [ly({ hip: [48, 80], torso: -120, ankle: [72, 99], ankle2: [71, 99], hand: [50, 98], hand2: [50, 98] }), ly({ hip: [48, 81], torso: -118, ankle: [72, 99], ankle2: [71, 99], hand: [50, 98], hand2: [50, 98] })], t: 1.5 },
  donkey: { mat: 1, f: [qu({}), qu({ ankle: [17, 58], knee: [-1, 0.1] })], t: 0.9 },
  kickback: { mat: 1, f: [qu({}), qu({ ankle: [0, 73], knee: [0, 1] })], t: 0.9 },
  sideLeg: { mat: 1, lie: 1, f: [ly({ hip: [48, 93], torso: -86, ankle: [87, 95], ankle2: [87, 97], hand: [44, 97], hand2: [6, 97] }), ly({ hip: [48, 93], torso: -86, ankle: [79, 69], ankle2: [87, 97], hand: [44, 97], hand2: [6, 97] })], t: 0.9 },
  // Drücken, Rumpf
  pushup: { f: [hp({}), hp({ hip: [47, 93], torso: 80, elbow: [-1, -1] })] },
  kneePush: { mat: 1, f: [hp({ hip: [45, 85], ankle: [14, 90], ankle2: [14, 90], knee: [0, 1], knee2: [0, 1] }), hp({ hip: [45, 90], torso: 79, ankle: [14, 90], ankle2: [14, 90], knee: [0, 1], knee2: [0, 1], elbow: [-1, -1] })] },
  inclinePush: { gear: 'boxHand', f: [hp({ hip: [42, 74], torso: 52, ankle: [14, 99], ankle2: [14, 99], hand: [77, 80], hand2: [77, 80] }), hp({ hip: [44, 78], torso: 66, ankle: [14, 99], ankle2: [14, 99], hand: [77, 80], hand2: [77, 80], elbow: [-1, -0.8] })] },
  wallPush: { gear: 'wallR', f: [st({ hip: [48, 63], torso: 14, ankle: [36, 99], ankle2: [35, 99], hand: [81, 36], hand2: [81, 37] }), st({ hip: [54, 65], torso: 22, ankle: [36, 99], ankle2: [35, 99], hand: [81, 38], hand2: [81, 39], elbow: [0, 1] })] },
  shoulderTap: { f: [hp({ hand2: [66, 76], elbow: [-0.4, 1] }), hp({ hand: [66, 76], elbow: [-0.4, 1] })], t: 0.6 },
  pike: { f: [st({ hip: [46, 64], torso: 125, ankle: [30, 99], ankle2: [29, 99], hand: [91, 99], hand2: [90, 99], elbow: [-1, 0] }), st({ hip: [48, 65], torso: 134, ankle: [30, 99], ankle2: [29, 99], hand: [91, 99], hand2: [90, 99], elbow: [1, -1] })], t: 1 },
  dip: { gear: 'chairDip', f: [st({ hip: [48, 78], ankle: [82, 98], ankle2: [82, 98], hand: [36, 77], hand2: [36, 77], knee: [0, -1], knee2: [0, -1], elbow: [-1, 0] }), st({ hip: [50, 90], ankle: [82, 98], ankle2: [82, 98], hand: [36, 77], hand2: [36, 77], knee: [0, -1], knee2: [0, -1], elbow: [-1, 0] })] },
  plank: { mat: 1, f: [{ ...HP, hip: [45, 87], torso: 73, ankle: [10, 99], ankle2: [10, 99], hand: [88, 98.5], hand2: [88, 98.5], elbow: [0, 1] }, { ...HP, hip: [45, 86], torso: 72, ankle: [10, 99], ankle2: [10, 99], hand: [88, 98.5], hand2: [88, 98.5], elbow: [0, 1] }], t: 1.5 },
  plankSaw: { mat: 1, f: [{ ...HP, hip: [42, 87], torso: 74, ankle: [8, 99], ankle2: [8, 99], hand: [88, 98.5], hand2: [88, 98.5], elbow: [0, 1] }, { ...HP, hip: [50, 86], torso: 72, ankle: [14, 99], ankle2: [14, 99], hand: [88, 98.5], hand2: [88, 98.5], elbow: [0, 1] }], t: 0.9 },
  sidePlank: { mat: 1, f: [{ ...HP, hip: [45, 87], torso: 68, ankle: [10, 99], ankle2: [10, 99], hand: [84, 98.5], hand2: [74, 47], elbow: [0, 1] }, { ...HP, hip: [45, 85], torso: 66, ankle: [10, 99], ankle2: [10, 99], hand: [84, 98.5], hand2: [73, 46], elbow: [0, 1] }], t: 1.4 },
  sidePlankDip: { mat: 1, f: [{ ...HP, hip: [45, 93], torso: 72, ankle: [10, 99], ankle2: [10, 99], hand: [84, 98.5], hand2: [48, 80], elbow: [0, 1] }, { ...HP, hip: [45, 82], torso: 62, ankle: [10, 99], ankle2: [10, 99], hand: [84, 98.5], hand2: [48, 70], elbow: [0, 1] }], t: 0.9 },
  mountain: { f: [hp({ ankle2: [48, 97], knee2: [1, -0.6] }), hp({ ankle: [48, 97], knee: [1, -0.6] })], t: 0.36 },
  mountainSlow: { f: [hp({ ankle2: [48, 97], knee2: [1, -0.6] }), hp({ ankle: [48, 97], knee: [1, -0.6] })], t: 0.95 },
  bear: { f: [qu({ hip: [38, 74], torso: 81, ankle: [22, 96], ankle2: [22, 96], hand2: [58, 78] }), qu({ hip: [38, 74], torso: 81, ankle: [22, 96], ankle2: [22, 96], hand: [58, 78] })], t: 0.7 },
  birddog: { mat: 1, f: [qu({}), qu({ hand: [95, 64], ankle2: [0, 74], knee2: [0, 1], elbow: [0, 1] })], t: 1.2 },
  superman: { mat: 1, f: [pr({}), pr({ torso: 76, ankle: [7, 85], ankle2: [7, 86], hand: [101, 76], hand2: [101, 77], bend: 1.5 })], t: 1.1 },
  swimmer: { mat: 1, f: [pr({ torso: 78, hand: [101, 76], hand2: [101, 92], ankle: [7, 94], ankle2: [7, 84], bend: 1.5 }), pr({ torso: 78, hand: [101, 92], hand2: [101, 76], ankle: [7, 84], ankle2: [7, 94], bend: 1.5 })], t: 0.45 },
  ypull: { mat: 1, f: [pr({ torso: 78, hand: [101, 78], hand2: [101, 79], bend: 1.5 }), pr({ torso: 76, hand: [76, 72], hand2: [76, 73], elbow: [-1, 0.6], bend: 1.5 })], t: 0.9 },
  crunch: { mat: 1, lie: 1, f: [ly({ hip: [54, 95], hand: [16, 88], hand2: [16, 88], elbow: [0, -1] }), ly({ hip: [54, 95], torso: -62, hand: [30, 72], hand2: [30, 72], elbow: [0, -1], bend: -3 })], t: 0.9 },
  situp: { mat: 1, lie: 1, f: [ly({ hip: [50, 95], ankle: [74, 99], ankle2: [74, 99], hand: [10, 78], hand2: [10, 78], elbow: [0, -1] }), ly({ hip: [50, 95], torso: 8, ankle: [74, 99], ankle2: [74, 99], hand: [78, 78], hand2: [78, 79], elbow: [0, 1] })], t: 1.1 },
  bicycle: { mat: 1, lie: 1, f: [ly({ hip: [50, 95], torso: -58, ankle: [62, 76], ankle2: [88, 87], hand: [26, 72], hand2: [26, 72], elbow: [0, -1], bend: -2 }), ly({ hip: [50, 95], torso: -58, ankle: [88, 87], ankle2: [62, 76], hand: [26, 72], hand2: [26, 72], elbow: [0, -1], bend: -2 })], t: 0.7 },
  deadbug: { mat: 1, lie: 1, f: [ly({ ankle: [75, 76], ankle2: [75, 76], hand: [27, 67], hand2: [27, 67] }), ly({ ankle: [94, 91], ankle2: [75, 76], hand: [27, 67], hand2: [0, 86] })], t: 1.2 },
  legraise: { mat: 1, lie: 1, f: [ly({ ankle: [94, 94], ankle2: [94, 95], hand: [48, 98], hand2: [48, 98] }), ly({ ankle: [60, 57], ankle2: [59, 57], hand: [48, 98], hand2: [48, 98] })], t: 1.2 },
  scissor: { mat: 1, lie: 1, f: [ly({ ankle: [90, 78], ankle2: [94, 92], hand: [48, 98], hand2: [48, 98] }), ly({ ankle: [94, 92], ankle2: [90, 78], hand: [48, 98], hand2: [48, 98] })], t: 0.4 },
  revCrunch: { mat: 1, lie: 1, f: [ly({ ankle: [75, 77], ankle2: [74, 77], hand: [50, 98], hand2: [50, 98] }), ly({ hip: [52, 88], torso: -104, ankle: [58, 62], ankle2: [57, 62], knee: [-1, -1], knee2: [-1, -1], hand: [50, 98], hand2: [50, 98] })], t: 0.9 },
  hollow: { mat: 1, lie: 1, f: [ly({ hip: [52, 95], torso: -74, ankle: [90, 85], ankle2: [90, 86], hand: [2, 72], hand2: [2, 73], bend: -2 }), ly({ hip: [52, 95], torso: -72, ankle: [90, 84], ankle2: [90, 85], hand: [3, 70], hand2: [3, 71], bend: -2 })], t: 1.4 },
  twist: { mat: 1, lie: 1, f: [ly({ hip: [44, 95], torso: -34, ankle: [72, 86], ankle2: [72, 87], hand: [54, 84], hand2: [54, 84] }), ly({ hip: [44, 95], torso: -30, ankle: [72, 86], ankle2: [72, 87], hand: [44, 80], hand2: [44, 80] })], t: 0.6 },
  inchworm: { f: [st({ hip: [24, 61], ankle: [25, 99], ankle2: [24, 99], hand: [25, 59], hand2: [24, 59] }), st({ hip: [20, 62], torso: 145, ankle: [25, 99], ankle2: [24, 99], hand: [44, 98], hand2: [43, 98], elbow: [1, 0] }), hp({ hip: [57, 85], ankle: [24, 99], ankle2: [24, 99], hand: [85, 99], hand2: [85, 99] })], t: 1.1, pp: 1 },
  burpee: { f: [st({}), st({ hip: [42, 84], torso: 70, ankle: [50, 99], ankle2: [49, 99], hand: [72, 99], hand2: [71, 99], knee: [1, -0.4], knee2: [1, -0.4], elbow: [0, 1] }), hp({}), st({ hip: [42, 84], torso: 70, ankle: [50, 99], ankle2: [49, 99], hand: [72, 99], hand2: [71, 99], knee: [1, -0.4], knee2: [1, -0.4], elbow: [0, 1] }), st({ hip: [50, 54], ankle: [50, 92], ankle2: [49, 92], hand: [54, -4], hand2: [52, -4], elbow: [1, 0] })], t: 0.42 },
  towelRow: { gear: 'towelHand', f: [st({ hip: [40, 64], torso: 66, ankle: [52, 99], ankle2: [51, 99], hand: [70, 80], hand2: [68, 81] }), st({ hip: [40, 64], torso: 66, ankle: [52, 99], ankle2: [51, 99], hand: [58, 68], hand2: [57, 69], elbow: [-1, -0.4] })], t: 0.9 },
  shadowBox: { f: [st({ hip: [48, 63], torso: 8, ankle: [58, 99], ankle2: [38, 99], hand: [82, 32], hand2: [62, 28], elbow: [0, 1] }), st({ hip: [50, 63], torso: 10, ankle: [58, 99], ankle2: [38, 99], hand: [63, 29], hand2: [84, 32], elbow: [0, 1] })], t: 0.32 },

  // Mobilität
  catcow: { mat: 1, f: [qu({ bend: 7, headA: 42 }), qu({ bend: -5, headA: -34 })], t: 1.6 },
  child: { mat: 1, f: [qu({ hip: [30, 87], torso: 98, ankle: [26, 98], ankle2: [26, 98], knee: [1, 1], knee2: [1, 1], hand: [86, 98], hand2: [86, 98], bend: 4, elbow: [0, -1] }), qu({ hip: [29, 88], torso: 99, ankle: [26, 98], ankle2: [26, 98], knee: [1, 1], knee2: [1, 1], hand: [88, 98], hand2: [88, 98], bend: 5, elbow: [0, -1] })], t: 1.9 },
  childRock: { mat: 1, f: [qu({}), qu({ hip: [30, 87], torso: 98, ankle: [26, 98], ankle2: [26, 98], knee: [1, 1], knee2: [1, 1], hand: [86, 98], hand2: [86, 98], bend: 4 })], t: 1.6 },
  cobra: { mat: 1, f: [pr({ hand: [80, 98], hand2: [80, 98], elbow: [-0.4, -1] }), pr({ torso: 44, hand: [70, 98.5], hand2: [70, 98.5], elbow: [-1, 0], bend: 5, headA: -14 })], t: 1.6 },
  sphinx: { mat: 1, f: [pr({ torso: 58, hand: [86, 98.5], hand2: [86, 98.5], elbow: [-0.3, 1], bend: 4, headA: -10 }), pr({ torso: 56, hand: [86, 98.5], hand2: [86, 98.5], elbow: [-0.3, 1], bend: 5, headA: -14 })], t: 1.8 },
  downdog: { f: [st({ hip: [46, 64], torso: 125, ankle: [30, 99], ankle2: [31, 97], knee2: [1, 0], hand: [91, 99], hand2: [90, 99], elbow: [0, -1], headA: 24 }), st({ hip: [45, 62.5], torso: 123, ankle: [30, 97], ankle2: [30, 99], hand: [91, 99], hand2: [90, 99], elbow: [0, -1], headA: 24 })], t: 1.2 },
  dogCobra: { mat: 1, f: [st({ hip: [46, 64], torso: 125, ankle: [22, 97], ankle2: [21, 97], hand: [91, 99], hand2: [90, 99], elbow: [0, -1], headA: 24 }), pr({ hip: [58, 93], torso: 42, ankle: [20, 98], ankle2: [20, 98], hand: [83, 99], hand2: [83, 99], elbow: [-1, 0], bend: 5, headA: -14 })], t: 1.6 },
  threadNeedle: { mat: 1, f: [qu({ hand2: [70, 43], elbow: [-1, 0.2] }), qu({ torso: 90, hand: [96, 98], hand2: [44, 97], elbow: [0, 1], bend: 2, headA: 24 })], t: 1.6 },
  quadRot: { mat: 1, f: [qu({ hand2: [70, 78], elbow: [0, 1] }), qu({ hand2: [68, 42], elbow: [-0.5, -0.3], headA: -20 })], t: 1.4 },
  forwardFold: { f: [st({ torso: 10, hand: [60, 56], hand2: [59, 56] }), st({ hip: [42, 61], torso: 152, ankle: [48, 99], ankle2: [47, 99], hand: [58, 98], hand2: [57, 98], bend: 4, headA: 30 })], t: 1.8 },
  rollDown: { f: [st({}), st({ hip: [47, 61], torso: 60, bend: 6, headA: 50, hand: [74, 72], hand2: [73, 72] }), st({ hip: [42, 61], torso: 150, ankle: [48, 99], ankle2: [47, 99], hand: [58, 97], hand2: [57, 97], bend: 5, headA: 34 })], t: 1.3, pp: 1 },
  hipFlexor: { mat: 1, f: [hk({}), hk({ hip: [53, 82], torso: -4, hand: [62, 72], hand2: [60, 73] })], t: 1.7 },
  hipFlexorReach: { mat: 1, f: [hk({}), hk({ hip: [52, 82], torso: -8, hand: [50, 24], hand2: [48, 24], elbow: [1, 0], bend: 2 })], t: 1.7 },
  greatest: { f: [hk({ hip: [40, 80], torso: 62, ankle: [62, 99], ankle2: [5, 95], knee2: [0, -1], hand: [68, 98], hand2: [68, 97], elbow: [0, 1] }), hk({ hip: [40, 80], torso: 58, ankle: [62, 99], ankle2: [5, 95], knee2: [0, -1], hand: [68, 98], hand2: [67, 36], elbow: [0, 1], headA: -18 })], t: 1.5 },
  halfSplit: { mat: 1, f: [hk({}), hk({ hip: [32, 80], torso: 48, ankle: [68, 97], knee: [0, -1], ankle2: [14, 98], hand: [62, 88], hand2: [61, 88], elbow: [0, 1] })], t: 1.6 },
  couch: { gear: 'wallL', f: [hk({ hip: [56, 79], ankle: [76, 99], ankle2: [40, 78], knee2: [0, 1], hand: [68, 72], hand2: [66, 72], torso: 14 }), hk({ hip: [56, 79], ankle: [76, 99], ankle2: [40, 78], knee2: [0, 1], hand: [68, 72], hand2: [66, 72], torso: -2 })], t: 1.8 },
  pigeon: { mat: 1, f: [hk({ hip: [44, 91], torso: 6, ankle: [50, 98], knee: [1, 0], ankle2: [6, 98], knee2: [0, 1], hand: [62, 98], hand2: [61, 98], elbow: [-1, 0] }), hk({ hip: [44, 91], torso: 72, ankle: [50, 98], knee: [1, 0], ankle2: [6, 98], knee2: [0, 1], hand: [98, 98], hand2: [97, 98], elbow: [0, 1], bend: 3 })], t: 1.8 },
  seatFold: { mat: 1, f: [st({ hip: [28, 93], torso: 2, ankle: [66, 98], ankle2: [66, 98], knee: [0, -1], knee2: [0, -1], hand: [50, 78], hand2: [50, 79] }), st({ hip: [28, 93], torso: 54, ankle: [66, 98], ankle2: [66, 98], knee: [0, -1], knee2: [0, -1], hand: [68, 90], hand2: [68, 91], bend: 4, headA: 14 })], t: 1.8 },
  kneeChest: { mat: 1, lie: 1, f: [ly({ hip: [50, 95], ankle: [70, 99], ankle2: [88, 97], hand: [44, 97], hand2: [44, 97] }), ly({ hip: [50, 95], ankle: [50, 71], knee: [-1, -0.6], ankle2: [88, 97], hand: [40, 76], hand2: [40, 77], elbow: [0, 1] })], t: 1.6 },
  kneesChest: { mat: 1, lie: 1, f: [ly({ hip: [52, 94], ankle: [54, 71], knee: [-1, -0.6], ankle2: [53, 71], knee2: [-1, -0.6], hand: [42, 76], hand2: [42, 77] }), ly({ hip: [50, 92], torso: -96, ankle: [48, 69], knee: [-1, -0.6], ankle2: [47, 69], knee2: [-1, -0.6], hand: [37, 74], hand2: [37, 75], bend: -2 })], t: 1.4 },
  hamTowel: { mat: 1, lie: 1, gear: 'towelFoot', f: [ly({ hip: [50, 95], ankle: [72, 63], ankle2: [88, 97], hand: [44, 75], hand2: [44, 76] }), ly({ hip: [50, 95], ankle: [54, 56.5], ankle2: [88, 97], hand: [38, 72], hand2: [38, 73] })], t: 1.6 },
  pelvicTilt: { mat: 1, lie: 1, f: [ly({ bend: 2.4 }), ly({ bend: -2 })], t: 1.3 },
  deepSquat: { f: [{ ...SQ, hip: [38, 88], torso: 24, ankle: [50, 99], ankle2: [49, 99], hand: [68, 66], hand2: [67, 66] }, { ...SQ, hip: [41, 88], torso: 18, ankle: [50, 99], ankle2: [49, 99], hand: [68, 64], hand2: [67, 64] }], t: 1.5 },
  squatReach: { f: [{ ...SQ, hip: [38, 88], torso: 30, ankle: [50, 99], ankle2: [49, 99], hand: [62, 88], hand2: [61, 88] }, { ...SQ, hip: [38, 87], torso: 12, ankle: [50, 99], ankle2: [49, 99], hand: [62, 88], hand2: [48, 32], headA: -16 }], t: 1.4 },
  calfWall: { gear: 'wallR', f: [st({ hip: [52, 64], torso: 10, ankle: [62, 99], ankle2: [28, 95], knee2: [0, 1], hand: [81, 38], hand2: [81, 39] }), st({ hip: [58, 65], torso: 14, ankle: [62, 99], ankle2: [30, 99], knee2: [0, 1], hand: [81, 40], hand2: [81, 41] })], t: 1.6 },
  ankleWall: { gear: 'wallR', f: [hk({ hip: [46, 79], ankle: [66, 99], hand: [81, 60], hand2: [81, 61], elbow: [0, 1] }), hk({ hip: [55, 81], ankle: [66, 99], hand: [81, 62], hand2: [81, 63], elbow: [0, 1] })], t: 1.2 },
  quadStand: { f: [st({ ankle2: [38, 68], knee2: [0.4, 1], hand2: [37, 60], hand: [74, 44] }), st({ hip: [51, 61], ankle2: [37, 66], knee2: [0, 1], hand2: [36, 59], hand: [74, 42] })], t: 1.6 },
  armCircle: { f: [st({ hand: [79, 34], hand2: [22, 34] }), st({ hand: [54, 2], hand2: [46, 58] }), st({ hand: [22, 30], hand2: [79, 30] }), st({ hand: [46, 58], hand2: [54, 2] })], t: 0.5 },
  overheadReach: { f: [st({ hand: [54, 50], hand2: [53, 50] }), st({ hip: [51, 61], torso: -5, hand: [47, 2], hand2: [46, 2], elbow: [1, 0], bend: 2 })], t: 1.4 },
  chestOpen: { f: [st({ hand: [40, 57], hand2: [39, 57], elbow: [-1, 0] }), st({ hip: [52, 61], torso: -5, hand: [26, 48], hand2: [25, 48], elbow: [-1, 0], bend: 2, headA: -10 })], t: 1.6 },
  wallSlideFold: { gear: 'wallR', f: [st({ hand: [79, 40], hand2: [79, 41] }), st({ hip: [36, 62], torso: 82, ankle: [48, 99], ankle2: [47, 99], hand: [80, 57], hand2: [80, 58], elbow: [0, 1], bend: -2 })], t: 1.7 },
  chinTuck: { f: [st({ headA: 8 }), st({ headA: 2, torso: -2 })], t: 1.3, zoom: 'head' },
  neckNod: { f: [st({ headA: 42 }), st({ headA: -26 })], t: 1.6, zoom: 'head' },
  wristRock: { mat: 1, f: [qu({ hip: [34, 79.5], hand: [66, 98.5], hand2: [66, 98.5] }), qu({ hip: [44, 79.5], torso: 72, ankle: [24, 98], ankle2: [24, 98], hand: [66, 98.5], hand2: [66, 98.5] })], t: 1.2 },
  wristFlex: { f: [st({ hand: [78, 36], hand2: [70, 34], elbow: [0, 1] }), st({ hand: [79, 33], hand2: [71, 32], elbow: [0, 1] })], t: 1.4 },
  bookOpen: { mat: 1, lie: 1, f: [ly({ hip: [56, 94], ankle: [70, 97], ankle2: [70, 98], knee: [1, -1], knee2: [1, -1], hand: [30, 68], hand2: [31, 68] }), ly({ hip: [56, 94], ankle: [70, 97], ankle2: [70, 98], knee: [1, -1], knee2: [1, -1], hand: [6, 76], hand2: [31, 68] })], t: 1.6 },
  roll: { mat: 1, lie: 1, f: [ly({ ankle: [75, 77], ankle2: [74, 77], bend: 0 }), ly({ ankle: [75, 77], ankle2: [74, 77], headA: 6 })], t: 1.8 },
};

/* ---------- Vorderansicht ---------- */
const F0 = { c: [50, 61], lean: 0, ankles: [[43, 99], [57, 99]], hands: [[33, 57], [67, 57]], kp: [[-0.3, 1], [0.3, 1]], ep: [[-1, 0.2], [1, 0.2]], head: 0, turn: 0, shrug: 0 };
const fr = (o) => ({ ...F0, ...o });
const SITF = { c: [50, 91], ankles: [[47.5, 98.5], [52.5, 98.5]], kp: [[-1, -0.2], [1, -0.2]] };
const HIPS = [[39, 58], [61, 58]];
const F = {
  jack: { f: [fr({ ankles: [[47, 99], [53, 99]] }), fr({ c: [50, 62], ankles: [[30, 99], [70, 99]], hands: [[38, 4], [62, 4]] })], t: 0.42 },
  jackLow: { f: [fr({}), fr({ ankles: [[28, 99], [57, 99]], hands: [[26, 12], [74, 12]] }), fr({}), fr({ ankles: [[43, 99], [72, 99]], hands: [[26, 12], [74, 12]] })], t: 0.55 },
  skater: { f: [fr({ c: [40, 66], lean: -12, ankles: [[40, 99], [62, 86]], kp: [[-1, 0.4], [1, 0.6]], hands: [[32, 60], [44, 62]] }), fr({ c: [60, 66], lean: 12, ankles: [[38, 86], [60, 99]], kp: [[-1, 0.6], [1, 0.4]], hands: [[56, 62], [68, 60]] })], t: 0.6 },
  sumo: { f: [fr({ ankles: [[30, 99], [70, 99]], hands: [[46, 44], [54, 44]], ep: [[-1, 0.6], [1, 0.6]] }), fr({ c: [50, 79], ankles: [[30, 99], [70, 99]], kp: [[-1, 0], [1, 0]], hands: [[46, 60], [54, 60]], ep: [[-1, 0.6], [1, 0.6]] })], t: 1.1 },
  sideLunge: { f: [fr({ ankles: [[28, 99], [72, 99]], hands: [[46, 44], [54, 44]], ep: [[-1, 0.6], [1, 0.6]] }), fr({ c: [36, 78], lean: 8, ankles: [[26, 99], [72, 99]], kp: [[-1, 0], [0.3, 1]], hands: [[42, 56], [50, 56]], ep: [[-1, 0.6], [1, 0.6]] })], t: 1.1 },
  legOut: { f: [fr({ hands: HIPS, ep: [[-1, 0], [1, 0]] }), fr({ lean: -4, ankles: [[43, 99], [82, 82]], hands: HIPS, ep: [[-1, 0], [1, 0]] })], t: 0.9 },
  sideBend: { f: [fr({ hands: [[33, 57], [58, 2]] }), fr({ lean: -24, hands: [[24, 66], [28, 4]] })], t: 1.6 },
  sideBendBoth: { f: [fr({ hands: [[38, 4], [62, 4]] }), fr({ lean: -20, hands: [[20, 14], [34, 4]] }), fr({ hands: [[38, 4], [62, 4]] }), fr({ lean: 20, hands: [[66, 4], [80, 14]] })], t: 1.1 },
  torsoTwist: { f: [fr({ hands: [[24, 34], [36, 40]], ep: [[-1, 0.4], [0, 1]], turn: -0.9 }), fr({ hands: [[64, 40], [76, 34]], ep: [[0, 1], [1, 0.4]], turn: 0.9 })], t: 0.8 },
  hipCircle: { f: [fr({ c: [44, 61], hands: [[33, 56], [56, 56]] }), fr({ c: [50, 63], hands: HIPS }), fr({ c: [56, 61], hands: [[44, 56], [67, 56]] }), fr({ c: [50, 59], hands: [[39, 56], [61, 56]] })], t: 0.45 },
  gateOpen: { f: [fr({ hands: HIPS }), fr({ ankles: [[43, 99], [58, 78]], kp: [[-0.3, 1], [0.5, -0.6]], hands: HIPS }), fr({ ankles: [[43, 99], [72, 80]], kp: [[-0.3, 1], [1, -0.4]], hands: HIPS })], t: 0.7, pp: 1 },
  neckTilt: { f: [fr({ head: -30 }), fr({ head: 0 }), fr({ head: 30 }), fr({ head: 0 })], t: 1.2, zoom: 'head' },
  neckTiltHold: { f: [fr({ head: -22, hands: [[47, 14], [67, 57]], ep: [[-1, -0.4], [1, 0.2]] }), fr({ head: -32, hands: [[44, 16], [67, 59]], ep: [[-1, -0.4], [1, 0.2]] })], t: 1.7, zoom: 'head' },
  neckTurn: { f: [fr({ turn: -1 }), fr({ turn: 1 })], t: 1.5, zoom: 'head' },
  neckCircle: { f: [fr({ head: -26, turn: -0.4 }), fr({ head: 0, turn: 0 }), fr({ head: 26, turn: 0.4 }), fr({ head: 0, turn: 0 })], t: 0.9, zoom: 'head' },
  shrug: { f: [fr({}), fr({ shrug: 5, hands: [[33, 53], [67, 53]] })], t: 0.9, zoom: 'top' },
  crossArm: { f: [fr({ hands: [[68, 32], [60, 34]], ep: [[0, 1], [0, 1]] }), fr({ hands: [[72, 30], [58, 32]], ep: [[0, 1], [0, 1]] })], t: 1.6 },
  hug: { f: [fr({ hands: [[14, 30], [86, 30]] }), fr({ hands: [[62, 34], [38, 34]], ep: [[-0.2, 1], [0.2, 1]] })], t: 0.8 },
  ytw: { f: [fr({ hands: [[24, 8], [76, 8]] }), fr({ hands: [[11, 32], [89, 32]] }), fr({ hands: [[26, 20], [74, 20]], ep: [[-0.4, 1], [0.4, 1]] })], t: 1, back: 1 },
  wallAngel: { gear: 'wallBehind', f: [fr({ hands: [[22, 16], [78, 16]], ep: [[-1, 0.6], [1, 0.6]] }), fr({ hands: [[34, 4], [66, 4]], ep: [[-1, 0], [1, 0]] })], t: 1.4 },
  extRot: { f: [fr({ hands: [[50, 46], [50, 47]], ep: [[-0.6, 1], [0.6, 1]] }), fr({ hands: [[22, 44], [78, 44]], ep: [[-0.1, 1], [0.1, 1]] })], t: 1 },
  towelPass: { gear: 'towel', f: [fr({ hands: [[24, 52], [76, 52]] }), fr({ hands: [[14, 16], [86, 16]] }), fr({ hands: [[20, 9], [80, 9]] }), fr({ hands: [[14, 18], [86, 18]], armsBack: true }), fr({ hands: [[24, 53], [76, 53]], armsBack: true })], t: 0.7, pp: 1 },
  towelBack: { gear: 'towelV', back: 1, f: [fr({ hands: [[45, 56], [54, 22]], ep: [[-1, 0.4], [1, -1]], armsBack: true }), fr({ hands: [[47, 46], [54, 10]], ep: [[-1, 0.4], [1, -1]], armsBack: true })], t: 1.1 },
  towelPull: { gear: 'towel', f: [fr({ hands: [[34, 6], [66, 6]] }), fr({ hands: [[28, 34], [72, 34]], ep: [[-0.5, 1], [0.5, 1]] })], t: 1 },
  towelSide: { gear: 'towel', f: [fr({ hands: [[36, 3], [64, 3]] }), fr({ lean: -20, hands: [[16, 12], [40, 2]] }), fr({ hands: [[36, 3], [64, 3]] }), fr({ lean: 20, hands: [[60, 2], [84, 12]] })], t: 1.1 },
  towelTwist: { gear: 'towel', f: [fr({ lean: -4, hands: [[20, 40], [48, 38]], ep: [[-1, 0.4], [0, 1]], turn: -0.9 }), fr({ lean: 4, hands: [[52, 38], [80, 40]], ep: [[0, 1], [1, 0.4]], turn: 0.9 })], t: 0.9 },
  butterfly: { mat: 1, f: [fr({ ...SITF, hands: [[46, 95], [54, 95]], ep: [[-1, 0.3], [1, 0.3]] }), fr({ ...SITF, c: [50, 90], kp: [[-1, 0.15], [1, 0.15]], hands: [[46, 95], [54, 95]], ep: [[-1, 0.3], [1, 0.3]] })], t: 1.1 },
  sitTwist: { mat: 1, f: [fr({ ...SITF, turn: -1, lean: -3, hands: [[24, 86], [36, 84]], ep: [[-1, 0], [0, 1]] }), fr({ ...SITF, turn: 1, lean: 3, hands: [[64, 84], [76, 86]], ep: [[0, 1], [1, 0]] })], t: 1.6 },
  sitSide: { mat: 1, f: [fr({ ...SITF, hands: [[30, 88], [58, 32]] }), fr({ ...SITF, lean: -26, hands: [[14, 96], [24, 36]] })], t: 1.6 },
  straddle: { mat: 1, f: [fr({ c: [50, 90], ankles: [[8, 98], [92, 98]], kp: [[0, -1], [0, -1]], hands: [[46, 84], [54, 84]] }), fr({ c: [50, 90], lean: -22, ankles: [[8, 98], [92, 98]], kp: [[0, -1], [0, -1]], hands: [[22, 86], [18, 60]], ep: [[-1, 0], [0, -1]] })], t: 1.6 },
  ninety: { mat: 1, f: [fr({ c: [50, 88], ankles: [[30, 98], [66, 98]], kp: [[0.2, -1], [1, -0.4]], hands: [[26, 97], [74, 97]] }), fr({ c: [50, 88], ankles: [[34, 98], [70, 98]], kp: [[-1, -0.4], [-0.2, -1]], hands: [[26, 97], [74, 97]] })], t: 1.4 },
  frog: { mat: 1, f: [fr({ c: [50, 80], lean: 0, ankles: [[26, 97], [74, 97]], kp: [[-1, 0.2], [1, 0.2]], hands: [[44, 97], [56, 97]], ep: [[-1, 0], [1, 0]] }), fr({ c: [50, 85], ankles: [[24, 97], [76, 97]], kp: [[-1, 0.2], [1, 0.2]], hands: [[44, 97], [56, 97]], ep: [[-1, 0], [1, 0]] })], t: 1.5 },
  cossack: { f: [fr({ c: [34, 82], lean: 10, ankles: [[24, 99], [72, 99]], kp: [[-1, 0], [0.3, 1]], hands: [[42, 60], [50, 60]], ep: [[-1, 0.6], [1, 0.6]] }), fr({ c: [50, 72], ankles: [[28, 99], [72, 99]], kp: [[-1, 0.4], [1, 0.4]], hands: [[46, 54], [54, 54]], ep: [[-1, 0.6], [1, 0.6]] }), fr({ c: [66, 82], lean: -10, ankles: [[28, 99], [76, 99]], kp: [[-0.3, 1], [1, 0]], hands: [[50, 60], [58, 60]], ep: [[-1, 0.6], [1, 0.6]] })], t: 1.2, pp: 1 },
  wiper: { mat: 1, f: [fr({ c: [50, 91], ankles: [[34, 98], [58, 98]], kp: [[-0.6, -1], [-0.6, -1]], hands: [[24, 96], [76, 96]] }), fr({ c: [50, 91], ankles: [[42, 98], [66, 98]], kp: [[0.6, -1], [0.6, -1]], hands: [[24, 96], [76, 96]] })], t: 1.2 },
  wristCircle: { f: [fr({ hands: [[42, 42], [58, 42]], ep: [[-0.6, 1], [0.6, 1]] }), fr({ hands: [[40, 40], [60, 40]], ep: [[-0.6, 1], [0.6, 1]] }), fr({ hands: [[42, 38], [58, 38]], ep: [[-0.6, 1], [0.6, 1]] }), fr({ hands: [[44, 40], [56, 40]], ep: [[-0.6, 1], [0.6, 1]] })], t: 0.35, zoom: 'top' },
  ankleCircle: { f: [fr({ ankles: [[43, 99], [60, 88]], hands: HIPS }), fr({ ankles: [[43, 99], [63, 86]], hands: HIPS }), fr({ ankles: [[43, 99], [66, 88]], hands: HIPS }), fr({ ankles: [[43, 99], [63, 90]], hands: HIPS })], t: 0.35 },
  breath: { f: [fr({ hands: [[45, 40], [54, 50]], ep: [[-1, 0.6], [1, 0.6]] }), fr({ shrug: 1.4, hands: [[44, 38], [54, 49]], ep: [[-1, 0.6], [1, 0.6]] })], t: 2.2 },
};
export const FIG_KEYS = { S: Object.keys(S), F: Object.keys(F) };

/* ---------- Zeichnen ---------- */
const L2 = (a, b, t) => a + (b - a) * t;
function blend(a, b, t) {
  if (Array.isArray(a)) return a.map((v, i) => blend(v, b[i], t));
  if (typeof a === 'number') return L2(a, b, t);
  return t > 0.5 ? b : a;
}
const PREF = new Set(['knee', 'knee2', 'elbow', 'kp', 'ep', 'armsBack']);
function mixPose(a, b, t) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    o[k] = PREF.has(k) ? (t > 0.5 ? y : x) : x === undefined ? y : y === undefined ? x : blend(x, y, t);
  }
  return o;
}
function solveFront(p) {
  const up = dir(p.lean), rt = [Math.cos((p.lean * Math.PI) / 180), Math.sin((p.lean * Math.PI) / 180)];
  const sh = add(p.c, up, 30);
  const shs = [-1, 1].map((s) => add([sh[0], sh[1] - (p.shrug || 0)], rt, 11 * s));
  const hips = [-1, 1].map((s) => add(p.c, [1, 0], 5 * s));
  const arms = [0, 1].map((i) => ik(shs[i], p.hands[i], 15, 14, p.ep[i]));
  const legs = [0, 1].map((i) => ik(hips[i], p.ankles[i], 19.5, 19.5, p.kp[i]));
  return { c: p.c, sh, shs, hips, elbows: arms.map((x) => x[0]), hands: arms.map((x) => x[1]), knees: legs.map((x) => x[0]), ankles: legs.map((x) => x[1]), head: p.head, turn: p.turn, armsBack: p.armsBack };
}
const VB = { head: '20 -6 60 62', top: '8 -8 84 78' };

function drawFig(svg, key, pose, lv, tension, uid) {
  const side = S[key], pat = side || F[key];
  let a, sx = 50;
  if (side) {
    const j = solve(pose);
    j.bend = pose.bend || 0; j.headA = pose.headA || 0;
    let gb = pat.mat ? G.mat() : '', gf = '';
    if (pat.gear === 'wallL') gb += G.wall(30);
    if (pat.gear === 'wallR') gb += G.wall(83);
    if (pat.gear === 'chair') gb += G.chair(18);
    if (pat.gear === 'chairDip') gb += G.chair(16);
    if (pat.gear === 'boxL') gb += '<rect x="56" y="81" width="30" height="20" rx="2" class="box"/>';
    if (pat.gear === 'boxHand') gb += '<rect x="66" y="82" width="30" height="19" rx="2" class="box"/>';
    if (pat.gear === 'towelHand') gf += G.towel([j.hand[0] - 9, j.hand[1] - 1], [j.hand[0] + 9, j.hand[1] + 1], 1);
    if (pat.gear === 'towelFoot') gf += G.towel(j.hand, j.ankle, 0);
    a = athlete(j, { lv, tension, uid, lie: !!pat.lie, flip: !!pat.lie, gearBack: gb, gearFront: gf });
    sx = (j.ankle[0] + j.ankle2[0]) / 2;
  } else {
    const j = solveFront(pose);
    let gb = pat.mat ? G.mat() : '', gf = '';
    if (pat.gear === 'towel') { const t = G.towel(j.hands[0], j.hands[1], 1.5); if (pose.armsBack) gb += t; else gf += t; }
    if (pat.gear === 'towelV') gf += G.towel(j.hands[0], j.hands[1], 0);
    if (pat.gear === 'wallBehind') gb += '<rect x="6" y="-6" width="88" height="107" rx="3" class="wall soft"/>';
    a = athleteFront(j, { lv, tension, uid, back: !!pat.back, gearBack: gb, gearFront: gf });
    sx = (j.ankles[0][0] + j.ankles[1][0]) / 2;
  }
  svg.querySelector('.defs-live').innerHTML = a.defs;
  svg.querySelector('.fig').innerHTML = `<ellipse cx="${sx.toFixed(1)}" cy="101.2" rx="${pat.mat ? 34 : 18}" ry="2.2" class="shadow"/>${a.body}`;
}

let n = 0;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Figur in el zeichnen; item = { p: Muster, muscle, secondary }. Gibt {play, stop} zurück. */
export function mountFigure(el, item) {
  const key = S[item.p] || F[item.p] ? item.p : 'breath';
  const pat = S[key] || F[key], uid = 'fg' + (++n), lv = exerciseLevels(item.ex || { id: '_', name: '', muscle: item.muscle || 'ganzkoerper', secondary: item.secondary || [] });
  el.innerHTML = `<svg class="move-svg" viewBox="${VB[pat.zoom] || '-4 -8 108 114'}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(item.name || 'Übung')}"><defs><g class="defs-live"></g></defs>
    <line x1="-4" y1="101" x2="104" y2="101" class="g-ground"/><g class="fig"></g></svg>`;
  const svg = el.firstElementChild;
  const frames = pat.pp ? [...pat.f, ...pat.f.slice(1, -1).reverse()] : pat.f;
  const seg = (pat.t || 1) * 1000 + 180;
  drawFig(svg, key, frames[Math.min(1, frames.length - 1)], lv, 0.6, uid);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { play() {}, stop() {} };
  let raf = 0, t0 = 0, last = 0;
  const step = (t) => {
    if (!svg.isConnected) return;
    raf = requestAnimationFrame(step);
    if (t - last < 30) return; // ~30 Bilder/s reichen und schonen den Akku
    last = t;
    if (!t0) t0 = t;
    const x = ((t - t0) % (seg * frames.length)) / seg, i = Math.floor(x), k = Math.min(1, ((x - i) * seg) / (seg - 180));
    drawFig(svg, key, mixPose(frames[i], frames[(i + 1) % frames.length], ease(k)), lv, 0.45 + 0.4 * Math.sin(k * Math.PI), uid);
  };
  return { play() { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(step); }, stop() { cancelAnimationFrame(raf); } };
}
