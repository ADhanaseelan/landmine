import React, { useState } from 'react';
import Sidebar from '../Sidebar/Sidebar';
import { MdMenu, MdClose } from 'react-icons/md';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen w-screen bg-white overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-30 md:hidden"
          onClick={closeSidebar}
        ></div>
      )}

      {/* Sidebar - Hidden on mobile, visible on desktop */}
      <div
        className={`fixed left-0 top-0 z-50 h-screen transition-transform duration-300 md:static md:z-auto md:translate-x-0 md:h-screen ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <Sidebar onClose={closeSidebar} />
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full flex flex-col bg-white">
        {/* Mobile Header with Hamburger */}
        <div className="md:hidden flex items-center px-5 py-4 bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
          <button
            onClick={toggleSidebar}
            className="text-gray-800 hover:text-blue-600 transition-colors text-2xl"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <MdClose /> : <MdMenu />}
          </button>
          <h1 className="ml-4 text-lg font-bold text-blue-600">Smart Landmine</h1>
        </div>

        {/* Content Wrapper - Auto-fit without forced scroll */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
