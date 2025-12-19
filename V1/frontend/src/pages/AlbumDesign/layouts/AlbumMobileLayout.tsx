import type { ReactNode } from 'react';

type AlbumMobileLayoutProps = {
  leftSidebar: ReactNode;
  mainContent: ReactNode;
};

const AlbumMobileLayout = ({ leftSidebar, mainContent }: AlbumMobileLayoutProps) => (
  <div className="mx-auto w-full max-w-[1024px]">
    <div className="flex flex-col gap-6 px-4 pb-6 md:px-6">
      <div className="flex flex-col border-b border-gray-200 pb-4">{leftSidebar}</div>
      <div className="flex flex-col w-full">{mainContent}</div>
    </div>
  </div>
);

export default AlbumMobileLayout;
