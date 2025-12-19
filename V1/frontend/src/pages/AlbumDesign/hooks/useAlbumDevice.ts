import { useMemo } from 'react';
import { useMediaQuery } from 'react-responsive';

type AlbumDeviceType = 'mobile' | 'tablet' | 'desktop';

const breakpoints = {
  mobile: { maxWidth: 767 },
  tablet: { minWidth: 768, maxWidth: 1023 },
  desktop: { minWidth: 1024 },
} as const;

const selectDevice = (isDesktop: boolean, isTablet: boolean): AlbumDeviceType => {
  if (isDesktop) {
    return 'desktop';
  }
  if (isTablet) {
    return 'tablet';
  }
  return 'mobile';
};

const useAlbumDevice = () => {
  const isMobile = useMediaQuery(breakpoints.mobile);
  const isTablet = useMediaQuery(breakpoints.tablet);
  const isDesktop = useMediaQuery(breakpoints.desktop);

  const device = useMemo(() => selectDevice(isDesktop, isTablet), [isDesktop, isTablet]);
  const isDesktopOrTablet = device !== 'mobile';

  return {
    device,
    isDesktop,
    isTablet,
    isMobile,
    isDesktopOrTablet,
  };
};

export default useAlbumDevice;
