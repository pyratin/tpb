import { Outlet } from 'react-router';
import { useShallow } from 'zustand/react/shallow';

import Background from '#/Component/Background';
import blindTypeDefinitionCollection from '#/definition/blindType.json';
import useStore from '#/store/useStore';
import Application_ from './Application_';

const Route_ = () => {
  const { roundIndex, bossBlindTypeIndex, wonFlag, shopFlag } = useStore(
    useShallow(
      ({
        ante: {
          bossBlindTypeIndex,
          round: { index }
        },
        wonFlag,
        shopFlag
      }) => ({
        roundIndex: index,
        bossBlindTypeIndex,
        wonFlag,
        shopFlag
      })
    )
  );

  const bossBlindFlag = roundIndex === blindTypeDefinitionCollection.length - 1;

  return (
    <Application_>
      <Background
        bossBlindFlag={bossBlindFlag}
        bossBlindTypeIndex={bossBlindTypeIndex}
        wonFlag={wonFlag}
        shopFlag={shopFlag}
      />

      <Outlet />
    </Application_>
  );
};

export default Route_;
