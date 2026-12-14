// A promóvideó iskolai képei (2. rész, iskola): légifelvétel az iskoláról, „Béka a fiókban”.
import { G } from '../state.js';
import { ep2 } from '../ep2/ep2.js';

const wait = (fn) => new Promise((res) => { const k = () => (fn() ? res() : setTimeout(k, 50)); k(); });
let SC = null;

export async function prepare() {
  await wait(() => G.episode === 2 && G.mode === 'play' && ep2.phase === 'school');
  SC = await import('../ep2/school.js');
  // the frog is already in the 6. a's drawer; the first break is about to begin
  SC.frog.where = 'drawer'; if (SC.frog.mesh) SC.frog.mesh.visible = false;
  G.petike.place(17.4, -4.6, Math.PI); G.petike.pos.y = 0;
  ep2.min = 8 * 60 + 45.2;
}

export const shots = [
  { name: '(szünet)', dur: 9 },
  {
    name: 'iskola – légifelvétel', pic: 'iskola', dur: 0.3,
    setup(D) { D.persp(() => [-24, 21, 24], () => [8, 2, -6], 38); },
  },
  { name: '(becsengetés)', dur: 0.1, setup(D) { D.free(); ep2.min = 8 * 60 + 54.9; } },
  { name: '(a tanárok visszaülnek)', until: () => SC.frog.out, dur: 60 },
  { name: '(béka kiugrik)', dur: 1.2 },
  { name: 'béka a fiókban', pic: 'beka', dur: 0.2, cam(D) { D.iso(() => D.pt(14.2, 1.0, -9.2), 2.2); } },
];
