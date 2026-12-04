import {runSim} from 'teardown-kit/runtime.js';
import {createStage} from '../shared/stage.js';
import {stateAt} from '../shared/kin.js';
const D = Math.PI/180;
const CAMS = [
  {tx:0, ty:0.78, tz:0, az:25*D, el:22*D, d:2.2},
  {tx:0, ty:0.84, tz:0.0, az:20*D, el:30*D, d:0.6, f:1},
  {tx:0, ty:0.826, tz:0.13, az:0, el:24*D, d:0.2, f:1},
  {tx:0, ty:0.826, tz:0.07, az:0, el:80*D, d:0.42, f:1},
];
runSim({duration: 4, fps: 1, theme:'light', hud:{enabled:false}, director:{enabled:false}}, async ({canvas}) => {
  const st = createStage({canvas});
  st.resize(1600, 900, 1);
  return {resize(){ st.resize(1600,900,1); }, render(t){
    const i = Math.min(3, Math.floor(t));
    const s = stateAt(i===0 ? 30.75 : 0.75, 6);
    st.frame({...s, xray: i===3 ? 1 : 0}, CAMS[i]);
    return {};
  }};
});
