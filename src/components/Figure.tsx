import React, { useEffect, useRef } from 'react';

export type FigureName = 'drawer' | 'loupe' | 'vault' | 'dish' | 'padlock';

/** A line figure from Hairline that answers the pointer. It loads on its own, so pages never wait for it. */
export const Figure: React.FC<{ name: FigureName; className?: string; label?: string }> = ({ name, className = '', label = '' }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let gone = false;
    let stop = () => {};
    import('./figures').then(({ FIGURES }) => {
      if (gone || !box.current) return;
      const figure = FIGURES[name](box.current, { label });
      stop = () => figure.destroy();
    }).catch(() => { /* decoration only: the page works without it */ });
    return () => { gone = true; stop(); };
  }, [name, label]);
  return <div className={`figure-box ${className}`} aria-hidden={label ? undefined : true}><div ref={box} /></div>;
};
