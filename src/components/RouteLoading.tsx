import React, { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { appReady, holdLoading, showLoading } from '../loading';

const outside = (path: string) => path === '/login' || path === '/slogin';

/** Runs the loading screen on every page change. */
export const RouteLoading: React.FC = () => {
  const { pathname } = useLocation();
  const last = useRef('');
  useLayoutEffect(() => {
    const from = last.current;
    last.current = pathname;
    if (!from) appReady();
    else if (from !== pathname) showLoading(outside(from) || outside(pathname));
  }, [pathname]);
  return null;
};

/** A Suspense fallback that keeps the loading screen up until the page has arrived. */
export const PageLoading: React.FC = () => {
  useLayoutEffect(() => holdLoading(), []);
  return null;
};
