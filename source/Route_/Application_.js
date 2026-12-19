import { useShallow } from 'zustand/react/shallow';
import { Application, useApplication, useExtend } from '@pixi/react';
import * as pixiJs from 'pixi.js';
import * as pixiLayout from '@pixi/layout';
import { LayoutContainer } from '@pixi/layout/components';
import { useState, useEffect } from 'react';

import useStore from '#/store/useStore';
import Stats_ from './Stats_';

const LayoutContainer_ = ({ displayDimension, children }) => {
  useExtend({ LayoutContainer });

  const {
    app: { stage }
  } = useApplication();

  useEffect(() => {
    Object.assign(
      stage,
      /** @type {pixiJs.Container} */ ({
        layout: /** @type {pixiLayout.LayoutOptions} */ (displayDimension)
      })
    );
  }, [displayDimension, stage]);

  return (
    <pixiLayoutContainer
      layout={{
        flex: 1,
        borderWidth: 0,
        borderColor: 0xff0000
      }}
    >
      {children}
    </pixiLayoutContainer>
  );
};

const Application_ = ({ children }) => {
  const { displayDimension } = useStore(
    useShallow(({ displayDefinition: { dimension } }) => ({
      displayDimension: dimension
    }))
  );

  const [initialized, initializedSet] = useState(false);

  return (
    <Application
      resizeTo={window}
      useBackBuffer
      antialias
      onInit={({ stage }) => {
        Object.assign(
          stage,
          /** @type {pixiJs.Container} */ ({
            layout: /** @type {pixiLayout.LayoutOptions} */ (displayDimension)
          })
        );

        initializedSet(true);
      }}
    >
      {initialized && (
        <>
          <Stats_ />

          <LayoutContainer_ displayDimension={displayDimension}>
            {children}
          </LayoutContainer_>
        </>
      )}
    </Application>
  );
};

export default Application_;
