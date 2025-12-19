import type { ReactNode } from 'react';

type AlbumDesktopLayoutProps = {
  leftSidebar: ReactNode;
  mainContent: ReactNode;
  rightSidebar: ReactNode;
};

const AlbumDesktopLayout = ({ leftSidebar, mainContent, rightSidebar }: AlbumDesktopLayoutProps) => (
  <div className="mx-auto w-full max-w-[1800px]">
    <div className="flex flex-1 flex-col min-h-0 lg:flex-row">
      <div className="flex flex-col w-full lg:w-[15%] lg:flex-shrink-0 border-b border-gray-200 lg:border-b-0 lg:border-r">
        {leftSidebar}
      </div>
      <div className="flex min-w-0 flex-col w-full lg:w-[70%] md:px-4 md:py-4 lg:px-10 lg:py-0">
        {mainContent}
      </div>
      <div className="flex flex-col lg:w-[15%] lg:flex-shrink-0 border-t border-gray-200 lg:border-t-0 lg:border-l">
        {rightSidebar}
      </div>
    </div>
  </div>
);

export default AlbumDesktopLayout;
