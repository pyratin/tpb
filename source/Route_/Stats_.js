import { useApplication } from '@pixi/react';
import { useEffect } from 'react';
import { Stats } from 'pixi-stats';

const Stats_ = () => {
  const {
    app: { renderer, ticker }
  } = useApplication();

  useEffect(() => {
    const stats = new Stats(renderer, ticker);

    document.body.appendChild(stats.domElement);
  }, [renderer, ticker]);

  return null;
};

export default Stats_;
