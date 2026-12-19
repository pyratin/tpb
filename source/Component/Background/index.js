import { useEffect, useMemo, useState } from 'react';
import { Mesh, MeshGeometry, Texture } from 'pixi.js';
import '@pixi/layout';
import { LayoutContainer } from '@pixi/layout/components';
import { useExtend } from '@pixi/react';

import BackgroundShader from './BackgroundShader';
import resolveBackground from './resolveBackground';

/**
 * Full-screen Balatro swirling shader background component.
 * @param {import('./resolveBackground').BackgroundKeywords} props Background keywords and optional shader overrides.
 * @returns {import('react').ReactElement} Rendered background layout container.
 */
const Background = ({
  wonFlag,
  shopFlag,
  bossBlindFlag,
  bossBlindTypeIndex,
  reducedMotionFlag,
  primaryColor,
  secondaryColor,
  tertiaryColor,
  contrast,
  spinAmount,
  speed,
  scale,
  alpha
}) => {
  useExtend({ LayoutContainer, Mesh });

  const resolved = useMemo(
    () =>
      resolveBackground({
        wonFlag,
        shopFlag,
        bossBlindFlag,
        bossBlindTypeIndex,
        reducedMotionFlag,
        primaryColor,
        secondaryColor,
        tertiaryColor,
        contrast,
        spinAmount,
        speed,
        scale,
        alpha
      }),
    [
      wonFlag,
      shopFlag,
      bossBlindFlag,
      bossBlindTypeIndex,
      reducedMotionFlag,
      primaryColor,
      secondaryColor,
      tertiaryColor,
      contrast,
      spinAmount,
      speed,
      scale,
      alpha
    ]
  );

  const [shader] = useState(() => new BackgroundShader(resolved));
  const [geometry] = useState(
    () =>
      new MeshGeometry({
        positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3])
      })
  );

  useEffect(() => {
    shader.update(resolved);
  }, [shader, resolved]);

  useEffect(() => {
    return () => {
      shader.destroy();
      geometry.destroy();
    };
  }, [shader, geometry]);

  return (
    <pixiLayoutContainer
      layout={{ position: 'absolute', width: '100%', height: '100%' }}
      onLayout={(event) => {
        const { width, height } = event.computedLayout;
        shader.updateResolution(width, height);
      }}
    >
      <pixiMesh
        geometry={geometry}
        shader={shader}
        texture={Texture.EMPTY}
        layout={{ width: '100%', height: '100%', flex: 1 }}
      />
    </pixiLayoutContainer>
  );
};

export default Background;
