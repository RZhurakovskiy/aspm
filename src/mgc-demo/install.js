import { MGPlugin } from '@andon-kit/vue27';
import './appearance.css';

export function installMgcDemo(Vue) {
  document.documentElement.dataset.uiKit = 'mgc';
  Vue.use(MGPlugin);
}
