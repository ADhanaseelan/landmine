import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MdDashboard, MdPeople, MdLocationOn, MdWarning, MdHistory, MdSettings } from 'react-icons/md';

interface SidebarProps {
  onClose?: () => void;
}

interface NavItem {
  path: string;
  icon: React.ReactNode;
  label: string;
}

const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const location = useLocation();
  
  const isActive = (path: string) => location.pathname === path;
  
  const navItems: NavItem[] = [
    { path: '/dashboard', icon: <MdDashboard className="text-lg" />, label: 'Dashboard' },
    { path: '/soldier-registration', icon: <MdPeople className="text-lg" />, label: 'Soldier Registration' },
    { path: '/live-tracking', icon: <MdLocationOn className="text-lg" />, label: 'Live Tracking' },
    { path: '/alerts', icon: <MdWarning className="text-lg" />, label: 'Alerts' },
    { path: '/history', icon: <MdHistory className="text-lg" />, label: 'History' },
    { path: '/settings', icon: <MdSettings className="text-lg" />, label: 'Settings' },
  ];

  const handleNavClick = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <aside className="w-48 h-screen bg-gradient-to-b from-blue-500 to-blue-600 text-white p-5 overflow-y-auto md:w-56">
      <div className="text-center mb-8 pb-4 border-b border-white border-opacity-30">
        <div className="flex items-center justify-center mb-2">
          <span className="text-2xl">🛡️</span>
        </div>
        <h2 className="text-xl font-bold m-0">Smart Landmine</h2>
        <p className="text-xs opacity-90 m-1">Detection System</p>
      </div>
      
      <nav className="flex flex-col gap-2">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            onClick={handleNavClick}
            className={`flex items-center gap-3 px-4 py-3 text-sm rounded-lg transition-all duration-300 ${
              isActive(item.path)
                ? 'bg-blue-500 font-semibold shadow-md'
                : 'hover:bg-blue-500 hover:bg-opacity-50'
            }`}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
