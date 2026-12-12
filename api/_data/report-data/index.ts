import p1 from './part-01.js';
import p2 from './part-02.js';
import p3 from './part-03.js';
import p4 from './part-04.js';
import p5 from './part-05.js';
import p6 from './part-06.js';
import traits from './traits.js';

const reportData: any = {
  source: '知乎',
  fruits: {
  ...p1,
  ...p2,
  ...p3,
  ...p4,
  ...p5,
  ...p6,
  },
  traits,
};

export default reportData;
