import { Outlet } from 'react-router';
import { useShallow } from 'zustand/react/shallow';

import Background from '#/Component/Background';
import blindTypeDefinitionCollection from '#/definition/blindType.json';
import useStore from '#/store/useStore';
import Application_ from './Application_';

const Route_ = () => {
  const { roundIndex, bossBlindTypeIndex, won, shop } = useStore(
    useShallow(({ round: { index }, bossBlindTypeIndex, won, shop }) => ({
      roundIndex: index,
      bossBlindTypeIndex,
      won,
      shop
    }))
  );

  const bossBlind = roundIndex % blindTypeDefinitionCollection.length === 2;

  return (
    <Application_>
      <Background
        bossBlind={bossBlind}
        bossBlindTypeIndex={bossBlindTypeIndex}
        won={won}
        shop={shop}
      />

      <Outlet />
    </Application_>
  );
};

export default Route_;
